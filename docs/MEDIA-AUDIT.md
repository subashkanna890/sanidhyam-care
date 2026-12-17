# Sanidhyam Media & Floating Widget Audit

## 1. Floating Call Back Removal
- Deleted [`/web/src/components/home/SanidhyamAssistant.tsx`](../web/src/components/home/SanidhyamAssistant.tsx), its bottom-right `56x56` fixed button, floating slide-up state, and associated position test scripts/screenshots.
- Removed floating variant props in `CallBackPanel.tsx` and kept the Header Phone icon + `PhonePopover` dialog (`POST /enquiries` with `type: 'CALLBACK'`) intact.
- Updated `HeroSlider.tsx` bottom progress-bar margin cleanly to `bottom-[56px]` and updated `web/tests/layout-alignment.spec.ts` to assert zero floating bottom-right button exists.

## 2. Hero Video Diagnosis & Replacement
- **Root cause found:** Previously `web/public/videos/` contained no MP4/WebM files (old Western stock MP4s were removed), and `page.tsx` set `hasVideo: false` when files were absent while `HeroSlider.tsx` fell back permanently to rendering `<Image>` still photos under a dark scrim.
- **Fix applied:** Removed `<Image>` completely from `HeroSlider.tsx`; mounted all 4 looping muted `<video playsInline>` elements (`preload="auto"` on slide 1, `preload="metadata"` on slides 2–4, paused off-screen slides, `onEnded` advance fallback, `prefers-reduced-motion` poster behavior) with soft gradient text scrims; generated neutral deep-emerald/amber atmospheric H.264 MP4 + VP9 WebM placeholders + extracted `hero-1..4.webp` frame posters via `ffmpeg`. Replaced old Flickr/Wikimedia stills (`hero-1..4.webp`) out of hero slots.

## 3. Card Uniqueness & Asset Clean-up
- Ensured all `12` content cards (`9` Services + `3` Blog articles) have distinct images and distinct subjects: eliminated duplicate BP-check framing between Plan 2, Plan 3, and Doctor Escort, replaced solo portrait on Plan 1 with `companion-visits.webp` (elder + younger companion), promoted `customisable-care.webp` (Indian nurse + elder in mundu + family member) to Plan 2, and generated clean neutral architectural/editorial 4:3 WebP illustrations for slots lacking real commercial Kerala photos (`home-nurse-assistance.webp`, `doctor-appointment-escort.webp`, `yearly-memory-book.webp`, `hospital-to-home-pack.webp`, `blog-home-safety-kerala.webp`).
- Mirrored processed WebPs cleanly in `/mobile/assets/images` and listed every missing photograph and video needed in `docs/MEDIA-CREDITS.md` and `/credits`.
