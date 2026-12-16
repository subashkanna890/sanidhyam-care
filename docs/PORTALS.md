# Sanidhyam Portals Architecture & Engineering Decisions

**Platform:** Sanidhyam (`സാന്നിധ്യം · the presence`) — Old-Age Home Care Only  
**Stack:** NestJS (`backend/`) + PostgreSQL/Prisma + Socket.IO + Next.js App Router (`web/`) + Expo React Native (`mobile/`)

---

## 1. Roles, Authentication & Session Persistence
Only three roles operate inside Sanidhyam portals:
1. **`ADMIN`**: Operations staff (verification queue, partner matching, assignments, attendance/leave governance, complaints/reviews, SOS dispatch, CMS, settings, audit logs). Cannot register publicly.
2. **`CARE_PARTNER`**: Verified home care professionals working assigned visits, logging GPS check-in/out & daily care reports, managing leave and availability.
3. **`CARE_REQUESTER`**: Families submitting care requests for elders, viewing attendance, daily vitals/care reports, filing complaints/partner-change tickets, and rating Care Partners.

- **Verification Gate:** Public signup sets `status = PENDING_VERIFICATION`. Login and JWT access/refresh issuing block unverified (`PENDING_VERIFICATION`, `REJECTED`, `SUSPENDED`) accounts at API level with structured error codes (`ACCOUNT_NOT_VERIFIED`, `ACCOUNT_REJECTED`, `ACCOUNT_SUSPENDED`).
- **Web Session Persistence:** `httpOnly`, `SameSite=Lax`, `Path=/` cookies (`sanidhyam_access` 15 min, `sanidhyam_refresh` 7 days / 30 days with Remember Me) issued through `/api/v1` proxy + silent single-flight token refresh + `BroadcastChannel` cross-tab logout.
- **Mobile Session Persistence:** Refresh tokens stored exclusively in `expo-secure-store` (`sanidhyam_mobile_refresh_token`), short-lived access tokens kept in memory with silent refresh via `x-client-type: mobile`.

---

## 2. Seeded Demo Accounts (Idempotent Non-Destructive Seed)
> Never resets the database. Re-running `npm run seed` preserves existing data while ensuring baseline records exist.

| Role | Email | Password | Portal URL |
| :--- | :--- | :--- | :--- |
| `ADMIN` | `admin@gmail.com` | `admin123` | `/admin` |
| `CARE_PARTNER` | `priya@gmail.com` | `Sanidhyam@123` | `/partner` |
| `CARE_PARTNER` | `lakshmi.partner@sanidhyam.in` | `Sanidhyam@123` | `/partner` |
| `CARE_PARTNER` | `arjun.partner@sanidhyam.in` | `Sanidhyam@123` | `/partner` |
| `CARE_REQUESTER` | `kumar@gmail.com` | `Sanidhyam@123` | `/requester` |
| `CARE_REQUESTER` | `siddharth.family@sanidhyam.in` | `Sanidhyam@123` | `/requester` |

---

## 3. Portal URLs & Navigation Map
### Admin Portal (`/admin/*`)
- `/admin` — Live KPIs (pending verifications, new requests, active assignments, partners on duty today, missed shifts, open complaints, open SOS), charts & Needs Attention queue
- `/admin/verifications` — Care Partner & Care Requester verification queue with checklist, bulk actions, signed doc preview
- `/admin/care-requests` & `/admin/care-requests/[id]` — Paginated requests, state machine transitions, smart Partner Candidate Matcher (distance, skills, availability, leave/client limit conflicts)
- `/admin/assignments` — Active assignments, replacement shift queue, reassign/swap partner
- `/admin/enquiries` — Lead status management (`NEW -> CONTACTED -> CONVERTED / CLOSED`), one-click convert to draft request
- `/admin/partners` — Partner roster, skills, verification history, suspend/reinstate
- `/admin/requesters` — Family roster, elder profiles, care history
- `/admin/attendance` — Daily shift attendance log, late flags, manual regularization approvals, CSV export
- `/admin/leave` — Leave approvals, balance adjustments, automatic shift `NEEDS_REPLACEMENT` flagging
- `/admin/reports` — Submitted daily care logs, vital anomalies, open incidents
- `/admin/complaints` — Complaints & Partner Change requests + Moderated monthly reviews
- `/admin/sos` — Live emergency SOS dispatch & resolution notes
- `/admin/messages` — Real-time Socket.IO chat & Admin announcements broadcast
- `/admin/analytics` — Metrics, operational KPIs & billing toggle
- `/admin/cms` — Services, FAQs, and Blog CMS
- `/admin/settings` — Geofence radius, check-in window/grace rules, vital thresholds, client capacity limit & Audit Log viewer

### Care Partner Portal (`/partner/*`)
- `/partner`, `/partner/offers`, `/partner/clients`, `/partner/schedule`, `/partner/check-in`, `/partner/care-log`, `/partner/attendance`, `/partner/leave`, `/partner/incidents`, `/partner/messages`, `/partner/documents`, `/partner/settings`

### Care Requester Portal (`/requester/*`)
- `/requester`, `/requester/elders`, `/requester/requests`, `/requester/requests/[id]`, `/requester/reports` (+ PDF export daily/weekly/monthly), `/requester/attendance`, `/requester/incidents`, `/requester/complaints`, `/requester/messages`, `/requester/settings`

---

## 4. State Machines & Governance Rules
Implemented in `backend/src/common/state-machines.ts`:
- **CareRequest:** `SUBMITTED -> UNDER_REVIEW -> ASSIGNED -> ACCEPTED -> ACTIVE <-> PAUSED -> COMPLETED` (plus `CANCELLED` before completion and `REJECTED` from `SUBMITTED`/`UNDER_REVIEW` with mandatory admin reason).
  - Unanswered (`24h`) or declined partner assignments automatically return the request to `UNDER_REVIEW` and alert admins.
  - Requester edits allowed only in `SUBMITTED` or `UNDER_REVIEW`; Pause/Resume only in `ACTIVE`/`PAUSED`; Extensions allowed within 7 days of `endDate`.
- **Shift:** `SCHEDULED -> IN_PROGRESS -> COMPLETED` (also `MISSED`, `CANCELLED`, `NEEDS_REPLACEMENT -> SCHEDULED`).
  - Auto-generated when a Care Partner accepts an assignment using `workingDays`, `shiftStartTime`, `shiftEndTime`, `startDate`, and `endDate`.
- **Geofence & Attendance:**
  - Check-in window opens **15 min** before shift start and closes **60 min** after (`Setting` configurable).
  - Grace period default **10 min** (beyond 10 min marks `LATE`).
  - Haversine check against pinned home coordinates: default radius **100m**, minimum GPS accuracy **100m**, mock GPS locations rejected (`400`).
  - Check-out requires a submitted Daily Care Log for the shift (`CARE_LOG_REQUIRED`) and valid geofence coordinates.
- **Vitals & Automatic Incidents:** Readings outside configured thresholds (`bpSystolic 90–150`, `bpDiastolic 60–95`, `sugar 70–200`, `spo2 >= 92`, `temp 35.8–37.8°C`, `pulse 55–105`) automatically create a `VITAL_ANOMALY` `Incident` and trigger real-time + email alerts to Admin and Care Requester.
- **Privacy Enforcement:**
  - Care Partners view full elder health/emergency/exact address details only on `ACTIVE` / accepted assignments.
  - Care Requesters view Partner phone and verification docs only after assignment acceptance.
  - Sensitive document access logs an `AuditLog` entry and uses HMAC-signed expiring URLs (`/api/v1/uploads/signed/:id`).
