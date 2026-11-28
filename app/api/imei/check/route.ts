import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashImei, isValidImei, isValidSerial, type DetailedStatus, type Risk } from "@/lib/imei";

export const dynamic = "force-dynamic";
const HOURLY_LIMIT = 20;
const ALLOWED_TYPES = new Set(["mobile", "laptop", "tablet", "other"]);

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  let body: {
    imei?: unknown;
    deviceType?: unknown;
    locationLabel?: unknown;
    locationSource?: unknown;
    sessionId?: unknown;
  } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const deviceType =
    typeof body.deviceType === "string" && ALLOWED_TYPES.has(body.deviceType) ? body.deviceType : "mobile";

  const rawId = typeof body.imei === "string" ? body.imei.replace(/[\s-]/g, "") : "";
  if (deviceType === "mobile") {
    if (!isValidImei(rawId)) {
      return NextResponse.json(
        { error: "Enter a valid 15-digit IMEI. Dial *#06# on the phone to see it." },
        { status: 400 }
      );
    }
  } else {
    if (!isValidImei(rawId) && !isValidSerial(rawId)) {
      return NextResponse.json(
        { error: "Enter a valid 15-digit IMEI or 6–32 character device serial number." },
        { status: 400 }
      );
    }
  }

  const locationSource =
    body.locationSource === "gps" || body.locationSource === "approximate" ? body.locationSource : "none";
  const locationLabel =
    locationSource === "none" || typeof body.locationLabel !== "string"
      ? null
      : body.locationLabel.trim().slice(0, 120) || null;
  const sessionId =
    typeof body.sessionId === "string" && body.sessionId.trim()
      ? body.sessionId.trim().slice(0, 64)
      : crypto.randomUUID();

  try {
    const admin = createAdminClient();
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await admin
      .from("imei_search_logs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", since);

    if ((count ?? 0) >= HOURLY_LIMIT) {
      await admin.from("security_events").insert({
        user_id: user.id,
        event_type: "imei_rate_limit",
        severity: "medium",
        details: { limit: HOURLY_LIMIT, window: "1h" },
      });
      return NextResponse.json(
        { error: `You reached ${HOURLY_LIMIT} checks in one hour. Try again later.` },
        { status: 429 }
      );
    }

    const hash = hashImei(rawId);
    const { data, error } = await admin
      .from("lost_reports")
      .select(
        "status, report_type, incident_date, incident_area, incident_district, gd_number, gd_date, police_station_name, gd_screening, is_synthetic, police_stations(name,district,address,phone,verified,source), devices!inner(imei_hash,device_category,brand,model)"
      )
      .eq("devices.imei_hash", hash);
    if (error) throw error;

    type Row = {
      status: string;
      report_type: "lost" | "stolen" | null;
      incident_date: string | null;
      incident_area: string | null;
      incident_district: string | null;
      gd_number: string | null;
      gd_date: string | null;
      police_station_name: string | null;
      gd_screening: { result?: string; is_synthetic?: boolean } | null;
      is_synthetic: boolean | null;
      police_stations:
        | { name: string; district: string; address: string | null; phone: string | null; verified: boolean; source: string | null }[]
        | null;
      devices:
        | { imei_hash: string; device_category?: string; brand?: string; model?: string }
        | { imei_hash: string; device_category?: string; brand?: string; model?: string }[];
    };

    const reports = (data ?? []) as unknown as Row[];
    const matched =
      reports.find((r) => r.status === "verified") ??
      reports.find((r) => r.status === "under_review") ??
      reports.find((r) => r.status === "pending") ??
      reports.find((r) => r.status === "recovered");

    const statuses = new Set(reports.map((r) => r.status));
    const risk: Risk = statuses.has("verified")
      ? "reported"
      : statuses.has("under_review")
      ? "manual_review"
      : statuses.has("pending")
      ? "potential_risk"
      : "no_match";

    let detailedStatus: DetailedStatus = "no_report_found";
    if (matched) {
      if (matched.status === "verified") {
        detailedStatus = matched.report_type === "stolen" ? "stolen_device_reported" : "lost_device_reported";
      } else if (matched.gd_screening?.result === "possible_tampering") {
        detailedStatus = "suspicious_report";
      } else if (matched.status === "under_review" || matched.status === "pending") {
        detailedStatus = "under_verification";
      } else if (matched.status === "recovered") {
        detailedStatus = "recovered_device";
      }
    }

    const last4 = rawId.slice(-4);
    await admin.from("imei_search_logs").insert({
      user_id: user.id,
      imei_hash: hash,
      imei_last4: last4,
      risk,
      device_type: deviceType,
      location_label: locationLabel,
      location_source: locationSource,
      session_id: sessionId,
    });

    const station = matched?.police_stations?.[0] ?? null;
    const devObj = Array.isArray(matched?.devices) ? matched?.devices[0] : matched?.devices;
    const reportedArea = [matched?.incident_area, matched?.incident_district ?? station?.district]
      .filter(Boolean)
      .join(", ");

    // Location-aware alert triggers ONLY when IMEI/serial matches a verified report (never on location alone)
    const sameAreaAsSearcher = Boolean(
      matched?.status === "verified" &&
        locationLabel &&
        reportedArea &&
        (reportedArea.toLowerCase().includes(locationLabel.toLowerCase()) ||
          locationLabel.toLowerCase().includes((matched.incident_area ?? "").toLowerCase()))
    );

    const locationAlert =
      matched && matched.status === "verified"
        ? {
            triggered: true,
            sameAreaAsSearcher,
            headline: reportedArea
              ? `Warning! This device has a verified ${matched.report_type === "stolen" ? "stolen" : "lost"}-device report associated with ${reportedArea}.`
              : `Warning! This device has a verified ${matched.report_type === "stolen" ? "stolen" : "lost"}-device report on SafeDevice BD.`,
            deviceType: devObj?.device_category ?? deviceType,
            brandModel: devObj?.brand && devObj?.model ? `${devObj.brand} ${devObj.model}` : null,
            reportedArea: reportedArea || matched.police_station_name || "Bangladesh (area not specified)",
            reportDate: matched.incident_date ?? matched.gd_date,
            verificationStatus: "Verified by SafeDevice BD Admin",
            recommendedAction:
              "Do not purchase this device. Never confront the seller alone. Ask for official purchase proof and report the encounter to the nearest police station.",
          }
        : null;

    return NextResponse.json({
      risk,
      detailedStatus,
      last4,
      deviceType,
      sessionId,
      locationLabel,
      locationSource,
      locationAlert,
      disclaimer:
        detailedStatus === "no_report_found"
          ? "No report exists in SafeDevice BD's database. This does NOT mean the device is officially clean or verified by Bangladesh Police / BTRC / NEIR."
          : "SafeDevice BD never exposes the victim's personal identity, phone number, home address, or full GD PDF.",
      gd: matched
        ? {
            gdNumber: matched.gd_number,
            gdDate: matched.gd_date,
            stationName: station?.name ?? matched.police_station_name,
            district: matched.incident_district ?? station?.district ?? null,
            reportedArea: reportedArea || null,
            address: station?.verified ? station.address : null,
            phone: station?.verified ? station.phone : null,
            stationVerified: station?.verified ?? false,
            source: station?.source ?? null,
            isSynthetic: Boolean(matched.is_synthetic || matched.gd_screening?.is_synthetic),
          }
        : null,
    });
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    console.error("imei check failed:", m);
    const msg =
      m === "IMEI_SECRET_MISSING"
        ? "Server is missing IMEI_HMAC_SECRET."
        : m === "ENV_MISSING"
        ? "Server is missing Supabase keys."
        : "The check failed. Try again.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
