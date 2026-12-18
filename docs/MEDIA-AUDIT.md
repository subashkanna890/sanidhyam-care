# Sanidhyam Media & Floating Widget Audit

## 1. Floating Call Back Removal
- Deleted [`/web/src/components/home/SanidhyamAssistant.tsx`](../web/src/components/home/SanidhyamAssistant.tsx), its bottom-right `56x56` fixed button, floating slide-up state, and associated position test scripts/screenshots.
- Removed floating variant props in `CallBackPanel.tsx` and kept the Header Phone icon + `PhonePopover` dialog (`POST /enquiries` with `type: 'CALLBACK'`) intact.
- Updated `HeroSlider.tsx` bottom progress-bar margin cleanly to `bottom-[56px]` and updated `web/tests/layout-alignment.spec.ts` to assert zero floating bottom-right button exists.

## 2. Hero Video Diagnosis & Replacement
- **Root cause found:** Previously `web/public/videos/` contained only dark emerald/amber synthetic ambient placeholder loops (and no `/web/media-source/` inputs yet), so visitors saw only a dark green gradient instead of real Kerala senior-care scenes.
- **Fix applied:** Copied the 4 supplied Kerala videos (`1-companion-tea.mp4`, `2-doctor-nurse-visit.mp4`, `3-home-nurse-care.mp4`, `4-family-community.mp4`) into `/web/media-source/`, transcoded H.264 MP4 (`-crf 26 -an -movflags +faststart`, `24fps`, `yuv420p`) + VP9 WebM + `1920`-wide WebP posters (`hero-1..4.webp`) sampled at `1s`, and wired `HeroSlider.tsx` with `preload="auto"` on slide 1, `preload="metadata"` on slides 2–4, active slide `.play()` with user-interaction fallback, inactive slide `.pause()` + `currentTime = 0` reset, tab visibility pause, `prefers-reduced-motion` & Data Saver (`saveData`) poster-only mode, `600ms` crossfade, and a light `35%` left-to-right scrim with zero blur or heavy tint.

## 3. Card Uniqueness & Asset Clean-up
- Ensured all `12` content cards (`9` Services + `3` Blog articles) have distinct images and distinct subjects: eliminated duplicate BP-check framing between Plan 2, Plan 3, and Doctor Escort, replaced solo portrait on Plan 1 with `companion-visits.webp` (elder + younger companion), promoted `customisable-care.webp` (Indian nurse + elder in mundu + family member) to Plan 2, and generated clean neutral architectural/editorial 4:3 WebP illustrations for slots lacking real commercial Kerala photos (`home-nurse-assistance.webp`, `doctor-appointment-escort.webp`, `yearly-memory-book.webp`, `hospital-to-home-pack.webp`, `blog-home-safety-kerala.webp`).
- Mirrored processed WebPs cleanly in `/mobile/assets/images` and listed every missing photograph and video needed in `docs/MEDIA-CREDITS.md` and `/credits`.
