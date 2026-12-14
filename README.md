# 🛡️ SafeDevice BD

**A privacy-first used-phone IMEI risk checker, lost/stolen device registry, and AI-assisted Online GD PDF screening platform built for Bangladesh.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-safedevice--bd.vercel.app-000000?style=for-the-badge&logo=vercel)](https://safedevice-bd.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-15%20App%20Router-000000?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20RLS-3ECF8E?style=for-the-badge&logo=supabase)](https://supabase.com/)
[![FastAPI](https://img.shields.io/badge/Python-FastAPI-009688?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)

---

## 1. What Is SafeDevice BD & Why It Matters

In Bangladesh's secondhand smartphone market, buyers have no simple, accessible way to verify whether a used phone has been reported lost or stolen, or whether a seller's **Online GD (General Diary) PDF** has been digitally altered.

**SafeDevice BD** solves this in one unified platform:
1. **Before Buying:** A buyer enters the phone's 15-digit IMEI (`*#06#`) and immediately gets a **Luhn checksum verification** and a **4-tier risk assessment card** without exposing any victim's private identity.
2. **After Losing a Phone:** A victim submits a **Lost/Stolen Report** with incident location (area/thana) and uploads their **Bangladesh Police Online GD PDF**.
3. **Automated Screening + Human Review:** Our **Python FastAPI microservice** automatically screens the uploaded GD PDF for tampering anomalies (editing software metadata, multiple `%%EOF` revisions, font/overlay/date mismatches) and routes it to an **Admin Review Queue** for human verification.
4. **Victim Support & Safe Handover:** Includes an interactive **Nearby Police Station Map**, evidence checklist, and an admin-approved **Ownership Transfer** workflow.

---

## 2. How the System Works (End-to-End Workflows)

### A. 15-Digit IMEI Lookup & 4-Tier Risk System (FR03 / FR04)
- **Format & Luhn Check:** Every input is stripped of non-digits, checked for exact 15-digit length, and validated mathematically using the **Luhn algorithm** to catch typos or fake IMEIs instantly.
- **4-Tier Risk Output:**
  - 🟢 **Low / Clean:** Valid IMEI with no active lost/stolen reports.
  - 🟡 **Under Review / Pending:** A report exists and is awaiting admin verification.
  - 🔴 **High Risk / Reported Stolen:** Verified lost or stolen report on record — buyers are warned not to purchase.
  - 🔵 **Recovered / Transferred:** Previously reported device marked as recovered or officially transferred.

### B. Privacy-First Architecture (FR12)
- Public IMEI lookups **never expose** the victim's name, phone number, address, or raw GD PDF link.
- Every public result displays a clear **Bangladesh Police / BTRC (NEIR) non-affiliation disclaimer** so users understand results are community-driven and advisory.

### C. AI-Assisted Online GD PDF Screening
When a user uploads an Online GD PDF:
1. Next.js forwards the file to the **Python FastAPI service (`ai-service/`)**.
2. The screener inspects:
   - **PDF Metadata:** Flags external editors (e.g., Photoshop, Canva, Illustrator, online PDF editors).
   - **Incremental Saves (`%%EOF`):** Detects multiple revision layers indicating post-generation tampering.
   - **Overlay, Font & Date Anomalies:** Checks for mismatched fonts, hidden overlay boxes, and suspicious creation/modification date gaps.
3. **Resilient Fallback:** If the FastAPI service is offline, SafeDevice BD automatically falls back to the built-in TypeScript rule-based screener (`lib/gd.ts`).
4. **Human-in-the-Loop:** Screening scores are strictly advisory—final approval or rejection is always performed by an Admin with an immutable audit log.

---

## 3. System Architecture

```mermaid
flowchart LR
  U[User / Buyer / Victim] --> N[Next.js 15 App Router]
  AD[Admin] --> N
  N --> S[(Supabase Auth & PostgreSQL RLS)]
  N -->|GD PDF Upload| F[Python FastAPI GD Screening Service]
  N -.->|Automatic Fallback| G[Rule-Based Screener: lib/gd.ts]
  F --> R[Admin Review Queue & Audit Logs]
  G --> R
  R --> S
```

---

## 4. Functional Requirements (FR) Coverage

| Requirement | Feature | Implementation Status |
|---|---|---|
| **FR01** | User Authentication, Registration & Supabase RLS Policies | ✅ Completed |
| **FR03 / FR04** | 15-Digit IMEI Luhn Validation & 4-Tier Risk Cards | ✅ Completed |
| **FR06** | Lost & Stolen Phone Reporting Form with Online GD PDF Upload | ✅ Completed |
| **FR12** | Owner PII Masking & Police/BTRC Non-Affiliation Disclaimer | ✅ Completed |
| **Map Module** | Interactive Nearby Police Station Map & Risk Location View | ✅ Completed |
| **AI Service** | Python FastAPI GD PDF Tamper Screening + Fallback (`lib/gd.ts`) | ✅ Completed |
| **Admin Panel** | Report Verification, Rejection, Ownership Transfer & Audit Logs | ✅ Completed |

---

## 5. Instructor 3-Minute Live Demo Guide

**Live Application:** [https://safedevice-bd.vercel.app/](https://safedevice-bd.vercel.app/)

1. **0:00 — IMEI Check (FR03/04):** Enter a 15-digit IMEI on the home/checker page to demonstrate Luhn validation and the 4-tier risk card.
2. **0:35 — Privacy & Disclaimer (FR12):** Verify that owner personal details and raw GD links are masked, and the Police/BTRC non-affiliation notice is displayed.
3. **1:00 — Lost/Stolen Report (FR06):** Log in and submit a sample lost phone report with a sample GD PDF.
4. **1:40 — AI GD Screening:** Show the PDF anomaly screening output (metadata, revisions, font/date checks) and explain the FastAPI + `lib/gd.ts` fallback flow.
5. **2:15 — Police Map & Admin Panel:** Open the interactive Nearby Police Station Map, then inspect the Admin Review & Ownership Transfer panel.

---

## 6. Tech Stack & Repository Structure

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 15 (App Router), TypeScript, Tailwind CSS |
| **Backend & Database** | Supabase (Auth, PostgreSQL, Row-Level Security), Next.js API Routes |
| **AI Microservice** | Python FastAPI (`ai-service/`) + TypeScript fallback (`lib/gd.ts`) |
| **Deployment & CI** | Vercel Production + GitHub Actions (Automated Notion Commit Log) |

```text
SafeDevice-BD-capstone-project/
├── app/                   # Next.js 15 App Router pages & Admin/Report API routes
├── components/            # Modular UI (IMEI Checker, Risk Cards, StationMap, Admin Review)
├── lib/                   # Core logic (Luhn validation, Supabase helpers, GD screening client)
├── ai-service/            # Python FastAPI Online GD PDF screening microservice & test runner
├── supabase/migrations/   # PostgreSQL schema & Row-Level Security (RLS) policies
├── scripts/               # Demo seed scripts & synthetic dataset generators
├── docs/                  # Bengali demo guide, project stages & test IMEI SQL docs
└── public/demo/           # Sample datasets for live walkthrough
```

---

## 7. Local Setup & Running

### 1. Clone & Install Frontend
```bash
git clone [https://github.com/mahin0202020/SafeDevice-BD-capstone-project.git](https://github.com/mahin0202020/SafeDevice-BD-capstone-project.git)
cd SafeDevice-BD-capstone-project
npm install
```

### 2. Configure Environment Variables
Create a `.env.local` file in the project root:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
AI_SERVICE_URL=[http://127.0.0.1:8000](http://127.0.0.1:8000)
```

### 3. Run the Next.js App
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Run the Python FastAPI GD Screening Service (Optional)
```bash
cd ai-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

---

## 8. Team Ownership & Commit Timeline (`main`: Dec 6 – Dec 14, 2026)

| Team Member | GitHub Handle | Commits | Core Ownership |
|---|---|---|---|
| **Abdullah Mahin** | [`@mahin0202020`](https://github.com/mahin0202020) | **12** | Next.js 15 architecture & Notion CI, Supabase schema/RLS & Auth (**FR01**), 15-digit Luhn IMEI validation & 4-tier risk cards (**FR03/04**), Owner PII masking & Police/BTRC disclaimer (**FR12**), Lost/Stolen reporting form (**FR06**), Interactive Police Station Map, Python FastAPI GD screening service & test runner, Demo datasets, Bengali docs & final build verification |
| **Jounayat Islam (Farhan)** | [`@Jounayat-islam`](https://github.com/Jounayat-islam) | **11** | Admin Review & Ownership Transfer workflows (`ReviewActiom.tsx`, `TransferAdmin.ts`), Backend Admin API routes (`app/api/admin/`), Core dashboard UI views (`page.tsx`), Rule-based GD screening helper (`lib/gd.ts`) |

| Date | Contributor | Deliverables Pushed |
|---|---|---|
| **Dec 6, 2026** | Mahin | Next.js App Router, Tailwind & Notion CI; Supabase RLS & Auth (FR01); Dashboard shell, 15-digit Luhn & 4-tier risk cards |
| **Dec 7, 2026** | Farhan | Backend Admin API routes (reports & transfers), `ReviewActiom.tsx`, `TransferAdmin.ts` & core dashboard `page.tsx` views |
| **Dec 8, 2026** | Farhan | Rule-based Online GD PDF screening helper & service client (`lib/gd.ts`) |
| **Dec 8, 2026** | Mahin | Owner PII masking & Police/BTRC disclaimer (FR12); Lost/Stolen reporting form (FR06); Nearby Police Station Map; FastAPI GD PDF screening microservice & anomaly checks |
| **Dec 9, 2026** | Mahin | AI GD screening test runner, dataset notes & demo seed scripts |
| **Dec 14, 2026** | Mahin | Bengali demo guide & test IMEI SQL docs; restored missing UI components, fixed build syntax errors & verified live Vercel deployment |

---

## ⚠️ Disclaimer

SafeDevice BD is an independent academic capstone prototype built for demonstration and public-safety awareness. It is **not affiliated with Bangladesh Police or BTRC (NEIR)**. All GD screening outputs are advisory and routed to human admin review.
