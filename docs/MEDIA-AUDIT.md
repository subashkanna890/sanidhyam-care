# Sanidhyam Media Audit

Audited across `/web`, `/shared`, `/mobile`, and `/backend`. Every old western/generic stock image and video has been removed from `/web/public/images`, `/web/public/videos`, and `/mobile/assets/images`, and replaced with verified Kerala and South Indian photography processed with `sharp` (`rotate()`, EXIF stripped, uniform 16:9 `1600x900` hero posters + `-800.webp` variants, uniform 4:3 `1600x1200` + `800x600` card WebPs).

---

## 1. Website Hero Slides (`/web/src/app/page.tsx` -> `HeroSlider.tsx`)

| Slot | Previous Asset(s) | Issues Found | New Kerala / Indian Asset(s) | Status |
| :--- | :--- | :--- | :--- | :--- |
| Hero Slide 1 (`Plan 1 · Companion Visits`) | `/images/hero-1.webp`, `/videos/hero-1.mp4` (7.7 MB) | Non-Kerala western stock home scene & clip | `/images/hero-1.webp` (`1600x900`, `hero-1-800.webp` variant); `hero-1.mp4` & `hero-1.webm` ready slot | Replaced poster; removed stock video |
| Hero Slide 2 (`Plan 2 · Customisable Care`) | `/images/hero-2.webp`, `/videos/hero-2.mp4` (29.2 MB) | Non-Kerala stock nurse/senior bedroom clip | `/images/hero-2.webp` (`1600x900`, `hero-2-800.webp`); `hero-2.mp4` & `hero-2.webm` ready slot | Replaced poster; removed stock video |
| Hero Slide 3 (`Thiruvananthapuram Pilot`) | `/images/hero-3.webp`, `/videos/hero-3.mp4` (5.1 MB) | Non-Kerala portrait crop (`1600x2133`) & foreign video | `/images/hero-3.webp` (`1600x900`, `hero-3-800.webp`); `hero-3.mp4` & `hero-3.webm` ready slot | Replaced poster; removed stock video |
| Hero Slide 4 (`Weekly Report & Boundaries`) | `/images/hero-4.webp`, `/videos/hero-4.mp4` (29.4 MB) | Duplicate with `hero-medication-help.webp`, foreign stock video | `/images/hero-4.webp` (`1600x900`, `hero-4-800.webp`); `hero-4.mp4` & `hero-4.webm` ready slot | Replaced poster; removed stock video |
| Unused Hero Video 5 & Posters | `hero-5.mp4` (30.4 MB), `hero-5.webp`, `hero-bp-check.webp`, `hero-medication-help.webp`, `hero-walking-care.webp`, `hero-tea-companionship.webp` | Unreferenced/duplicated western stock assets | Deleted completely | Removed |

> **Video Note:** No genuine commercial-license Kerala elder-care home-visit video footage was available via unblocked free sources (`pexels.com` and `pixabay.com` return `HTTP 403`; Wikimedia Commons `Kerala` videos are tourism/festival streams). Old stock videos (`~102 MB` total) were removed. `HomePage` automatically detects `/videos/hero-1..4.mp4` and `.webm` on disk via `fs.existsSync`, preventing 404 console errors until genuine Kerala footage is placed in `/web/public/videos`.

---

## 2. Services & Plan Cards (`/shared/src/mockData.ts` -> `/`, `/services`, `/services/[slug]`)

All 9 cards use unique `4:3` `1600x1200` WebP images (`*-800.webp` generated for compact mobile parity) and clean `border-neutral-200` framing with zero baked dark borders.

| ID | Service / Plan Title | Previous Asset & Issue | Replacement Kerala / Indian Asset (`4:3`) |
| :--- | :--- | :--- | :--- |
| `svc-1` | Companion Visits (Plan 1) | `elderly-care-companionship.webp` (duplicate of `svc-3`, western nurse) | `/images/companion-visits.webp` (Smiling Kerala elder in traditional white neriyathu) |
| `svc-2` | Customisable Care (Plan 2) | `physiotherapy-assistance.webp` (`1200x1798` portrait, baked dark border, duplicate of `blog-3`) | `/images/customisable-care.webp` (Indian clinician checking BP with sphygmomanometer) |
| `svc-3` | Home Nurse Assistance (Plan 3) | `home-nursing-support.webp` (exact byte duplicate of `svc-1`) | `/images/home-nurse-assistance.webp` (Indian BP cuff check & clinical care sheet) |
| `svc-4` | Emergency Hospital Escort | `mobility-fall-prevention.webp` (western outdoor walker, duplicate of `blog-1`) | `/images/emergency-hospital-escort.webp` (Ananthapuri Hospitals Accident & Emergency Care, Thiruvananthapuram) |
| `svc-5` | Doctor Appointment Escort | `medication-reminders.webp` (generic non-Kerala medication image) | `/images/doctor-appointment-escort.webp` (Outpatient clinic check-up desk consultation in India) |
| `svc-6` | Festival or Birthday Visit | `meal-preparation-feeding.webp` (`1200x1600` non-Kerala food photo) | `/images/festival-birthday-visit.webp` (Traditional Kerala circular floral Onam pookalam) |
| `svc-7` | Sanidhyam Circle | `hero-tea-companionship.webp` (`1600x2133`, reused on `blog-2`) | `/images/sanidhyam-circle.webp` (Traditional Kerala courtyard house with small group under palms) |
| `svc-8` | Yearly Memory Book | `personal-care-hygiene.webp` (non-Kerala stock image) | `/images/yearly-memory-book.webp` (Traditional Kozhikode Kerala banana-leaf sadya meal) |
| `svc-9` | Hospital-to-Home Pack | `night-attendant-care.webp` (generic night bedroom image) | `/images/hospital-to-home-pack.webp` (Quiet traditional whitewashed Kerala verandah home by coconut trees) |

---

## 3. Insights / Blog Cards (`/shared/src/mockData.ts` -> `/`, `/blog`, `/blog/[slug]`)

| ID | Article Title | Previous Asset & Issue | Replacement Kerala / Indian Asset (`4:3`) |
| :--- | :--- | :--- | :--- |
| `blog-1` | Home Safety Checklist: Simple Changes That Prevent Senior Falls | `blog-fall-prevention.webp` (duplicate of `svc-4`) | `/images/blog-home-safety-kerala.webp` (Kerala tiled courtyard pavilion with clean steps & verandah railings) |
| `blog-2` | Why Twice-Weekly Human Presence Beats Phone Check-Ins | `hero-tea-companionship.webp` (reused from `svc-7`, `1600x2133` portrait) | `/images/blog-companionship-tea.webp` (Smiling senior South Indian man at sunlit home window) |
| `blog-3` | Our Strict Boundary Rule: Zero Medicines, Cash, OTPs or PINs | `blog-post-stroke-care.webp` (`1200x1798` portrait, baked dark border, reused from `svc-2`) | `/images/blog-boundaries-trust.webp` (Smiling elderly South Indian woman in green cotton saree) |

---

## 4. "The Sanidhyam Promise" Cards (`testimonials` -> `/`, `DomainCards.tsx`)

- Removed `/images/story-family-1.webp`, `/images/story-partner-1.webp`, and `/images/story-family-2.webp` (synthetic portrait stock avatars on promise/principle cards).
- Switched both `src/app/page.tsx` and `DomainCards.tsx` `TestimonialCard` to render neutral sharp-corner `<Avatar>` monogram badges (`CC`, `MB`, `WN`) using `Sanidhyam` palette (`bg-primary-100 text-primary-800`).

---

## 5. Brand Assets, Header / Mobile / Auth / Public Pages

- `web/public/brand/` (`sanidhyam-logo-dark.svg`, `sanidhyam-logo-light.svg`, `sanidhyam-icon.svg`, `sanidhyam-logo-full.png`, `og-image.png`, favicons): Checked and verified `og-image.png` (`1200x630`, crisp official Sanidhyam lockup centered on white — zero foreign stock photos). Kept untouched.
- `/about`, `/how-it-works`, `/careers`, `/contact`, `/faq`, `/login`, `/signup`, `MenuOverlay`: Use text/typographic and UI primitives only — zero stale stock media references. Added `/credits` linked cleanly from the footer (`Photo credits`).
- `/mobile/assets/images/`: Purged all 21 old stock `.webp` copies; mirrored the 16 clean Kerala `.webp` images (`800x600` card WebPs + `1600x900` hero poster WebPs) for web/mobile asset parity.
