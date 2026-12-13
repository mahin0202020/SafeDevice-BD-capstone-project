import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireAdmin();
  if (!ctx) return NextResponse.json({ error: "Admins only." }, { status: 403 });

  const body = (await req.json().catch(() => ({}))) as { action?: string; note?: string };
  if (body.action !== "approve" && body.action !== "reject") {
    return NextResponse.json({ error: "Action must be approve or reject." }, { status: 400 });
  }
  const note = (body.note ?? "").trim().slice(0, 400);

  const { admin, user } = ctx;
  const { data: tr } = await admin
    .from("ownership_transfers")
    .select("id, device_id, seller_id, buyer_id, status, seller_consent, buyer_consent")
    .eq("id", id)
    .maybeSingle();

  if (!tr) return NextResponse.json({ error: "Transfer not found." }, { status: 404 });
  if (tr.status !== "accepted") {
    return NextResponse.json({ error: "Both previous and new owner must consent before admin approval." }, { status: 409 });
  }

  const nextStatus = body.action === "approve" ? "completed" : "rejected";
  await admin
    .from("ownership_transfers")
    .update({ status: nextStatus, admin_reviewed_by: user.id, admin_note: note || null })
    .eq("id", id);

  if (nextStatus === "completed" && tr.buyer_id) {
    await admin.from("devices").update({ owner_id: tr.buyer_id }).eq("id", tr.device_id);
  }

  const msg =
    nextStatus === "completed"
      ? "SafeDevice BD admin approved the ownership transfer record. Note: this platform record is not legal proof of ownership."
      : `SafeDevice BD admin rejected the ownership transfer. ${note ? `Note: ${note}` : ""}`;

  await admin.from("notifications").insert([
    { user_id: tr.seller_id, title: `Transfer ${nextStatus}`, body: msg },
    ...(tr.buyer_id ? [{ user_id: tr.buyer_id, title: `Transfer ${nextStatus}`, body: msg }] : []),
  ]);

  await admin.from("audit_logs").insert({
    actor_id: user.id,
    action: `transfer_${nextStatus}`,
    entity: "ownership_transfers",
    entity_id: id,
    details: { note },
  });

  return NextResponse.json({ ok: true, status: nextStatus });
}
