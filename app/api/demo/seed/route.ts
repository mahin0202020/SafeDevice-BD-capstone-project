import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashImei, isValidImei } from "@/lib/imei";

export const dynamic = "force-dynamic";

// Deterministic, clearly marked DEMO / SYNTHETIC fixtures covering all capstone demo scenarios
const FIXTURES = [
  {
    imei: "356789123456780",
    deviceCategory: "mobile",
    brand: "Samsung",
    model: "Galaxy A15 (DEMO)",
    reportType: "lost" as const,
    incidentDate: "2026-11-10",
    incidentArea: "Tongi",
    incidentDistrict: "Gazipur",
    gdNumber: "DEMO-TONGI-125",
    gdDate: "2026-11-11",
    stationName: "Tongi West Thana (DEMO RECORD)",
    status: "verified" as const,
    details: "DEMO / SYNTHETIC: Verified lost mobile phone in Tongi, Gazipur for location-based alert demonstration.",
    screening: {
      result: "format_recognized",
      screening_label: "No obvious issue detected",
      format_match_score: 0.95,
      tamper_score: 0.0,
      is_synthetic: true,
      note: "DEMO / SYNTHETIC fixture.",
    },
  },
  {
    imei: "351756051523142",
    deviceCategory: "laptop",
    brand: "Lenovo",
    model: "ThinkPad E14 (DEMO)",
    reportType: "stolen" as const,
    incidentDate: "2026-11-12",
    incidentArea: "Uttara",
    incidentDistrict: "Dhaka",
    gdNumber: "DEMO-UTTARA-248",
    gdDate: "2026-11-13",
    stationName: "Uttara West Thana (DEMO RECORD)",
    status: "pending" as const,
    details: "DEMO / SYNTHETIC: Pending stolen laptop report in Uttara, Dhaka awaiting admin verification.",
    screening: {
      result: "uncertain",
      screening_label: "Missing information",
      format_match_score: 0.62,
      tamper_score: 0.2,
      is_synthetic: true,
      note: "DEMO / SYNTHETIC fixture.",
    },
  },
  {
    imei: "354023118842917",
    deviceCategory: "mobile",
    brand: "Xiaomi",
    model: "Redmi Note 13 (DEMO)",
    reportType: "lost" as const,
    incidentDate: "2026-10-22",
    incidentArea: "Mirpur",
    incidentDistrict: "Dhaka",
    gdNumber: "DEMO-MIRPUR-309",
    gdDate: "2026-10-23",
    stationName: "Mirpur Model Thana (DEMO RECORD)",
    status: "recovered" as const,
    details: "DEMO / SYNTHETIC: Previously lost phone in Mirpur, Dhaka marked recovered by owner.",
    screening: {
      result: "format_recognized",
      screening_label: "No obvious issue detected",
      format_match_score: 0.92,
      tamper_score: 0.0,
      is_synthetic: true,
      note: "DEMO / SYNTHETIC fixture.",
    },
  },
  {
    imei: "864521057731200",
    deviceCategory: "mobile",
    brand: "Apple",
    model: "iPhone 13 (DEMO)",
    reportType: "stolen" as const,
    incidentDate: "2026-11-14",
    incidentArea: "Dhanmondi",
    incidentDistrict: "Dhaka",
    gdNumber: "DEMO-DHANMONDI-411",
    gdDate: "2026-11-15",
    stationName: "Dhanmondi Thana (DEMO RECORD)",
    status: "under_review" as const,
    details: "DEMO / SYNTHETIC: Suspicious GD document flagged by automated screening for manual admin review.",
    screening: {
      result: "possible_tampering",
      screening_label: "Possible text alteration",
      format_match_score: 0.75,
      tamper_score: 0.75,
      findings: [
        { level: "bad", message: "PDF metadata indicates re-saving with an external editor (DEMO signal)." },
        { level: "bad", message: "Incremental %%EOF update detected (DEMO signal)." },
      ],
      is_synthetic: true,
      note: "DEMO / SYNTHETIC fixture.",
    },
  },
];

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  try {
    const admin = createAdminClient();
    const seeded: {
      imei: string;
      device: string;
      area: string;
      status: string;
      gdNumber: string;
      station: string;
      scenario: string;
    }[] = [];

    for (const f of FIXTURES) {
      if (!isValidImei(f.imei)) throw new Error(`Invalid demo IMEI: ${f.imei}`);
      const imeiHash = hashImei(f.imei);

      let { data: station } = await admin
        .from("police_stations")
        .select("id")
        .eq("name", f.stationName)
        .eq("district", f.incidentDistrict)
        .maybeSingle();

      if (!station) {
        const { data, error } = await admin
          .from("police_stations")
          .insert({
            name: f.stationName,
            district: f.incidentDistrict,
            address: "DEMO / SYNTHETIC — not an official police address.",
            phone: null,
            verified: false,
            source: "Synthetic SafeDevice BD demo fixture",
          })
          .select("id")
          .single();
        if (error) throw error;
        station = data;
      }

      let { data: device } = await admin
        .from("devices")
        .select("id")
        .eq("owner_id", user.id)
        .eq("imei_hash", imeiHash)
        .maybeSingle();

      if (!device) {
        const { data, error } = await admin
          .from("devices")
          .insert({
            owner_id: user.id,
            imei_hash: imeiHash,
            imei_last4: f.imei.slice(-4),
            device_category: f.deviceCategory,
            brand: f.brand,
            model: f.model,
            is_synthetic: true,
          })
          .select("id")
          .single();
        if (error) throw error;
        device = data;
      }

      const { data: existing } = await admin
        .from("lost_reports")
        .select("id")
        .eq("device_id", device.id)
        .eq("reporter_id", user.id)
        .eq("gd_number", f.gdNumber)
        .maybeSingle();

      if (!existing) {
        const { error } = await admin.from("lost_reports").insert({
          device_id: device.id,
          reporter_id: user.id,
          report_type: f.reportType,
          incident_date: f.incidentDate,
          incident_area: f.incidentArea,
          incident_district: f.incidentDistrict,
          incident_details: f.details,
          gd_number: f.gdNumber,
          gd_date: f.gdDate,
          police_station_id: station.id,
          police_station_name: f.stationName,
          gd_screening: f.screening,
          status: f.status,
          is_synthetic: true,
        });
        if (error) throw error;
      }

      seeded.push({
        imei: f.imei,
        device: `${f.brand} ${f.model}`,
        area: `${f.incidentArea}, ${f.incidentDistrict}`,
        status: f.status,
        gdNumber: f.gdNumber,
        station: f.stationName,
        scenario: f.details,
      });
    }

    // Idempotent synthetic IMEI search logs for Admin Activity Monitoring demo
    const { count: existingDemoLogs } = await admin
      .from("imei_search_logs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_synthetic", true);

    if ((existingDemoLogs ?? 0) === 0) {
      const sampleLogs = [
        { imei: "356789123456780", risk: "reported", device_type: "mobile", location_label: "Tongi, Gazipur", location_source: "approximate" },
        { imei: "351756051523142", risk: "potential_risk", device_type: "laptop", location_label: "Uttara, Dhaka", location_source: "approximate" },
        { imei: "490154203237518", risk: "no_match", device_type: "mobile", location_label: "Mirpur, Dhaka", location_source: "approximate" },
        { imei: "864521057731200", risk: "manual_review", device_type: "mobile", location_label: "Dhanmondi, Dhaka", location_source: "gps" },
      ];
      await admin.from("imei_search_logs").insert(
        sampleLogs.map((l) => ({
          user_id: user.id,
          imei_hash: hashImei(l.imei),
          imei_last4: l.imei.slice(-4),
          risk: l.risk,
          device_type: l.device_type,
          location_label: l.location_label,
          location_source: l.location_source,
          session_id: "demo-seed-session",
          is_synthetic: true,
        }))
      );
    }

    return NextResponse.json({
      message: "All DEMO / SYNTHETIC scenarios loaded idempotently (no duplicates created).",
      isSynthetic: true,
      records: seeded,
      noMatchImei: "490154203237518",
    });
  } catch (error) {
    console.error("demo seed failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Could not seed demo data. Confirm migrations 0001–0003 have been run." }, { status: 500 });
  }
}
