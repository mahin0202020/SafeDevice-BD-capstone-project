import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  const admin = createAdminClient();
  const { data: rep } = await admin.from("lost_reports").select("id, status, reporter_id").eq("id", id).maybeSingle();
  if (!rep || rep.reporter_id !== user.id) return NextResponse.json({ error: "Report not found." }, { status: 404 });
  if (rep.status !== "verified") return NextResponse.json({ error: "Only a verified report can be marked recovered." }, { status: 409 });
  const { error } = await admin.from("lost_reports").update({ status: "recovered" }).eq("id", id);
  if (error) return NextResponse.json({ error: "Could not update the report." }, { status: 500 });
  await admin.from("recovery_cases").insert({ report_id: id, status: "recovered", progress_note: "Marked recovered by the owner." });
  await admin.from("audit_logs").insert({ actor_id: user.id, action: "report_recovered", entity: "lost_reports", entity_id: id });
  return NextResponse.json({ ok: true });
}
