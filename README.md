# Sanidhyam — Old-Age Home Care Service Platform

**"സാന്നിധ്യം · the presence"** — *Trusted care for your parents, right at home.*

An old-age-only in-home care platform connecting families (**Care Requesters**) with admin-verified senior caregivers and home nurses (**Care Partners**), overseen by **Admin** coordinators with geofenced attendance and daily care reporting.

## Monorepo Structure
- `backend/`: NestJS + Prisma ORM + PostgreSQL API (`/api/v1`), Socket.IO real-time updates, cron jobs (`@nestjs/schedule`), Multer signed private uploads, PDFKit reports, Nodemailer & Expo Push notifications.
- `shared/` (`@sanidhyam/shared`): Design tokens (`tokens.ts`), 3-role domain types (`types.ts`), senior-only seed data (`mockData.ts`), and typed API layer (`mockApi.ts`).
- `web/`: Next.js (App Router) + TypeScript + Tailwind CSS responsive public site + 3 full real-time portals (`/admin`, `/partner`, `/requester`).
- `mobile/`: React Native (Expo) + TypeScript mobile application with `expo-secure-store` session persistence, role-based portals, foreground GPS geofence check-in (`expo-location`), and `AsyncStorage` offline care-log sync.
- `docs/`: Portal architecture decisions & demo accounts ([`PORTALS.md`](docs/PORTALS.md)), media credits (`MEDIA-CREDITS.md`), screen inventory (`screens.md`), and verification screenshots (`screenshots/`).

## Brand & Design Decisions
- **Brand Assets**: Official **Sanidhyam** PNG logos stored in `web/public/brand/` and `mobile/assets/brand/`, rendered via `<Logo />` with automatic `sanidhyam-logo-full-light.png` switching on dark sections, plus generated favicons, OG image (`1200x630`), PWA manifest icons, and Expo icons (`icon.png`, `adaptive-icon.png`, `splash.png`, `notification-icon.png`).
- **Palette**: Sampled directly from the Sanidhyam logo — Primary Dark Green `#13463F` (`50–950` ramp), Accent Amber `#F6B444` (`50–900` ramp), and Tagline Brown `#885B10`.
- **Typography**: `Plus Jakarta Sans` (`200–700`) + `Inter` + `Noto Sans Malayalam` so `"സാന്നിധ്യം · the presence"` renders sharply across web and mobile.
- **3 Roles & Admin-Assigned Model**: Strictly `ADMIN`, `CARE_PARTNER`, and `CARE_REQUESTER` (`Care Partner` is a role title only). Admin reviews Care Requests and assigns verified Care Partners.

## Run Locally (One Command Each)

```powershell
# 1. Start Web App (open http://localhost:3000)
cd "d:\my works\home care service"
npm run dev:web

# 2. Start Mobile App (Expo)
cd "d:\my works\home care service"
npm run dev:mobile
```

### Typecheck & Lint
```powershell
cd "d:\my works\home care service"
npm run typecheck
npm run lint:web
```
