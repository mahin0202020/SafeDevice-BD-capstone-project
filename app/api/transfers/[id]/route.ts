import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { action?: string };
  const action = body.action;
  if (!["accept", "reject", "cancel"].includes(action ?? "")) {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: tr } = await admin
    .from("ownership_transfers")
    .select("id, seller_id, buyer_id, buyer_email, status")
    .eq("id", id)
    .maybeSingle();

  if (!tr) return NextResponse.json({ error: "Transfer not found." }, { status: 404 });
  if (tr.status !== "pending") {
    return NextResponse.json({ error: `Cannot perform this action on a ${tr.status} transfer.` }, { status: 409 });
  }

  const isSeller = tr.seller_id === user.id;
  const isBuyer =
    tr.buyer_id === user.id || (tr.buyer_email ?? "").toLowerCase() === (user.email ?? "").toLowerCase();

  if (action === "cancel") {
    if (!isSeller) return NextResponse.json({ error: "Only the previous owner can cancel." }, { status: 403 });
    await admin.from("ownership_transfers").update({ status: "cancelled" }).eq("id", id);
    await admin.from("audit_logs").insert({ actor_id: user.id, action: "transfer_cancelled", entity: "ownership_transfers", entity_id: id });
    return NextResponse.json({ ok: true, status: "cancelled" });
  }

  if (!isBuyer) return NextResponse.json({ error: "Only the designated new owner can respond." }, { status: 403 });

  if (action === "accept") {
    await admin
      .from("ownership_transfers")
      .update({ buyer_id: user.id, buyer_consent: true, status: "accepted" })
      .eq("id", id);
    await admin.from("notifications").insert({
      user_id: tr.seller_id,
      title: "Buyer accepted ownership transfer",
      body: "The new owner accepted your transfer request. It is now awaiting SafeDevice BD admin review.",
    });
    await admin.from("audit_logs").insert({ actor_id: user.id, action: "transfer_buyer_accepted", entity: "ownership_transfers", entity_id: id });
    return NextResponse.json({ ok: true, status: "accepted" });
  }

  await admin
    .from("ownership_transfers")
    .update({ buyer_id: user.id, buyer_consent: false, status: "rejected" })
    .eq("id", id);
  await admin.from("notifications").insert({
    user_id: tr.seller_id,
    title: "Buyer rejected ownership transfer",
    body: "The recipient declined your ownership transfer request.",
  });
  await admin.from("audit_logs").insert({ actor_id: user.id, action: "transfer_buyer_rejected", entity: "ownership_transfers", entity_id: id });
  return NextResponse.json({ ok: true, status: "rejected" });
}
