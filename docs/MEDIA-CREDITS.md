# Sanidhyam Media Credits & Required Media List

All third-party photographs below are commercial-use Creative Commons works sourced from Wikimedia Commons and Openverse (Flickr) with attribution preserved below and on [`/credits`](https://sanidhyam.16-179-192-124.sslip.io/credits). Images were cropped (`4:3`, `1600x1200` and `800x600`), converted to WebP, and stripped of personal EXIF metadata.

Original neutral editorial illustrations (5 SVG-derived `4:3` WebPs) were created in-house, and the 4 hero background videos (`/web/media-source/1..4*.mp4` -> `hero-1..4-1080.v3.{mp4,webm}` and `hero-1..4-720.v3.{mp4,webm}` plus `1920` / `1280` `.v2.webp` posters) were encoded directly from Sanidhyam's supplied Kerala senior-care clips as seamless `9.50s` `xfade` loops with normalized `-18 LUFS` stereo `48 kHz` audio (`AAC-LC 128 kbps` in MP4, `Opus 128 kbps` in WebM) and `0.4s` fade/crossfade boundaries.

---

## 1. Third-Party Photograph Credits (`/web/public/images` & `/mobile/assets/images`)

| File | Placement | Original Work & Source URL | Creator / Author | License |
| :--- | :--- | :--- | :--- | :--- |
| `companion-visits.webp` | Companion Visits (Plan 1) | [Thatha and Me (1)](https://www.flickr.com/photos/27526538@N07/3074177116) | mynameisharsha | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |
| `customisable-care.webp` | Customisable Care (Plan 2) | [Pretty Nurse](https://www.flickr.com/photos/27526538@N07/2897141031) | mynameisharsha | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |
| `emergency-hospital-escort.webp` | Emergency Hospital Escort | [Ananthapuri Hospitals and Research Institute](https://commons.wikimedia.org/wiki/File:Ananthapuri_Hospitals_and_Research_Institute.jpg) | Athulvis | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `festival-birthday-visit.webp` | Festival or Birthday Visit | [Onam pookalam](https://commons.wikimedia.org/wiki/File:Onam_pookalam.jpg) | Rajeev Nair | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| `sanidhyam-circle.webp` | Sanidhyam Circle | [Traditional Kerala house in Mattanur](https://commons.wikimedia.org/wiki/File:Traditional_Kerala_house_in_Mattanur.jpg) | Prof tpms | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `blog-companionship-tea.webp` | Blog: Twice-Weekly Presence | [Asian grandfather](https://www.flickr.com/photos/47850033@N08/36119610724) | Nithi clicks | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| `blog-boundaries-trust.webp` | Blog: Strict Boundary Rule | [A village woman in Kerala](https://commons.wikimedia.org/wiki/File:A_village_woman_in_Kerala.jpg) | Shagil Kannur | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |

---

## 2. Hero Background Videos (Illustrative AI-Generated Visuals — `/web/public/videos/` + `/web/public/images/`)

All four hero background videos were **AI-generated via Google Gemini / Veo generative video** and depict fictional scenarios and fictional characters; they do **not** show real Sanidhyam families, elders, companions, or nurses (see `/media-credits`). Each clip includes its original ambient audio track normalized to ~`-18 LUFS` (`-1.5 dBTP` max true peak) with seamless `0.5s` `acrossfade` and `0.4s` fade-in/out boundaries. No separate background music track was needed (`ambient-N.mp3` fallback remains ready for future silent clips). Real photographs and consented pilot videos will replace them after the Thiruvananthapuram pilot launches. Rebuild from `/web/media-source/` in one command via `npm run build:hero-videos`.

| Versioned Output Files | Source Clip | Tool & Usage Notice | Codec / Specs & Sizes |
| :--- | :--- | :--- | :--- |
| `hero-1-1080.v3.mp4`, `hero-1-720.v3.mp4`, `.v3.webm`, `hero-1{.v2,-1280.v2}.webp` | `1-companion-tea.mp4` (`848x480`, `7.49 MB`) | AI-generated via Google Gemini / Veo (illustrative companion tea visit; fictional) | `1920x1086` + `1280x724`, `24fps`, `10.00s`, AAC/Opus 48kHz stereo |
| `hero-2-1080.v3.mp4`, `hero-2-720.v3.mp4`, `.v3.webm`, `hero-2{.v2,-1280.v2}.webp` | `2-doctor-nurse-visit.mp4` (`848x480`, `5.81 MB`) | AI-generated via Google Gemini / Veo (illustrative nurse BP check; fictional) | `1920x1086` + `1280x724`, `24fps`, `10.00s`, AAC/Opus 48kHz stereo |
| `hero-3-1080.v3.mp4`, `hero-3-720.v3.mp4`, `.v3.webm`, `hero-3{.v2,-1280.v2}.webp` | `3-home-nurse-care.mp4` (`848x480`, `5.43 MB`) | AI-generated via Google Gemini / Veo (illustrative indoor mobility support; fictional) | `1920x1086` + `1280x724`, `24fps`, `10.00s`, AAC/Opus 48kHz stereo |
| `hero-4-1080.v3.mp4`, `hero-4-720.v3.mp4`, `.v3.webm`, `hero-4{.v2,-1280.v2}.webp` | `4-family-community.mp4` (`1280x720`, `11.08 MB`) | AI-generated via Google Gemini / Veo (illustrative family video call; fictional) | `1920x1080` + `1280x720`, `24fps`, `9.50s`, AAC/Opus 48kHz stereo |

---

## 3. In-House Card Illustrations & Photos Needed (`1600x1200` + `800x600` `4:3` WebP)

Generated in-house by Sanidhyam using **hand-authored SVG vector diagrams rendered to WebP via headless Chromium** (non-photographic schematics depicting zero real individuals or clients; ready to replace with consented Kerala pilot photography):

| Filename | Slot | Dimensions | Desired Kerala Photograph Subject |
| :--- | :--- | :--- | :--- |
| `home-nurse-assistance.webp` (+ `-800.webp`) | Home Nurse Assistance (Plan 3) | `1600x1200` & `800x600` (`4:3`) | Nurse in uniform supporting an elderly Kerala parent walking or eating lunch comfortably at home |
| `doctor-appointment-escort.webp` (+ `-800.webp`) | Doctor Appointment Escort | `1600x1200` & `800x600` (`4:3`) | Companion helping an elderly parent step safely from a car or walk with a walker at a clinic entrance |
| `yearly-memory-book.webp` (+ `-800.webp`) | Yearly Memory Book | `1600x1200` & `800x600` (`4:3`) | Elderly Kerala parent smiling while sharing stories over old printed family photograph albums |
| `hospital-to-home-pack.webp` (+ `-800.webp`) | Hospital-to-Home Pack | `1600x1200` & `800x600` (`4:3`) | Senior recovering at home in an armchair with a nurse seated calmly beside them (non-hospital setting) |
| `blog-home-safety-kerala.webp` (+ `-800.webp`) | Blog: Home Safety Checklist | `1600x1200` & `800x600` (`4:3`) | Person inspecting bathroom grab bars, bright corridor lighting, or non-slip flooring in a Kerala home |
