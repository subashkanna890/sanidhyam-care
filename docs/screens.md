# Sanidhyam Screen & Route Inventory

## Public & Auth Routes (`/web` — Phase 1 & 2 Complete)
| Route | Screen | Status |
| :--- | :--- | :--- |
| `/` | Home (Video/Poster Hero Slider, Scroll-Reveal Statement, Pinned Care/Trust/Comfort/Safety, 11 Senior Services Grid, Stats, Gradient Orb, How It Works, Stories, Insights, CTA Band, Footer, Sanidhyam Assistant) | Live |
| `/services` | All 11 Old-Age Care Services Directory | Live |
| `/services/[slug]` | Senior Care Service Detail (Admin-Assigned Care Guarantee) | Live |
| `/how-it-works` | Care Requester & Care Partner Workflow + Verification & 100m Geofencing | Live |
| `/about` | About Sanidhyam | Live |
| `/blog` | Senior Care Insights | Live |
| `/blog/[slug]` | Article Detail | Live |
| `/careers` | Care Partner & Coordinator Careers | Live |
| `/faq` | FAQ (Care Requesters, Care Partners, Safety & Verification, Attendance & Care Logs) | Live |
| `/contact` | Enquiry Form & Sanidhyam Coordination Desk | Live |
| `/privacy` & `/terms` | Elder Medical Privacy & Service Terms | Live |
| `/login` & `/signup` | 3-Role Auth Entry (`CARE_REQUESTER`, `CARE_PARTNER`; Admin seeded only) | Live |

## Portal Routes (Phases 3–6)
- `/admin/*`: Admin Overview KPIs, Enquiries -> Request conversion, Care Requests + Assign Partner panel, Care Partner Approval Queue, Attendance & Live Map, Leave Management, Reports (CSV/PDF), Complaints/Reviews/SOS, Settings & CMS.
- `/partner/*`: Today Shift + Geofenced Check-In/Out (100m Haversine), Assignments (Accept/Decline), Care Log & Medicine Checklist, Attendance Calendar, Leave & Shift Swap, Profile/Documents, SOS.
- `/requester/*`: Care Dashboard, Submit Care Request (with Map Pin), Elder Profiles, Care Partner Work View (live attendance map, care logs, vitals chart, downloadable reports), Rating/Complaint, Coordinator Chat, SOS.
