import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashImei, isValidImei, type Risk } from "@/lib/imei";
import { inBangladesh } from "@/lib/geo";

export const dynamic = "force-dynamic";
const HOURLY_LIMIT = 20;
type St = { name: string; district: string; phone: string | null; verified: boolean };
type Rep = { status: string; police_station_name: string | null; gd_screening: { is_synthetic?: boolean } | null; police_stations: St | St[] | null };

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  let body: { imei?: unknown; lat?: unknown; lon?: unknown } = {};
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const imei = typeof body.imei === "string" ? body.imei.replace(/[\s-]/g, "") : "";
  if (!isValidImei(imei)) return NextResponse.json({ error: "Enter a valid 15-digit IMEI. Dial *#06# on the phone to see it." }, { status: 400 });
  // Location is optional and consent-based. Rounded to ~1 km. Visible to admins only.
  const lat = typeof body.lat === "number" ? Math.round(body.lat * 100) / 100 : null;
  const lon = typeof body.lon === "number" ? Math.round(body.lon * 100) / 100 : null;
  const shared = lat !== null && lon !== null && inBangladesh(lat, lon);

  try {
    const admin = createAdminClient();
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await admin.from("imei_search_logs").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since);
    if ((count ?? 0) >= HOURLY_LIMIT) {
      await admin.from("security_events").insert({ user_id: user.id, event_type: "imei_rate_limit", severity: "medium", details: { limit: HOURLY_LIMIT, window: "1h" } });
      return NextResponse.json({ error: `You reached ${HOURLY_LIMIT} checks in one hour. Try again later.` }, { status: 429 });
    }
    const hash = hashImei(imei);
    const { data, error } = await admin.from("lost_reports").select("status, police_station_name, gd_screening, police_stations(name, district, phone, verified), devices!inner(imei_hash)").eq("devices.imei_hash", hash);
    if (error) throw error;
    const reps = (data ?? []) as unknown as Rep[];
    const st = new Set(reps.map((r) => r.status));
    const risk: Risk = st.has("verified") ? "reported" : st.has("under_review") ? "manual_review" : st.has("pending") ? "potential_risk" : "no_match";
    await admin.from("imei_search_logs").insert({ user_id: user.id, imei_hash: hash, imei_last4: imei.slice(-4), risk, lat: shared ? lat : null, lon: shared ? lon : null, location_shared: shared });

    // Station details only for admin-verified reports. Never the owner's identity or the GD number.
    const v = reps.find((r) => r.status === "verified");
    const s = v ? (Array.isArray(v.police_stations) ? v.police_stations[0] : v.police_stations) : null;
    const gd = risk === "reported" && v ? { stationName: s?.name ?? v.police_station_name, district: s?.district ?? null, phone: s?.phone ?? null, phoneVerified: s?.verified ?? false, isSynthetic: v.gd_screening?.is_synthetic === true } : null;
    return NextResponse.json({ risk, last4: imei.slice(-4), gd });
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    console.error("imei check failed:", m);
    return NextResponse.json({ error: m === "IMEI_SECRET_MISSING" ? "Server is missing IMEI_HMAC_SECRET." : "The check failed. Try again." }, { status: 500 });
  }
}
