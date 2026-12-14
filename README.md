# 🛡️ SafeDevice BD

**A privacy-first used-phone IMEI risk checker, lost/stolen device registry, and Online GD PDF screening platform built for Bangladesh.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-safedevice--bd.vercel.app-000000?style=for-the-badge&logo=vercel)](https://safedevice-bd.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-15%20App%20Router-000000?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20RLS-3ECF8E?style=for-the-badge&logo=supabase)](https://supabase.com/)
[![FastAPI](https://img.shields.io/badge/Python-FastAPI-009688?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)

---

## 📌 Problem Statement & Solution

Bangladesh's secondhand smartphone market faces widespread resale of lost and stolen devices. Everyday buyers lack an accessible way to check whether a phone's 15-digit IMEI has been reported lost or stolen, or whether a seller's Online GD (General Diary) PDF has been digitally tampered with.

**SafeDevice BD** addresses this through:
- **15-Digit IMEI Luhn Validation & 4-Tier Risk Cards (FR03/04):** Instant format validation and structured risk scoring before buying a used phone.
- **Privacy-First Public Lookups (FR12):** Strict owner PII masking and raw GD protection on public queries, paired with an explicit Bangladesh Police / BTRC non-affiliation advisory notice.
- **Lost & Stolen Device Reporting (FR06):** Victims can submit lost/stolen reports with area/thana details and Online GD PDF uploads.
- **AI-Assisted Online GD PDF Screening:** A Python FastAPI microservice (`ai-service/`) inspects uploaded PDFs for tampering anomalies (metadata editor signatures, incremental `%%EOF` revisions, font/overlay/date mismatches), backed by a rule-based fallback in `lib/gd.ts`.
- **Interactive Nearby Police Station Map:** Helps victims locate nearby thanas and view risk-area context.
- **Admin Command Center & Ownership Transfers:** Role-based admin review queue for approving/rejecting reports and ownership transfers with immutable audit logs.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
  U[User Browser] --> N[Next.js 15 App Router]
  AD[Admin] --> N
  N --> S[(Supabase Auth & PostgreSQL RLS)]
  N -->|GD PDF Upload| F[Python FastAPI GD Screening Service]
  N -.->|Rule-based Fallback| G[lib/gd.ts Screener]
  F --> R[Admin Review Queue]
  G --> R
  R --> S
Layer,Technologies
Frontend,"Next.js 15 (App Router), TypeScript, Tailwind CSS"
Backend & Database,"Supabase (Auth, PostgreSQL, Row-Level Security), Next.js API Routes"
AI / PDF Screening,Python FastAPI (ai-service/) + TypeScript fallback (lib/gd.ts)
Deployment & CI,Vercel Production + GitHub Actions (Notion Commit Log CI)
Testing & Demo,"AI GD Screening Test Runner, Demo Seed Scripts, Synthetic Datasets"
