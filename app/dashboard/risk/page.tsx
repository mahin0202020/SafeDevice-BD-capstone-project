import { createAdminClient } from "@/lib/supabase/admin";
import RiskMap from "@/components/RiskMap";
import type { RiskPoint } from "@/components/RiskMapInner";

export const dynamic = "force-dynamic";
type St = { name: string; district: string; lat: number | null; lon: number | null };
type Row = { status: string; police_station_id: string | null; police_stations: St | St[] | null; devices: { brand: string } | { brand: string }[] | null };
const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? v[0] ?? null : v);

export default async function RiskPage() {
  // Aggregated counts only. No names, IMEIs or contact details leave the server.
  const admin = createAdminClient();
  const { data } = await admin.from("lost_reports").select("status, police_station_id, police_stations(name, district, lat, lon), devices(brand)").neq("status", "rejected").limit(5000);
  const rows = (data ?? []) as unknown as Row[];
  const byStation = new Map<string, { s: St; n: number }>(), byDistrict = new Map<string, number>(), byBrand = new Map<string, number>();
  for (const r of rows) {
    const s = one(r.police_stations); const b = one(r.devices)?.brand;
    if (s) { const k = `${s.district}|${s.name}`; byStation.set(k, { s, n: (byStation.get(k)?.n ?? 0) + 1 }); byDistrict.set(s.district, (byDistrict.get(s.district) ?? 0) + 1); }
    if (b) byBrand.set(b, (byBrand.get(b) ?? 0) + 1);
  }
  const ranked = [...byStation.values()].sort((a, b) => b.n - a.n);
  const top = Math.ceil(ranked.length * 0.2), mid = Math.ceil(ranked.length * 0.5);
  const points: RiskPoint[] = ranked.filter((x) => x.s.lat !== null && x.s.lon !== null).map((x, i) => ({ name: x.s.name, district: x.s.district, lat: Number(x.s.lat), lon: Number(x.s.lon), count: x.n, tier: i < top ? 2 : i < mid ? 1 : 0 }));
  const districts = [...byDistrict.entries()].sort((a, b) => b[1] - a[1]);
  const brands = [...byBrand.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const max = Math.max(1, ...districts.map((d) => d[1]));

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-navy">Risk map</h1>
      <p className="mt-1 text-sm text-ink/70">Where phones are being reported lost or stolen on SafeService BD ({rows.length} reports, rejected ones excluded). It shows reports registered here, not official crime statistics.</p>
      {rows.length === 0 ? <p className="mt-6 text-sm text-ink/60">No reports yet. Load the sample dataset with <code>npm run seed:demo</code> or file a report.</p> : (
        <>
          <div className="mt-6 anim-fade-up"><RiskMap points={points} /></div>
          <p className="mt-2 text-xs text-ink/60"><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-alert" />highest-risk areas <span className="ml-3 mr-1 inline-block h-2.5 w-2.5 rounded-full" style={{ background: "#D98E04" }} />medium <span className="ml-3 mr-1 inline-block h-2.5 w-2.5 rounded-full bg-verified" />lower. Bigger circle = more reports.</p>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <section><h2 className="text-lg font-bold text-navy">By district</h2>
              <ul className="mt-3 space-y-2">{districts.map(([d, n]) => <li key={d} className="text-sm"><div className="flex justify-between"><span>{d}</span><strong>{n}</strong></div><div className="mt-1 h-2 rounded bg-navy-tint"><div className="bar-x h-2 rounded bg-navy" style={{ width: `${(n / max) * 100}%` }} /></div></li>)}</ul></section>
            <section><h2 className="text-lg font-bold text-navy">Highest-risk police station areas</h2>
              <ol className="mt-3 divide-y divide-navy/10 rounded-lg border border-navy/15 bg-white">{ranked.slice(0, 8).map((x, i) => <li key={`${x.s.district}${x.s.name}`} className="flex justify-between px-4 py-2 text-sm"><span>{i + 1}. {x.s.name}, {x.s.district}</span><strong>{x.n}</strong></li>)}</ol>
              <h2 className="mt-6 text-lg font-bold text-navy">Most reported brands</h2>
              <ul className="mt-2 text-sm text-ink/80">{brands.map(([b, n]) => <li key={b}>{b}: {n}</li>)}</ul></section>
          </div>
        </>
      )}
    </div>
  );
}
