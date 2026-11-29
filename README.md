# SafeDevice BD — Complete AI-Assisted Lost & Stolen Device Verification Platform

SafeDevice BD is a full-stack university capstone platform built for Bangladesh to help buyers verify second-hand phones, laptops, tablets, and electronics before purchasing, while helping victims report lost/stolen devices with Bangladesh Police Online GD screening and location-aware alerts.

## Key Features
1. **Mandatory Authentication & RBAC:** Supabase Auth (Register, Login, Forgot/Reset Password, User Profile, Admin Role) with PostgreSQL Row Level Security (RLS).
2. **IMEI / Serial Verification + Location-Based Alerts:** Validates 15-digit IMEIs (Luhn) and laptop/tablet serials, matches HMAC-hashed records, logs every lookup transparently (`GPS` vs `Approximate Area` vs `None`), and displays prominent area-linked warnings (e.g., *Tongi, Gazipur*) ONLY when an IMEI/serial matches a verified report—never exposing victim PII.
3. **Multi-Device Lost & Stolen Registry:** Supports Mobile Phones, Laptops, Tablets, and Other Electronics with Lost/Stolen classification, Bangladesh area/district/Thana metadata, and Recovery tracking.
4. **AI-Assisted Bangladesh Police Online GD Screening:** Python FastAPI service (`PyMuPDF` + `OpenCV`) calibrated to `gd.police.gov.bd` Online GD prints (Bangla digit normalization, GD/Tracking/Thana/BP extraction, QR check, metadata/font/white-box tamper checks, automatic PII redaction) plus a built-in Next.js fallback screener. Always routes to Admin manual review.
5. **Ownership Transfer Module:** Previous owner initiates → Buyer accepts with consent → Admin reviews and approves/rejects (with legal ownership disclaimer).
6. **Victim Help Center (Bangladesh):** Direct link to `https://gd.police.gov.bd/`, lost phone guide, GD vs. Criminal Case (FIR) comparison, evidence checklist, emergency numbers with official-verification disclaimer, and interactive Police Station map.
7. **How SafeDevice BD Works:** Post-login 11-step Bangla + English subtitle interactive storyboard + local MP4/YouTube embed player.
8. **Admin Command Center:** 9 KPI cards, Donut & 7-day IMEI charts, Location-based report statistics, Report & GD verification queue, IMEI Search Activity Monitoring table, Ownership Transfer approvals, Audit Logs, and Suspicious Security Events.
9. **Complete Synthetic Demo Dataset:** 100 users, 150 phones, 40 laptops, 30 reports, 20 GD screenings, 100 IMEI searches, and 15 transfers in `docs/demo-data/` (CSV + JSON) + one-click idempotent demo seeder at `/dashboard/demo`.

---

## Step-by-Step Local Installation

### 1. Run Supabase SQL Migrations (In Exact Order)
Open your **Supabase Dashboard → SQL Editor → New Query** and run these 3 files in order:
1. `supabase/migrations/0001_schema.sql` (skip if already executed earlier)
2. `supabase/migrations/0002_reports.sql` (skip if already executed earlier)
3. `supabase/migrations/0003_safedevice_complete.sql` (**NEW — safe to run anytime, fully idempotent**)

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your Supabase keys:
```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
IMEI_HMAC_SECRET=<generate 64-char hex below>
AI_SERVICE_URL=http://localhost:8000
AI_SERVICE_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```
Generate `IMEI_HMAC_SECRET` in PowerShell / Terminal:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
> **Security Rule:** Never expose `SUPABASE_SERVICE_ROLE_KEY` or `IMEI_HMAC_SECRET` in frontend code or prefix them with `NEXT_PUBLIC_`.

### 3. Configure Supabase Auth Redirect URLs
In **Supabase → Authentication → URL Configuration**:
- Site URL: `http://localhost:3000`
- Redirect URLs: add `http://localhost:3000/auth/callback`

### 4. Start the Next.js Web Application
```bash
npm install
npm run dev
```
Open **http://localhost:3000**, register an account, verify email, and log in.

### 5. Promote Yourself to Admin
Open `supabase/seed_admin.sql`, replace `'your-email@example.com'` with your registered email, and run it in **Supabase SQL Editor**. Refresh the browser to see **Admin Dashboard** in the sidebar.

### 6. Start the Python AI GD Screening Service (Optional for Full Forensics)
> Even without starting Python, SafeDevice BD's built-in fallback screener works automatically. For full Bangla text extraction, QR decoding, and font/box forensics, run:
```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate       # Windows PowerShell
# source .venv/bin/activate   # Mac/Linux
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```

---

## Testing the Capstone Demo Flows
1. Go to **Dashboard → Demo Data Setup (`/dashboard/demo`)** and click **Load Demo Dataset**.
2. Go to **IMEI Checker (`/dashboard/imei`)**, select **Tongi, Gazipur**, and check:
   - `356789123456780` → Triggers red **Location-Based Alert** (*Tongi, Gazipur* verified lost phone).
   - `351756051523142` → **Under Verification** (Uttara pending laptop).
   - `354023118842917` → **Recovered Device** (Mirpur recovered phone).
   - `864521057731200` → **Suspicious Report** (Dhanmondi GD flagged for manual review).
   - `490154203237518` → **No Report Found** (with explicit disclaimer).
3. Go to **AI GD Screening (`/dashboard/gd`)** and upload a Bangladesh Police Online GD PDF to see field extraction, PII masking, and explainable screening flags.
4. Go to **Ownership Transfer (`/dashboard/transfers`)** to test dual-consent transfer initiation and acceptance.
5. Go to **Admin Dashboard (`/dashboard/admin`)** to verify reports, approve transfers, view Location-Based stats, inspect IMEI Search Activity logs, and review Audit Logs.

## Deploying to Vercel + Render
1. Push the project to GitHub and import into **Vercel**.
2. Add the same `.env.local` variables in **Vercel → Settings → Environment Variables** (updating `NEXT_PUBLIC_APP_URL` to your `https://your-app.vercel.app` URL).
3. Deploy `ai-service/` on **Render / Railway** (Python Web Service, start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`) and set `AI_SERVICE_URL` in Vercel.
4. Add `https://your-app.vercel.app/auth/callback` in Supabase Auth Redirect URLs.
---

## Team Roles & Responsibilities

| Member | Role | Core Modules |
|---|---|---|
| **Mahin (Member 1)** | Frontend, Supabase & Buyer Flow | Supabase (PostgreSQL Schema, Auth, RLS, Storage), Auth UI, Overview & Walkthrough Video, IMEI Checker (Luhn + Map), My Reports, Buyer Checklist, Nearest Thana UI, Admin Settings UI |
| **Farhan (Member 2)** | Backend APIs, AI Screening & Admin | Lost/Stolen Report API, Python FastAPI GD Screening, Risk Areas (Area-Wise Latest Reports), Admin Review Queue, Audit Logs & Cloud Sync |

## Development Journal

 | 2026-11-29 | Mahin | Refined IMEI Checker Luhn validation, risk status cards, and station map | `lib/imei.ts`, `components/ImeiChecker.tsx`, `app/api/imei/check/route.ts` |
| 2026-11-29 | Mahin | Implemented Lost/Stolen Report API and rule-based Online GD PDF screening | `app/api/reports/create/route.ts`, `ai-service/app/screening.py`, `lib/gd.ts` |
| 2026-11-30 | Mahin | Improved My Reports status tracker and buyer safety checklist UI | `app/dashboard/reports/page.tsx` |
 