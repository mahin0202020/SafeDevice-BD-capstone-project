"use client";
import { useState, type FormEvent } from "react";
import StationMap from "./StationMap";
import type { Station } from "./StationMapInner";

type Origin = { lat: number; lon: number };
const rad = (d: number) => (d * Math.PI) / 180;
function km(a: Origin, lat: number, lon: number) {
  const x = rad(lat - a.lat), y = rad(lon - a.lon);
  const h = Math.sin(x / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(lat)) * Math.sin(y / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

type El = { id: number; type: string; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };
async function findStations(o: Origin): Promise<Station[]> {
  for (const radius of [5000, 15000, 40000]) {
    const q = `[out:json][timeout:20];(node["amenity"="police"](around:${radius},${o.lat},${o.lon});way["amenity"="police"](around:${radius},${o.lat},${o.lon}););out center tags 40;`;
    const res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q) });
    if (!res.ok) throw new Error("overpass");
    const json = (await res.json()) as { elements: El[] };
    const list = json.elements.map((e) => {
      const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
      if (lat === undefined || lon === undefined) return null;
      const t = e.tags ?? {};
      return { id: `${e.type}${e.id}`, name: t.name || t["name:en"] || t["name:bn"] || "Police station (name not on OpenStreetMap)", lat, lon, km: km(o, lat, lon), phone: t.phone || t["contact:phone"] } as Station;
    }).filter((s): s is Station => s !== null).sort((a, b) => a.km - b.km).slice(0, 5);
    if (list.length) return list;
  }
  return [];
}

export default function NearbyPolice({ heading = "Nearest police stations", suggestedArea = null }: { heading?: string; suggestedArea?: string | null }) {
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [area, setArea] = useState("");

  async function run(o: Origin) {
    setState("loading"); setError(null);
    try { setStations(await findStations(o)); setOrigin(o); setState("done"); }
    catch { setError("Could not load police station data right now. Please try again, or call 999 in an emergency."); setState("idle"); }
  }
  function useMyLocation() {
    setError(null);
    if (!navigator.geolocation) { setError("Your browser cannot share its location. Type your area instead."); return; }
    setState("loading");
    navigator.geolocation.getCurrentPosition((p) => run({ lat: p.coords.latitude, lon: p.coords.longitude }), () => { setState("idle"); setError("Location permission was not given. Type your area below instead."); }, { timeout: 10000 });
  }
  async function byArea(e: FormEvent) {
    e.preventDefault();
    await searchArea(area);
  }
  async function searchArea(text: string) {
    if (!text.trim()) return;
    setState("loading"); setError(null);
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=bd&q=${encodeURIComponent(text.trim())}`);
      const j = (await r.json()) as { lat: string; lon: string }[];
      if (!j.length) { setState("idle"); setError("Could not find that place in Bangladesh. Try a thana or district name."); return; }
      await run({ lat: Number(j[0].lat), lon: Number(j[0].lon) });
    } catch { setState("idle"); setError("Could not search for that place. Please try again."); }
  }

  return (
    <section className="mt-6 rounded-lg border border-navy/15 bg-white p-4 anim-fade-up" aria-labelledby="np-h">
      <h2 id="np-h" className="text-lg font-bold text-navy">{heading}</h2>
      <p className="mt-1 text-sm text-ink/70">Your location is used only in your browser to find stations. SafeService BD does not receive or save it.</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <button onClick={useMyLocation} disabled={state === "loading"} className="btn-primary">{state === "loading" ? "Searching…" : "Use my current location"}</button>
        <form onSubmit={byArea} className="flex flex-1 gap-2">
          <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="or type an area, e.g. Uttara, Dhaka" className="field" aria-label="Area" />
          <button type="submit" disabled={state === "loading"} className="btn-ghost">Search</button>
        </form>
      </div>
      {suggestedArea && <button onClick={() => { setArea(suggestedArea); searchArea(suggestedArea); }} disabled={state === "loading"} className="btn-ghost mt-3">Show the GD station on the map</button>}
      {error && <p role="alert" className="mt-3 rounded-md bg-alert-tint px-3 py-2 text-sm text-alert">{error}</p>}
      {state === "done" && origin && (
        stations.length === 0 ? <p className="mt-4 text-sm text-ink/70">No police station was found within 40 km on OpenStreetMap. Call 999 or ask at a local thana.</p> : (
          <div className="mt-4 space-y-4">
            <StationMap origin={origin} stations={stations} />
            <ol className="divide-y divide-navy/10 rounded-lg border border-navy/15">
              {stations.map((s, i) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm anim-fade-up" style={{ animationDelay: `${i * 80}ms` }}>
                  <span><span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${i === 0 ? "bg-alert" : "bg-verified"}`} />{s.name}{s.phone ? <span className="text-ink/60"> · {s.phone}</span> : null}</span>
                  <span className="flex shrink-0 items-center gap-3"><strong>{s.km.toFixed(1)} km</strong><a className="text-navy underline" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/directions?from=${origin.lat},${origin.lon}&to=${s.lat},${s.lon}`}>Directions</a></span>
                </li>
              ))}
            </ol>
          </div>
        )
      )}
      <p className="mt-3 text-xs text-ink/55">Map data © OpenStreetMap contributors. It may be incomplete or out of date. In an emergency call 999.</p>
    </section>
  );
}
