# Sanidhyam Media & Floating Widget Audit

## 1. Floating Call Back Removal
- Deleted [`/web/src/components/home/SanidhyamAssistant.tsx`](../web/src/components/home/SanidhyamAssistant.tsx), its bottom-right `56x56` fixed button, floating slide-up state, and associated position test scripts/screenshots.
- Removed floating variant props in `CallBackPanel.tsx` and kept the Header Phone icon + `PhonePopover` dialog (`POST /enquiries` with `type: 'CALLBACK'`) intact.
- Updated `HeroSlider.tsx` bottom progress-bar margin cleanly to `bottom-[56px]` and updated `web/tests/layout-alignment.spec.ts` to assert zero floating bottom-right button exists.

## 2. Hero Video Diagnosis & Replacement
- **Root cause found:** Earlier `/videos/hero-1.webm` dark-green placeholders were cached in visitors' browsers (`Cache-Control: public, max-age=2592000`), and the first encoding of the 720p source clips compressed heavily (`-crf 26`, `~750 kb/s`) and ordered `.webm` before `.mp4`, softening fullscreen `1440px`/`1920px` playback.
- **Fix applied:** Rebuilt from `/web/media-source/` using Lanczos + `hqdn3d=1.2:1.2:3:3` + `unsharp=5:5:0.5:5:5:0.0` into versioned seamless `9.50s` `xfade` loops (`hero-1..4-1080.v2.mp4` at `-crf 18`, `bt709`; `hero-1..4-720.v2.mp4` at `-crf 21`; plus VP9 `.v2.webm` and `1920`/`1280` `.v2.webp` posters), ordered desktop `1080p MP4` (`media="(min-width: 900px)"`) first cleanly, removed CSS/GSAP slow-zoom transform scaling, kept light `34%` left-to-right scrim (`0` -> `65%`) with zero blur, added `NEXT_PUBLIC_MEDIA_BASE_URL` env support, added poster fallback on error (retry once + `console.error`) and unready states without keeping poster visible during active playback, and enforced `npm run check:media` on prebuild/deploy.

## 3. Card Uniqueness & Asset Clean-up
- Ensured all `12` content cards (`9` Services + `3` Blog articles) have distinct images and distinct subjects: eliminated duplicate BP-check framing between Plan 2, Plan 3, and Doctor Escort, replaced solo portrait on Plan 1 with `companion-visits.webp` (elder + younger companion), promoted `customisable-care.webp` (Indian nurse + elder in mundu + family member) to Plan 2, and generated clean neutral architectural/editorial 4:3 WebP illustrations for slots lacking real commercial Kerala photos (`home-nurse-assistance.webp`, `doctor-appointment-escort.webp`, `yearly-memory-book.webp`, `hospital-to-home-pack.webp`, `blog-home-safety-kerala.webp`).
- Mirrored processed WebPs cleanly in `/mobile/assets/images` and listed every missing photograph and video needed in `docs/MEDIA-CREDITS.md` and `/credits`.
