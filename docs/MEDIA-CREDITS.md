# Sanidhyam Media Credits & Video Asset Guide

## Photos (Downloaded & Optimized as WebP)
All images are stored in `/web/public/images/` and mirrored in `/mobile/assets/images/`.
Source: [Unsplash](https://unsplash.com/) — **Unsplash License** (free for commercial and non-commercial use; attribution optional, recorded here for provenance).

| File Name | Usage | Unsplash Source URL |
| :--- | :--- | :--- |
| `elderly-care-companionship.webp` | Elderly Companionship service | https://images.unsplash.com/photo-1765896387387-0538bc9f997e |
| `personal-care-hygiene.webp` | Personal Care & Hygiene service | https://images.unsplash.com/photo-1773227060446-93239a553f1f |
| `mobility-fall-prevention.webp` | Mobility & Fall Prevention service | https://images.unsplash.com/photo-1773227055624-07b515ba87c5 |
| `medication-reminders.webp` | Medication Reminders service | https://images.unsplash.com/photo-1631815585659-88a8c2ef71c2 |
| `home-nursing-support.webp` | Home Nursing Support service | https://images.unsplash.com/photo-1765896387387-0538bc9f997e |
| `dementia-alzheimers-care.webp` | Dementia & Alzheimer's Care service | https://images.unsplash.com/photo-1762955911431-4c44c7c3f408 |
| `post-surgery-recovery-care.webp` | Post-Surgery Recovery Care service | https://images.unsplash.com/photo-1772790919850-b2810d14e6f5 |
| `night-attendant-care.webp` | Night Attendant service | https://images.unsplash.com/photo-1773227054058-afd18b554e8f |
| `physiotherapy-assistance.webp` | Physiotherapy Assistance service | https://images.unsplash.com/photo-1772790919850-b2810d14e6f5 |
| `meal-preparation-feeding.webp` | Meal Preparation & Feeding Help | https://images.unsplash.com/photo-1768757076530-514fa55aed28 |
| `palliative-comfort-care.webp` | Palliative & Comfort Care service | https://images.unsplash.com/photo-1566616213894-2d4e1baee5d8 |
| `hero-1.webp` | Hero Slide 1 Poster (Mobility & Senior Support) | https://images.unsplash.com/photo-1773227055624-07b515ba87c5 |
| `hero-2.webp` | Hero Slide 2 Poster (Home Nursing Support) | https://images.unsplash.com/photo-1631815585659-88a8c2ef71c2 |
| `hero-3.webp` | Hero Slide 3 Poster (Elderly Companionship) | https://images.unsplash.com/photo-1768757076530-514fa55aed28 |
| `hero-4.webp` | Hero Slide 4 Poster (Medication & Daily Logs) | https://images.unsplash.com/photo-1765896387387-0538bc9f997e |
| `hero-5.webp` | Hero Slide 5 Poster (Dementia & Daily Comfort) | https://images.unsplash.com/photo-1762955911431-4c44c7c3f408 |
| `story-family-1.webp` | Family Story 1 portrait | https://images.unsplash.com/photo-1752070288089-3035e04c4e1b |
| `story-partner-1.webp` | Care Partner Story portrait | https://images.unsplash.com/photo-1566616213894-2d4e1baee5d8 |
| `story-family-2.webp` | Family Story 2 portrait | https://images.unsplash.com/photo-1761961851855-575e74ccfa30 |
| `blog-fall-prevention.webp` | Blog: Home Fall Prevention | https://images.unsplash.com/photo-1773227055624-07b515ba87c5 |
| `blog-dementia-routine.webp` | Blog: Dementia Evening Routines | https://images.unsplash.com/photo-1762955911431-4c44c7c3f408 |
| `blog-post-stroke-care.webp` | Blog: Post-Stroke Home Recovery | https://images.unsplash.com/photo-1772790919850-b2810d14e6f5 |

## Hero Looping Background Videos (`/web/public/videos/`)
`HeroSlider.tsx` plays all 5 local H.264 MP4 elderly-care video clips (`muted`, `autoPlay`, `loop`, `playsInline`, active video synced via `play()`/`pause()`, slide 1 `preload="auto"` and slides 2–5 `preload="none"`, `600ms` crossfade, paused automatically when inactive, when tab is hidden, or under `prefers-reduced-motion`). Audio tracks were stripped (`mp4a: False`).

1. `/web/public/videos/hero-1.mp4` — Mobility & Senior Support (`poster: /images/hero-1.webp`)
2. `/web/public/videos/hero-2.mp4` — Home Nursing Support (`poster: /images/hero-2.webp`)
3. `/web/public/videos/hero-3.mp4` — Elderly Companionship (`poster: /images/hero-3.webp`)
4. `/web/public/videos/hero-4.mp4` — Medication & Daily Logs (`poster: /images/hero-4.webp`)
5. `/web/public/videos/hero-5.mp4` — Dementia & Daily Comfort (`poster: /images/hero-5.webp`)
