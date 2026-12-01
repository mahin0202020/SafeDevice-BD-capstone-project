import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { ReportStatus } from "@/lib/risk-areas";

function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();
  const status = body.status as ReportStatus;
  const reviewedBy = String(body.reviewed_by ?? "admin@safedevice.bd").trim();
  const reviewNotes = body.review_notes ? String(body.review_notes).trim() : null;

  if (!["pending_review", "verified", "rejected", "recovered"].includes(status)) {
    return NextResponse.json({ error: "Invalid status value." }, { status: 400 });
  }

  const now = new Date().toISOString();
  const supabase = getServerSupabase();

  if (supabase) {
    const { data, error } = await supabase
      .from("lost_stolen_reports")
      .update({
        status,
        reviewed_by: reviewedBy,
        review_notes: reviewNotes,
        sync_state: "synced",
        updated_at: now,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    await supabase.from("audit_logs").insert({
      id: crypto.randomUUID(),
      entity_type: "report",
      entity_id: id,
      action: `STATUS_${status.toUpperCase()}`,
      actor: reviewedBy,
      details: { review_notes: reviewNotes },
      created_at: now,
    });

    return NextResponse.json({ report: data });
  }

  return NextResponse.json(
    {
      report: {
        id,
        status,
        reviewed_by: reviewedBy,
        review_notes: reviewNotes,
        sync_state: "synced",
        updated_at: now,
      },
    },
    { status: 200 }
  );
}
