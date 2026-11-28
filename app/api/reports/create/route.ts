import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashImei, isValidImei, isValidSerial } from "@/lib/imei";
import { screenGd, type GdSummary } from "@/lib/gd";

export const dynamic = "force-dynamic";
const err = (error: string, status = 400) => NextResponse.json({ error }, { status });
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const CATEGORIES = new Set(["mobile", "laptop", "tablet", "other"]);
const REPORT_TYPES = new Set(["lost", "stolen"]);
const CONTACTS = new Set(["in_app", "police_only", "masked_email"]);

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return err("Please log in first.", 401);

  const form = await req.formData().catch(() => null);
  if (!form) return err("Invalid request.");
  const s = (k: string, max: number) => String(form.get(k) ?? "").trim().slice(0, max);

  const deviceCategory = CATEGORIES.has(s("device_category", 20)) ? s("device_category", 20) : "mobile";
  const reportType = REPORT_TYPES.has(s("report_type", 20)) ? s("report_type", 20) : "lost";
  const contactPref = CONTACTS.has(s("contact_preference", 20)) ? s("contact_preference", 20) : "in_app";

  const identifier = s("imei", 36).replace(/[\s-]/g, "");
  if (deviceCategory === "mobile") {
    if (!isValidImei(identifier)) return err("Enter a valid 15-digit IMEI. Dial *#06# on the phone to see it.");
  } else {
    if (!isValidImei(identifier) && !isValidSerial(identifier)) {
      return err("Enter a valid 15-digit IMEI or 6–32 character serial number.");
    }
  }

  const brand = s("brand", 60);
  const model = s("model", 60);
  const gdNumber = s("gd_number", 40);
  const incidentArea = s("incident_area", 80);
  const incidentDistrict = s("incident_district", 60);

  if (!brand || !model) return err("Brand and model are required.");
  if (!gdNumber) return err("GD number is required.");
  if (!incidentArea || !incidentDistrict) return err("Incident location (area and district) is required.");

  const incidentDate = s("incident_date", 10);
  if (!DATE.test(incidentDate) || new Date(incidentDate) > new Date()) {
    return err("Enter a valid incident date that is not in the future.");
  }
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
    const since = new Date(Date.now() - 86400_000).toISOString();
    const { count } = await admin
      .from("lost_reports")
      .select("id", { count: "exact", head: true })
      .eq("reporter_id", user.id)
      .gte("created_at", since);
    if ((count ?? 0) >= 5) {
      await admin.from("security_events").insert({
        user_id: user.id,
        event_type: "report_rate_limit",
        severity: "medium",
        details: { limit: 5, window: "24h" },
      });
      return err("You filed 5 reports in 24 hours. Try again tomorrow.", 429);
    }

    const hash = hashImei(identifier);
    const { data: existing } = await admin
      .from("devices")
      .select("id")
      .eq("owner_id", user.id)
      .eq("imei_hash", hash)
      .maybeSingle();

    let deviceId: string = existing?.id;
    if (!deviceId) {
      const { data: dev, error: de } = await admin
        .from("devices")
        .insert({
          owner_id: user.id,
          imei_hash: hash,
          imei_last4: identifier.slice(-4),
          device_category: deviceCategory,
          brand,
          model,
        })
        .select("id")
        .single();
      if (de) throw de;
      deviceId = dev.id;
    }

    const { data: active } = await admin
      .from("lost_reports")
      .select("id")
      .eq("device_id", deviceId)
      .in("status", ["pending", "under_review", "verified"])
      .limit(1);
    if (active && active.length) return err("This device already has an open report.", 409);

    let gd: GdSummary | null = null;
    if (bytes) {
      try {
        gd = await screenGd(bytes, isValidImei(identifier) ? identifier : "");
      } catch {
        gd = { result: "not_screened", screening_label: "Manual verification required", needs_admin_review: true };
      }
    }

    const { data: rep, error: re } = await admin
      .from("lost_reports")
      .insert({
        device_id: deviceId,
        reporter_id: user.id,
        report_type: reportType,
        incident_date: incidentDate,
        incident_area: incidentArea,
        incident_district: incidentDistrict,
        incident_details: s("incident_details", 1000) || null,
        gd_number: gdNumber,
        gd_date: gdDate,
        police_station_name: s("police_station_name", 80) || null,
        contact_preference: contactPref,
        gd_screening: gd,
        status: "pending",
      })
      .select("id")
      .single();
    if (re) throw re;

    await admin.from("notifications").insert({
      user_id: user.id,
      title: "Report received",
      body: `Your ${reportType} ${deviceCategory} report (ending ${identifier.slice(-4)}, ${incidentArea}, ${incidentDistrict}) is waiting for admin verification.`,
    });
    await admin.from("audit_logs").insert({
      actor_id: user.id,
      action: "report_created",
      entity: "lost_reports",
      entity_id: rep.id,
      details: { device_category: deviceCategory, report_type: reportType, area: incidentArea, district: incidentDistrict },
    });

    return NextResponse.json({ id: rep.id, status: "pending", gd_screening: gd });
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    console.error("report create failed:", m);
    return err(m === "IMEI_SECRET_MISSING" ? "Server is missing IMEI_HMAC_SECRET." : "Could not save the report.", 500);
  }
}
