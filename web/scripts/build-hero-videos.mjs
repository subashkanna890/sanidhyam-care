import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_DIR = path.resolve(__dirname, '..');
const ROOT_DIR = path.resolve(WEB_DIR, '..');
const SRC_DIR = path.join(WEB_DIR, 'media-source');
const VID_DIR = path.join(WEB_DIR, 'public', 'videos');
const IMG_DIR = path.join(WEB_DIR, 'public', 'images');
const MOB_IMG_DIR = path.join(ROOT_DIR, 'mobile', 'assets', 'images');
const CHECKSUM_FILE = path.join(SRC_DIR, '.checksums.json');

const SOURCES = [
  { id: 1, file: '1-companion-tea.mp4' },
  { id: 2, file: '2-doctor-nurse-visit.mp4' },
  { id: 3, file: '3-home-nurse-care.mp4' },
  { id: 4, file: '4-family-community.mp4' },
];

function findFfmpeg() {
  if (process.env.FFMPEG_PATH && fs.existsSync(process.env.FFMPEG_PATH)) {
    return process.env.FFMPEG_PATH;
  }
  const sys = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
  if (sys.status === 0) return 'ffmpeg';

  for (const py of ['D:\\Python 3.12\\python.exe', 'python3', 'python', 'py']) {
    const res = spawnSync(py, ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], {
      encoding: 'utf8',
    });
    if (res.status === 0 && res.stdout.trim() && fs.existsSync(res.stdout.trim())) {
      return res.stdout.trim();
    }
  }
  throw new Error('Could not locate ffmpeg binary (tried FFMPEG_PATH, PATH, and python imageio_ffmpeg).');
}

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  const buf = fs.readFileSync(filePath);
  hash.update(buf);
  return hash.digest('hex');
}

function probeMedia(ffmpegExe, filePath) {
  const res = spawnSync(ffmpegExe, ['-i', filePath], { encoding: 'utf8' });
  const stderr = res.stderr || '';
  const size = fs.statSync(filePath).size;
  const durMatch = stderr.match(/Duration:\s*([0-9:.]+)/);
  const brMatch = stderr.match(/bitrate:\s*([0-9]+\s*kb\/s)/);
  const vidMatch = stderr.match(/Stream #[^\n]*Video:\s*([^\n]+)/);
  const vidLine = vidMatch ? vidMatch[1] : '';
  const resMatch = vidLine.match(/\b(\d{3,4}x\d{3,4})\b/);
  const fpsMatch = vidLine.match(/\b([0-9.]+)\s*fps\b/);
  const durStr = durMatch ? durMatch[1] : '00:00:00.00';
  const [hh, mm, ss] = durStr.split(':').map(Number);
  const durationSec = Number.isFinite(hh) && Number.isFinite(mm) && Number.isFinite(ss) ? hh * 3600 + mm * 60 + ss : 0;
  const [w, h] = resMatch ? resMatch[1].split('x').map(Number) : [0, 0];

  return {
    file: path.relative(WEB_DIR, filePath).replace(/\\/g, '/'),
    sizeBytes: size,
    sizeHuman: `${(size / 1048576).toFixed(2)} MB`,
    duration: durStr,
    durationSec,
    resolution: resMatch ? resMatch[1] : 'unknown',
    width: w,
    height: h,
    fps: fpsMatch ? Number(fpsMatch[1]) : 24,
    bitrate: brMatch ? brMatch[1] : 'n/a',
  };
}

function runFfmpeg(ffmpegExe, args) {
  const res = spawnSync(ffmpegExe, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  if (res.status !== 0) {
    throw new Error(`ffmpeg failed:\n${ffmpegExe} ${args.join(' ')}\n${res.stderr}`);
  }
}

function expectedOutputsFor(id) {
  return [
    path.join(VID_DIR, `hero-${id}-1080.v2.mp4`),
    path.join(VID_DIR, `hero-${id}-1080.v2.webm`),
    path.join(VID_DIR, `hero-${id}-720.v2.mp4`),
    path.join(VID_DIR, `hero-${id}-720.v2.webm`),
    path.join(IMG_DIR, `hero-${id}.v2.webp`),
    path.join(IMG_DIR, `hero-${id}-1280.v2.webp`),
    path.join(MOB_IMG_DIR, `hero-${id}.webp`),
  ];
}

function main() {
  const force = process.argv.includes('--force');
  fs.mkdirSync(VID_DIR, { recursive: true });
  fs.mkdirSync(IMG_DIR, { recursive: true });
  fs.mkdirSync(MOB_IMG_DIR, { recursive: true });

  // Validate all 4 sources exist
  const currentChecksums = {};
  for (const s of SOURCES) {
    const srcPath = path.join(SRC_DIR, s.file);
    if (!fs.existsSync(srcPath)) {
      console.error(`[build:hero-videos] ERROR: Missing source clip ${srcPath}`);
      process.exit(1);
    }
    currentChecksums[s.file] = sha256File(srcPath);
  }

  // Check cache unless --force is passed
  if (!force && fs.existsSync(CHECKSUM_FILE)) {
    try {
      const saved = JSON.parse(fs.readFileSync(CHECKSUM_FILE, 'utf8'));
      const checksumsMatch = SOURCES.every((s) => saved.checksums?.[s.file] === currentChecksums[s.file]);
      const outputsReady = SOURCES.every((s) =>
        expectedOutputsFor(s.id).every((out) => fs.existsSync(out) && fs.statSync(out).size > 0),
      );
      if (checksumsMatch && outputsReady) {
        console.log('[build:hero-videos] Source checksums in /web/media-source unchanged and all outputs exist. Skipping rebuild.');
        return;
      }
    } catch {
      // Rebuild if checksum file is malformed
    }
  }

  const ffmpeg = findFfmpeg();
  const reportRows = [];

  for (const s of SOURCES) {
    const srcPath = path.join(SRC_DIR, s.file);
    const inMeta = probeMedia(ffmpeg, srcPath);
    reportRows.push({ kind: 'INPUT', ...inMeta });

    if (inMeta.width < 1280 || inMeta.height < 720) {
      console.warn(
        `[WARN] Source ${s.file} is ${inMeta.resolution} (below 720p). Please regenerate the source at 1080p or higher instead of upscaling.`,
      );
    }

    const fps = Math.min(inMeta.fps || 24, 30);
    const endSec = Math.min(Math.max(inMeta.durationSec - 0.03, 4.0), 10.5);
    const trimEnd = Number(endSec.toFixed(2));
    const offsetSec = Number((trimEnd - 1.0).toFixed(2));

    // Preserve exact aspect ratio: never crop, zoom, or pad
    const needsLightUpscale = inMeta.width < 1920;
    const filter1080Base = needsLightUpscale
      ? 'hqdn3d=1.2:1.2:3:3,scale=1920:-2:flags=lanczos,unsharp=5:5:0.5:5:5:0.0,format=yuv420p'
      : 'scale=1920:-2:flags=lanczos,format=yuv420p';
    const filter720Base = 'scale=1280:-2:flags=lanczos,format=yuv420p';

    const xfade1080 =
      `[0:v]trim=start=0.5:end=${trimEnd},setpts=PTS-STARTPTS,${filter1080Base}[main];` +
      `[0:v]trim=start=0.0:end=0.5,setpts=PTS-STARTPTS,${filter1080Base}[head];` +
      `[main][head]xfade=transition=fade:duration=0.5:offset=${offsetSec}[outv]`;

    const xfade720 =
      `[0:v]trim=start=0.5:end=${trimEnd},setpts=PTS-STARTPTS,${filter720Base}[main];` +
      `[0:v]trim=start=0.0:end=0.5,setpts=PTS-STARTPTS,${filter720Base}[head];` +
      `[main][head]xfade=transition=fade:duration=0.5:offset=${offsetSec}[outv]`;

    const out1080Mp4 = path.join(VID_DIR, `hero-${s.id}-1080.v2.mp4`);
    const out720Mp4 = path.join(VID_DIR, `hero-${s.id}-720.v2.mp4`);
    const out1080Webm = path.join(VID_DIR, `hero-${s.id}-1080.v2.webm`);
    const out720Webm = path.join(VID_DIR, `hero-${s.id}-720.v2.webm`);
    const poster1920 = path.join(IMG_DIR, `hero-${s.id}.v2.webp`);
    const poster1280 = path.join(IMG_DIR, `hero-${s.id}-1280.v2.webp`);
    const mobPoster = path.join(MOB_IMG_DIR, `hero-${s.id}.webp`);

    console.log(`[build:hero-videos] Processing ${s.file} (${inMeta.resolution}, ${fps}fps, ${inMeta.duration})...`);

    // 1080p H.264 High
    runFfmpeg(ffmpeg, [
      '-y', '-i', srcPath,
      '-filter_complex', xfade1080, '-map', '[outv]',
      '-r', String(fps), '-g', '60',
      '-c:v', 'libx264', '-profile:v', 'high', '-level:v', '4.1',
      '-preset', 'slow', '-crf', '18',
      '-maxrate', '10M', '-bufsize', '20M',
      '-pix_fmt', 'yuv420p',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      '-an', '-movflags', '+faststart',
      out1080Mp4,
    ]);

    // 720p H.264 High
    runFfmpeg(ffmpeg, [
      '-y', '-i', srcPath,
      '-filter_complex', xfade720, '-map', '[outv]',
      '-r', String(fps), '-g', '60',
      '-c:v', 'libx264', '-profile:v', 'high', '-level:v', '4.0',
      '-preset', 'slow', '-crf', '21',
      '-maxrate', '4M', '-bufsize', '8M',
      '-pix_fmt', 'yuv420p',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      '-an', '-movflags', '+faststart',
      out720Mp4,
    ]);

    // 1080p WebM VP9
    runFfmpeg(ffmpeg, [
      '-y', '-i', srcPath,
      '-filter_complex', xfade1080, '-map', '[outv]',
      '-r', String(fps), '-g', '60',
      '-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2',
      '-pix_fmt', 'yuv420p',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      '-an',
      out1080Webm,
    ]);

    // 720p WebM VP9
    runFfmpeg(ffmpeg, [
      '-y', '-i', srcPath,
      '-filter_complex', xfade720, '-map', '[outv]',
      '-r', String(fps), '-g', '60',
      '-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2',
      '-pix_fmt', 'yuv420p',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      '-an',
      out720Webm,
    ]);

    // Sharp WebP posters (1920 & 1280) + mobile mirror
    runFfmpeg(ffmpeg, ['-y', '-ss', '1.0', '-i', out1080Mp4, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '90', poster1920]);
    runFfmpeg(ffmpeg, ['-y', '-ss', '1.0', '-i', out720Mp4, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '90', poster1280]);
    fs.copyFileSync(poster1920, mobPoster);

    for (const outPath of [out1080Mp4, out720Mp4, out1080Webm, out720Webm, poster1920, poster1280]) {
      reportRows.push({ kind: 'OUTPUT', ...probeMedia(ffmpeg, outPath) });
    }
  }

  fs.writeFileSync(
    CHECKSUM_FILE,
    JSON.stringify({ updatedAt: new Date().toISOString(), checksums: currentChecksums }, null, 2) + '\n',
  );

  console.log('\n=== HERO VIDEO BUILD REPORT ===');
  for (const r of reportRows) {
    console.log(
      `${r.kind.padEnd(6)} | ${r.file.padEnd(36)} | ${r.resolution.padEnd(10)} | ${String(r.fps).padStart(2)} fps | ${r.bitrate.padEnd(10)} | ${r.sizeHuman.padEnd(8)} (${r.sizeBytes} B) | dur=${r.duration}`,
    );
  }
}

main();
