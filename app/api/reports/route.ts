import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { LostStolenReport, ReportStatus, ReportType, RiskLevel } from "@/lib/risk-areas";

const GD_SERVICE_URL = process.env.GD_SCREENING_URL ?? "http://127.0.0.1:8000";

function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

// In-memory fallback when Supabase env vars are not configured locally
const memoryStore: {
  reports: LostStolenReport[];
  auditLogs: Array<{
    id: string;
    entity_type: "report" | "gd_screening" | "cloud_sync";
    entity_id: string;
    action: string;
    actor: string;
    details: Record<string, unknown>;
    created_at: string;
  }>;
} = {
  reports: [
    {
      id: "rep-1001",
      imei: "356938035643809",
      imei_valid: true,
      report_type: "stolen",
      status: "pending_review",
      area_name: "Ashulia",
      gd_number: "GD-4419/2026",
      gd_station: "Ashulia Police Station",
      gd_date: "2026-12-01",
      gd_summary: "Phone snatched near DEPZ main gate in the evening.",
      risk_score: 0.85,
      risk_level: "critical",
      reporter_contact_hint: "017***-4821",
      sync_state: "synced",
      reviewed_by: null,
      review_notes: null,
      created_at: "2026-12-01T18:20:00.000Z",
      updated_at: "2026-12-01T18:20:00.000Z",
    },
    {
      id: "rep-1002",
      imei: "490154203237518",
      imei_valid: true,
      report_type: "lost",
      status: "verified",
      area_name: "Farmgate",
      gd_number: "GD-8820/2026",
      gd_station: "Tejgaon Police Station",
      gd_date: "2026-12-01",
      gd_summary: "Misplaced inside crowded commuter bus near Farmgate.",
      risk_score: 0.45,
      risk_level: "medium",
      reporter_contact_hint: "018***-9012",
      sync_state: "synced",
      reviewed_by: "admin@safedevice.bd",
      review_notes: "GD reference verified.",
      created_at: "2026-12-01T14:05:00.000Z",
      updated_at: "2026-12-01T15:00:00.000Z",
    },
  ],
  auditLogs: [],
};

async function writeAuditLog(
  supabase: ReturnType<typeof getServerSupabase>,
  entry: {
    entity_type: "report" | "gd_screening" | "cloud_sync";
    entity_id: string;
    action: string;
    actor: string;
    details: Record<string, unknown>;
  }
) {
  const record = {
    id: crypto.randomUUID(),
    ...entry,
    created_at: new Date().toISOString(),
  };

  if (supabase) {
    await supabase.from("audit_logs").insert(record);
  } else {
    memoryStore.auditLogs.unshift(record);
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const statusFilter = searchParams.get("status") as ReportStatus | null;
  const areaFilter = searchParams.get("area")?.trim().toLowerCase() ?? "";
  const imeiFilter = searchParams.get("imei")?.replace(/\D/g, "") ?? "";

  const supabase = getServerSupabase();

  if (supabase) {
    let query = supabase
      .from("lost_stolen_reports")
      .select("*")
      .order("created_at", { ascending: false });

    if (statusFilter) query = query.eq("status", statusFilter);
    if (imeiFilter) query = query.ilike("imei", `%${imeiFilter}%`);

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const filtered = areaFilter
      ? (data ?? []).filter((r) => String(r.area_name).toLowerCase().includes(areaFilter))
      : data ?? [];

    const { data: logs } = await supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    return NextResponse.json({
      reports: filtered,
      auditLogs: logs ?? [],
      cloudSync: { status: "connected", backend: "supabase" },
    });
  }

  const filtered = memoryStore.reports.filter((r) => {
    if (statusFilter && r.status !== statusFilter) return false;
    if (areaFilter && !r.area_name.toLowerCase().includes(areaFilter)) return false;
    if (imeiFilter && !r.imei.includes(imeiFilter)) return false;
    return true;
  });

  return NextResponse.json({
    reports: filtered,
    auditLogs: memoryStore.auditLogs.slice(0, 50),
    cloudSync: { status: "memory_fallback", backend: "local" },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const imei = String(body.imei ?? "").replace(/\D/g, "");
    const reportType = body.report_type as ReportType;
    const areaName = String(body.area_name ?? "").trim();

    if (!imei || imei.length < 14 || imei.length > 17) {
      return NextResponse.json(
        { error: "Valid 14–17 digit IMEI is required." },
        { status: 400 }
      );
    }
    if (reportType !== "lost" && reportType !== "stolen") {
      return NextResponse.json(
        { error: "report_type must be 'lost' or 'stolen'." },
        { status: 400 }
      );
    }
    if (!areaName) {
      return NextResponse.json({ error: "area_name is required." }, { status: 400 });
    }

    // Call FastAPI GD screening service
    let riskScore: number = reportType === "stolen" ? 0.65 : 0.35;
    let riskLevel: RiskLevel = reportType === "stolen" ? "high" : "medium";
    let imeiValid = true;
    let screeningFlags: string[] = [];

    try {
      const screenRes = await fetch(`${GD_SERVICE_URL}/api/v1/gd/screen`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imei,
          report_type: reportType,
          area_name: areaName,
          gd_number: body.gd_number ?? null,
          gd_station: body.gd_station ?? null,
          gd_date: body.gd_date ?? null,
          gd_summary: body.gd_summary ?? "",
        }),
      });
      if (screenRes.ok) {
        const screened = await screenRes.json();
        riskScore = Number(screened.risk_score ?? riskScore);
        riskLevel = screened.risk_level ?? riskLevel;
        imeiValid = Boolean(screened.imei_luhn_valid ?? true);
        screeningFlags = Array.isArray(screened.flags) ? screened.flags : [];
      }
    } catch {
      screeningFlags = ["GD_SERVICE_UNREACHABLE_FALLBACK"];
    }

    const now = new Date().toISOString();
    const newReport: LostStolenReport = {
      id: crypto.randomUUID(),
      imei,
      imei_valid: imeiValid,
      report_type: reportType,
      status: "pending_review",
      area_name: areaName,
      gd_number: body.gd_number ? String(body.gd_number).trim() : null,
      gd_station: body.gd_station ? String(body.gd_station).trim() : null,
      gd_date: body.gd_date ? String(body.gd_date) : null,
      gd_summary: body.gd_summary ? String(body.gd_summary).trim() : null,
      risk_score: riskScore,
      risk_level: riskLevel,
      reporter_contact_hint: body.reporter_contact_hint
        ? String(body.reporter_contact_hint).trim()
        : null,
      sync_state: "synced",
      reviewed_by: null,
      review_notes: null,
      created_at: now,
      updated_at: now,
    };

    const supabase = getServerSupabase();
    if (supabase) {
      const { error } = await supabase.from("lost_stolen_reports").insert(newReport);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    } else {
      memoryStore.reports.unshift(newReport);
    }

    await writeAuditLog(supabase, {
      entity_type: "report",
      entity_id: newReport.id,
      action: body.synced_from_offline_queue ? "CLOUD_SYNC_INGEST" : "REPORT_CREATED",
      actor: "reporter_portal",
      details: {
        imei: newReport.imei,
        report_type: newReport.report_type,
        area_name: newReport.area_name,
        risk_score: newReport.risk_score,
        screening_flags: screeningFlags,
      },
    });

    return NextResponse.json(
      {
        report: newReport,
        screening: { risk_score: riskScore, risk_level: riskLevel, flags: screeningFlags },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid request payload" },
      { status: 400 }
    );
  }
}
