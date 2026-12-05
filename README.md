# SafeService BD — Stage 6 (Working Prototype + Demo)

Current project includes Next.js 15 + TypeScript + Tailwind, Supabase authentication, protected dashboard, IMEI lookup against platform reports, lost/stolen phone reporting, rule-based Online GD PDF screening service, admin review flows, recovery actions, police-station map, and a synthetic demo-data workflow. See `docs/STAGES.md` for the staged plan and `docs/DEMO_GUIDE_BN.md` for the presentation walkthrough.

Important: GD screening is currently rule-based, not a trained ML model. IMEI lookup checks only SafeService BD records and is not connected to Bangladesh Police or BTRC.

## 1. Install Node.js 20 or newer
Check with `node -v`.

## 2. Create a Supabase project
supabase.com > New project. Wait until it is ready.

## 3. Create the database
Supabase > SQL Editor > New query > paste all of `supabase/migrations/0001_schema.sql` > Run.

## 4. Environment variables
Copy `.env.example` to `.env.local`. Fill from Supabase > Project Settings > API:
- NEXT_PUBLIC_SUPABASE_URL = Project URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY = anon public key
- SUPABASE_SERVICE_ROLE_KEY = service_role key (secret)
- IMEI_HMAC_SECRET = run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
Leave AI_SERVICE_URL empty for now.

## 5. Supabase auth URLs
Authentication > URL Configuration: Site URL `http://localhost:3000`; add Redirect URL `http://localhost:3000/auth/callback`.

## 6. Run
```
npm install
npm run dev
```
Open http://localhost:3000, register, verify your email, log in.

## 7. Make yourself admin
Edit your email in `supabase/seed_admin.sql` and run it in the SQL Editor.

## 8. Deploy on Vercel
Push to GitHub > Vercel > Add New Project > import. Add the same environment variables (set NEXT_PUBLIC_APP_URL to your Vercel URL). After deploy, add your Vercel URL and `https://YOUR-APP.vercel.app/auth/callback` in Supabase URL Configuration.

## Stage 2 additions
- Dashboard sidebar, `/dashboard/imei` checker, `POST /api/imei/check`, `GET /api/imei/history`.
- Set a real `IMEI_HMAC_SECRET` (PowerShell, copies to clipboard without printing it): `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))" | clip` then paste into `.env.local` and Vercel. Do not change it once real reports exist.
- To see a red result before Stage 3 exists, use `docs/TEST_IMEI.sql`.

## Stage 4 (GD screening) — run the AI service locally
```
cd ai-service
python -m venv .venv
.venv\Scripts\activate          (Windows)   |   source .venv/bin/activate  (Mac/Linux)
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```
Then set `AI_SERVICE_URL=http://localhost:8000` in `.env.local`, restart `npm run dev`, open Dashboard > GD screening.
Test the rules on your own sample: `python tests/run_samples.py path\to\online_gd.pdf`.
For production, deploy `ai-service` separately (Render/Railway/Fly) and put its URL in Vercel's `AI_SERVICE_URL`.

## Stage 3 (reports + admin)
1. Supabase SQL Editor: run `supabase/migrations/0002_reports.sql` (after 0001).
2. Make yourself admin with `supabase/seed_admin.sql` (use your email), then log out and in.
3. Flow: Report a lost phone > Admin panel (Verify) > IMEI checker shows the red result > My reports (mark recovered).


## Stage 6 — presentation demo with synthetic data

1. Confirm that migrations `0001_schema.sql` and `0002_reports.sql` have both been run in Supabase.
2. Confirm `.env.local` contains the Supabase URL, anon key, service-role key and `IMEI_HMAC_SECRET`.
3. Sign in to the app and open Dashboard → **Prepare project demo** (`/dashboard/demo`).
4. Click **Load demo data**. The app creates two fictional sample reports under the signed-in account.
5. Open **IMEI checker** and test the two IMEIs shown on the demo page. One sample is marked verified and one pending. Use `490154203237518` for a no-match test.

**Important:** all generated records are synthetic and visibly labelled as sample data. They are not Bangladesh Police records, do not prove a phone is safe or stolen, and do not contain real police contact details. GD screening remains a rule-based document consistency check; it is not a trained ML model and does not verify documents with Bangladesh Police.

See `docs/DEMO_GUIDE_BN.md` for a Bangla presentation walkthrough and limitations.

## Stage 7 (real data) — run in this order
1. Supabase SQL Editor: run `supabase/migrations/0002_reports.sql` then `0003_real_data.sql` (once each).
2. `npm install`, then check what the sample data holds: `npm run seed:demo:dry`.
3. Load it: `npm run seed:demo` (needs `.env.local`; `IMEI_HMAC_SECRET` must be the same value as on Vercel, otherwise the checker will not match the seeded IMEIs).
4. The script prints the demo admin login (`admin@safeservice.demo`) and a verified IMEI to try. Set your own password with `DEMO_ADMIN_PASSWORD` in `.env.local`.
5. Remove it all later: `npm run seed:demo:clean`.
See `docs/GIT_GUIDE.md` and `docs/DEVELOPMENT_LOG.md`.
