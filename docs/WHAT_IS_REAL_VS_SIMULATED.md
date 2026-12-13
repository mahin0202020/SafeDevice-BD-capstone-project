# SafeDevice BD — Real vs. Rule-Based / Simulated vs. Not Integrated

This transparent architectural boundary matrix is included for capstone defense evaluation.

| Feature / Module | Status | Implementation Details |
|---|---|---|
| User Auth, Registration, Password Reset | **REAL** | Supabase Auth (`@supabase/ssr`), HTTP-only session cookies, Next.js middleware protection |
| Database & Row Level Security (RLS) | **REAL** | Supabase PostgreSQL (`0001_schema.sql`, `0002_reports.sql`, `0003_safedevice_complete.sql`) |
| IMEI Luhn Validation & HMAC Hashing | **REAL** | Server-side Luhn checksum + HMAC-SHA256 (`IMEI_HMAC_SECRET`), never exposing raw secret |
| IMEI Search Activity Logging & Rate Limit | **REAL** | Logged in `imei_search_logs` with transparent `gps` / `approximate` / `none` tags + 20/hr limit |
| Location-Based Lost Device Alerts | **REAL** | Matches verified `lost_reports` by IMEI/serial and highlights reported area (Tongi, Uttara, Mirpur, etc.) without exposing victim PII |
| Multi-Device Reporting & Recovery | **REAL** | Supports mobile, laptop, tablet, other; owner recovery marking + `recovery_cases` + `audit_logs` |
| Ownership Transfer Workflow | **REAL** | Dual-consent (seller initiate + buyer accept) + Admin approval + `audit_logs` |
| AI GD Document Screening | **RULE-BASED / PROTOTYPE** | Python FastAPI (`PyMuPDF` + `OpenCV` QR + Bangla regex + metadata/font/overlay-box tamper heuristics + PII masking) with built-in Next.js fallback. Never claims official police authenticity. |
| "How SafeDevice BD Works" Explainer | **INTERACTIVE STORYBOARD + REAL VIDEO UPLOAD/EMBED** | 11-scene Bangla + English subtitle animated storyboard plus functional local MP4/WebM & YouTube embed player (no fake pre-rendered player) |
| Demo Dataset (100 users, 190 devices, etc.) | **DEMO / SYNTHETIC** | Reproducible CSV/JSON files + idempotent `/api/demo/seed` endpoint; clearly labelled `DEMO / SYNTHETIC` |
| Official Bangladesh Police / BTRC / NEIR API | **NOT INTEGRATED** | Intentionally not mocked or claimed; all UI disclaimers explicitly state checks cover SafeDevice BD records only |
