import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashImei, isValidImei, isValidSerial } from "@/lib/imei";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const admin = createAdminClient();
  const userEmail = (user.email ?? "").toLowerCase();

  const [{ data: transfers, error }, { data: myDevices }] = await Promise.all([
    admin
      .from("ownership_transfers")
      .select("id, device_id, seller_id, buyer_id, buyer_email, status, seller_consent, buyer_consent, admin_note, is_synthetic, created_at, devices(brand, model, imei_last4, device_category)")
      .or(`seller_id.eq.${user.id},buyer_id.eq.${user.id},buyer_email.ilike.${userEmail}`)
      .order("created_at", { ascending: false })
      .limit(40),
    admin
      .from("devices")
      .select("id, brand, model, imei_last4, device_category")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  if (error) return NextResponse.json({ error: "Could not load ownership transfers." }, { status: 500 });

  const partyIds = [...new Set((transfers ?? []).flatMap((t) => [t.seller_id, t.buyer_id].filter(Boolean) as string[]))];
  const { data: profs } = partyIds.length
    ? await admin.from("profiles").select("id, full_name").in("id", partyIds)
    : { data: [] };
  const nameMap = new Map((profs ?? []).map((p) => [p.id, p.full_name ?? "Registered User"]));

  const items = (transfers ?? []).map((t) => ({
    ...t,
    seller_name: nameMap.get(t.seller_id) ?? "Owner",
    buyer_name: t.buyer_id ? nameMap.get(t.buyer_id) ?? t.buyer_email ?? "Buyer" : t.buyer_email ?? "Pending Buyer",
    role: t.seller_id === user.id ? "seller" : "buyer",
  }));

  return NextResponse.json({ items, myDevices: myDevices ?? [] });
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as {
    device_id?: string;
    imei?: string;
    brand?: string;
    model?: string;
    device_category?: string;
    buyer_email?: string;
    seller_consent?: boolean;
  };

  const buyerEmail = (body.buyer_email ?? "").trim().toLowerCase();
  if (!buyerEmail || !buyerEmail.includes("@")) {
    return NextResponse.json({ error: "Enter the new owner's valid email address." }, { status: 400 });
  }
  if (buyerEmail === (user.email ?? "").toLowerCase()) {
    return NextResponse.json({ error: "You cannot transfer a device to yourself." }, { status: 400 });
  }
  if (!body.seller_consent) {
    return NextResponse.json({ error: "You must confirm seller consent before initiating a transfer." }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    let deviceId = (body.device_id ?? "").trim();

    if (deviceId) {
      const { data: dev } = await admin.from("devices").select("id, owner_id").eq("id", deviceId).maybeSingle();
      if (!dev || dev.owner_id !== user.id) {
        return NextResponse.json({ error: "Selected device not found under your account." }, { status: 404 });
      }
    } else {
      const identifier = (body.imei ?? "").replace(/[\s-]/g, "");
      const cat = ["mobile", "laptop", "tablet", "other"].includes(body.device_category ?? "")
        ? (body.device_category as string)
        : "mobile";
      const brand = (body.brand ?? "").trim().slice(0, 60);
      const model = (body.model ?? "").trim().slice(0, 60);
      if (!brand || !model) return NextResponse.json({ error: "Brand and model are required." }, { status: 400 });
      if (cat === "mobile" ? !isValidImei(identifier) : !isValidImei(identifier) && !isValidSerial(identifier)) {
        return NextResponse.json({ error: "Enter a valid 15-digit IMEI or serial number." }, { status: 400 });
      }

      const hash = hashImei(identifier);
      const { data: existing } = await admin
        .from("devices")
        .select("id")
        .eq("owner_id", user.id)
        .eq("imei_hash", hash)
        .maybeSingle();

      if (existing) {
        deviceId = existing.id;
      } else {
        const { data: created, error: de } = await admin
          .from("devices")
          .insert({
            owner_id: user.id,
            imei_hash: hash,
            imei_last4: identifier.slice(-4),
            device_category: cat,
            brand,
            model,
          })
          .select("id")
          .single();
        if (de) throw de;
        deviceId = created.id;
      }
    }

    // Block transfer if device has an active lost/stolen report
    const { data: blocked } = await admin
      .from("lost_reports")
      .select("id, status")
      .eq("device_id", deviceId)
      .in("status", ["pending", "under_review", "verified"])
      .limit(1);
    if (blocked && blocked.length) {
      return NextResponse.json(
        { error: "This device has an active lost/stolen report and cannot be transferred until resolved." },
        { status: 409 }
      );
    }

    // Look up buyer account if already registered
    const { data: usersList } = await admin.auth.admin.listUsers({ perPage: 1000 });
    const buyerUser = usersList?.users?.find((u) => (u.email ?? "").toLowerCase() === buyerEmail) ?? null;

    const { data: transfer, error: te } = await admin
      .from("ownership_transfers")
      .insert({
        device_id: deviceId,
        seller_id: user.id,
        buyer_id: buyerUser?.id ?? null,
        buyer_email: buyerEmail,
        status: "pending",
        seller_consent: true,
        buyer_consent: false,
      })
      .select("id")
      .single();
    if (te) throw te;

    if (buyerUser) {
      await admin.from("notifications").insert({
        user_id: buyerUser.id,
        title: "Ownership transfer request received",
        body: "A seller has initiated a device ownership transfer to your account. Review and accept or reject it under Ownership Transfer.",
      });
    }

    await admin.from("audit_logs").insert({
      actor_id: user.id,
      action: "transfer_initiated",
      entity: "ownership_transfers",
      entity_id: transfer.id,
      details: { buyer_email: buyerEmail },
    });

    return NextResponse.json({ id: transfer.id, status: "pending" });
  } catch (e) {
    console.error("transfer create failed:", e);
    return NextResponse.json({ error: "Could not create ownership transfer." }, { status: 500 });
  }
}
