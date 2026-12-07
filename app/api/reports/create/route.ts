import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashImei, isValidImei } from "@/lib/imei";
import { screenGd, type GdSummary } from "@/lib/gd";

export const dynamic = "force-dynamic";
const err = (error: string, status = 400) => NextResponse.json({ error }, { status });
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return err("Please log in first.", 401);
  const form = await req.formData().catch(() => null);
  if (!form) return err("Invalid request.");
  const s = (k: string, max: number) => String(form.get(k) ?? "").trim().slice(0, max);

  const imei = s("imei", 20).replace(/[\s-]/g, "");
  if (!isValidImei(imei)) return err("Enter a valid 15-digit IMEI. Dial *#06# on the phone to see it.");
  const brand = s("brand", 60), model = s("model", 60), gdNumber = s("gd_number", 40);
  if (!brand || !model) return err("Brand and model are required.");
  if (!gdNumber) return err("GD number is required.");
  const stationId = s("police_station_id", 40);
  if (!stationId) return err("Choose the police station (thana) from the list.");
  const incidentDate = s("incident_date", 10);
  if (!DATE.test(incidentDate) || new Date(incidentDate) > new Date()) return err("Enter a valid incident date that is not in the future.");
  const gdDate = s("gd_date", 10) || null;
  if (gdDate && !DATE.test(gdDate)) return err("Enter a valid GD date.");

  const file = form.get("gd_file");
  let bytes: Uint8Array | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > 4 * 1024 * 1024) return err("The GD file is larger than 4 MB.");
    bytes = new Uint8Array(await file.arrayBuffer());
    if (String.fromCharCode(...bytes.slice(0, 4)) !== "%PDF") return err("The GD file must be a PDF.");
  }

  try {
    const admin = createAdminClient();
    const { data: station } = await admin.from("police_stations").select("id, name").eq("id", stationId).maybeSingle();
    if (!station) return err("Choose the police station (thana) from the list.");
    const since = new Date(Date.now() - 86400_000).toISOString();
    const { count } = await admin.from("lost_reports").select("id", { count: "exact", head: true }).eq("reporter_id", user.id).gte("created_at", since);
    if ((count ?? 0) >= 5) {
      await admin.from("security_events").insert({ user_id: user.id, event_type: "report_rate_limit", severity: "medium", details: { limit: 5, window: "24h" } });
      return err("You filed 5 reports in 24 hours. Try again tomorrow.", 429);
    }
    const hash = hashImei(imei);
    const { data: existing } = await admin.from("devices").select("id").eq("owner_id", user.id).eq("imei_hash", hash).maybeSingle();
    let deviceId: string = existing?.id;
    if (!deviceId) {
      const { data: dev, error: de } = await admin.from("devices").insert({ owner_id: user.id, imei_hash: hash, imei_last4: imei.slice(-4), brand, model }).select("id").single();
      if (de) throw de;
      deviceId = dev.id;
    }
    const { data: active } = await admin.from("lost_reports").select("id").eq("device_id", deviceId).in("status", ["pending", "under_review", "verified"]).limit(1);
    if (active && active.length) return err("This phone already has an open report.", 409);

    let gd: GdSummary | null = null;
    if (bytes) {
      try { gd = await screenGd(bytes, imei); } catch { gd = { result: "not_screened" }; } // the PDF is discarded either way
    }
    const { data: rep, error: re } = await admin.from("lost_reports").insert({
      device_id: deviceId, reporter_id: user.id, incident_date: incidentDate, incident_details: s("incident_details", 1000) || null,
      gd_number: gdNumber, gd_date: gdDate, police_station_id: station.id, police_station_name: station.name, gd_screening: gd, status: "pending",
    }).select("id").single();
    if (re) throw re;
    await admin.from("notifications").insert({ user_id: user.id, title: "Report received", body: `Your report for the phone ending ${imei.slice(-4)} is waiting for admin review.` });
    await admin.from("audit_logs").insert({ actor_id: user.id, action: "report_created", entity: "lost_reports", entity_id: rep.id });
    return NextResponse.json({ id: rep.id });
  } catch (e) {
    console.error("report create failed:", e instanceof Error ? e.message : e);
    return err("Could not save the report. Try again.", 500);
  }
}
