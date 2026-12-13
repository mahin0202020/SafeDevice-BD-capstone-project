import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
const NEXT = {
  review: ["under_review", ["pending"]],
  verify: ["verified", ["pending", "under_review"]],
  reject: ["rejected", ["pending", "under_review"]],
} as const;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Admins only." }, { status: 403 });
  const body = (await req.json().catch(() => ({}))) as { action?: string; note?: string };
  const rule = NEXT[body.action as keyof typeof NEXT];
  if (!rule) return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  const note = (body.note ?? "").trim().slice(0, 500);
  if (body.action === "reject" && !note) return NextResponse.json({ error: "Write a reason for rejecting." }, { status: 400 });

  const { admin, user } = ctx;
  const { data: rep } = await admin.from("lost_reports").select("id, status, reporter_id, device_id").eq("id", id).maybeSingle();
  if (!rep) return NextResponse.json({ error: "Report not found." }, { status: 404 });
  if (!(rule[1] as readonly string[]).includes(rep.status)) return NextResponse.json({ error: `Cannot do this on a ${rep.status} report.` }, { status: 409 });

  const { error } = await admin
    .from("lost_reports")
    .update({ status: rule[0], reviewed_by: user.id, reviewed_at: new Date().toISOString(), admin_notes: note || null })
    .eq("id", id);
  if (error) return NextResponse.json({ error: "Could not update the report." }, { status: 500 });

  const msg = {
    under_review: "An admin started reviewing your report.",
    verified: "Your report was verified. Buyers who check this IMEI will now see a lost/stolen warning.",
    rejected: `Your report was rejected. Reason: ${note}`,
  }[rule[0]];

  await admin.from("notifications").insert({ user_id: rep.reporter_id, title: `Report ${rule[0].replace("_", " ")}`, body: msg });
  await admin.from("audit_logs").insert({ actor_id: user.id, action: `report_${rule[0]}`, entity: "lost_reports", entity_id: id, details: { note } });
  return NextResponse.json({ ok: true, status: rule[0] });

}
