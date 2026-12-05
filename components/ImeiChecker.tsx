"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { RISK_UI, isValidImei, type Risk } from "@/lib/imei";
import NearbyPolice from "@/components/NearbyPolice";

type Gd = { stationName: string | null; district: string | null; phone: string | null; phoneVerified: boolean; isSynthetic: boolean };
type Result = { risk: Risk; last4: string; gd: Gd | null };
type Item = { id: string; imei_last4: string; risk: Risk; created_at: string };

function getPosition(): Promise<{ lat: number; lon: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition((p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }), () => resolve(null), { timeout: 8000 });
  });
}

export default function ImeiChecker() {
  const [imei, setImei] = useState("");
  const [share, setShare] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [items, setItems] = useState<Item[]>([]);

  const loadHistory = useCallback(async () => {
    const res = await fetch("/api/imei/history");
    if (res.ok) setItems((await res.json()).items);
  }, []);
  useEffect(() => { loadHistory(); }, [loadHistory]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null); setResult(null);
    const clean = imei.replace(/[\s-]/g, "");
    if (!isValidImei(clean)) { setError("Enter a valid 15-digit IMEI. Dial *#06# on the phone to see it."); return; }
    setBusy(true);
    try {
      const pos = share ? await getPosition() : null;
      const res = await fetch("/api/imei/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ imei: clean, ...(pos ?? {}) }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "The check failed.");
      setResult(data); loadHistory();
    } catch (err) { setError(err instanceof Error ? err.message : "The check failed."); }
    finally { setBusy(false); }
  }

  const ui = result ? RISK_UI[result.risk] : null;
  return (
    <div className="mt-6">
      <form onSubmit={onSubmit} className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="flex-1 text-sm font-medium">IMEI number
            <input value={imei} onChange={(e) => setImei(e.target.value)} inputMode="numeric" maxLength={20} placeholder="15 digits" className="field mt-1" />
          </label>
          <button type="submit" disabled={busy} className="btn-primary sm:mt-6">{busy ? "Checking…" : "Check IMEI"}</button>
        </div>
        <label className="flex items-start gap-2 text-xs text-ink/75">
          <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="mt-0.5" />
          <span>Share my approximate location (about 1 km) with admins. Admins can see my name, mobile number and this check, for fraud prevention. It is never shown to the phone’s owner or to other users.</span>
        </label>
      </form>
      {error && <p role="alert" className="mt-4 rounded-md bg-alert-tint px-3 py-2 text-sm text-alert">{error}</p>}
      {result && ui && (
        <div className="mt-4 space-y-3">
          <div role="status" className={`rounded-lg border-l-4 p-4 anim-pop ${result.risk === "reported" ? "anim-ring" : ""} ${ui.cls}`}>
            <p className="text-xs font-semibold uppercase tracking-wide opacity-80">Valid IMEI · ending {result.last4}</p>
            <p className="mt-1 text-lg font-bold">{ui.label}</p>
            <p className="mt-1 text-sm text-ink/85">{ui.text}</p>
          </div>
          {result.gd && (
            <section className="anim-fade-up rounded-lg border border-navy/15 bg-white p-4">
              <h2 className="font-bold text-navy">GD-linked police station</h2>
              <p className="mt-1 text-lg font-semibold">{result.gd.stationName ?? "Not recorded"}{result.gd.district ? <span className="text-base font-normal text-ink/70">, {result.gd.district}, Bangladesh</span> : null}</p>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-ink/60">Police station contact number</dt><dd className="font-semibold">{result.gd.phone ?? "Not provided"}{result.gd.phone && !result.gd.phoneVerified ? <span className="ml-1 text-xs font-normal text-ink/60">(not independently verified)</span> : null}</dd></div>
                <div><dt className="text-ink/60">GD reference</dt><dd className="font-semibold text-verified">Verified report</dd></div>
              </dl>
              {result.gd.isSynthetic && <p className="mt-3 rounded-md bg-caution-tint px-3 py-2 text-xs text-caution">Illustrative sample data. Not a real report, GD, phone number or police record.</p>}
            </section>
          )}
          {result.risk !== "no_match" && <NearbyPolice heading="Nearest police stations to you" suggestedArea={result.gd?.stationName ? `${result.gd.stationName} police station, ${result.gd.district ?? ""}` : null} />}
        </div>
      )}
      <h2 className="mt-10 text-lg font-bold text-navy">Your recent checks</h2>
      {items.length === 0 ? <p className="mt-2 text-sm text-ink/60">No checks yet. Enter an IMEI above to start.</p> : (
        <ul className="mt-3 divide-y divide-navy/10 rounded-lg border border-navy/15 bg-white">
          {items.map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <span>IMEI ending {i.imei_last4} · {RISK_UI[i.risk].label}</span>
              <time className="shrink-0 text-ink/60" dateTime={i.created_at}>{new Date(i.created_at).toLocaleString("en-GB")}</time>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
