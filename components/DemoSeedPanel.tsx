"use client";
import { useState } from "react";

type SeedRecord = {
  imei: string;
  device: string;
  area: string;
  status: string;
  gdNumber: string;
  station: string;
  scenario: string;
};

type SeedResult = {
  message: string;
  isSynthetic: true;
  records: SeedRecord[];
  noMatchImei: string;
};

export default function DemoSeedPanel() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SeedResult | null>(null);

  async function seed() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/demo/seed", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not prepare demo data.");
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not prepare demo data.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-6 rounded-xl border border-caution/40 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-caution">DEMO MODE · SYNTHETIC DATA</p>
          <h2 className="mt-1 text-lg font-bold text-navy">Load Capstone Demo Scenarios</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink/70">
            Idempotently loads 4 key Bangladesh demo scenarios (Tongi verified lost phone, Uttara pending laptop, Mirpur recovered phone, Dhanmondi suspicious GD) plus sample IMEI search activity logs. Safe to click repeatedly without duplicates.
          </p>
        </div>
        <button onClick={seed} disabled={busy} className="btn-primary">
          {busy ? "Loading…" : "Load Demo Dataset"}
        </button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-md bg-alert-tint px-3 py-2 text-sm text-alert">{error}</p>}
      {result && (
        <div className="mt-4 space-y-3" role="status">
          <p className="text-sm font-semibold text-verified">{result.message}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {result.records.map((record) => (
              <div key={record.imei} className="rounded-lg border border-navy/15 bg-paper p-3.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-navy">{record.device}</strong>
                  <span className="rounded-full bg-navy/10 px-2 py-0.5 text-xs font-semibold uppercase">{record.status}</span>
                </div>
                <p className="mt-1 text-xs text-ink/70">{record.area} · {record.gdNumber}</p>
                <p className="mt-1.5 font-mono text-sm font-bold text-navy">{record.imei}</p>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(record.imei)}
                  className="mt-1.5 text-xs font-semibold text-navy underline"
                >
                  Copy IMEI
                </button>
              </div>
            ))}
          </div>
          <div className="rounded-lg border border-verified/30 bg-verified-tint p-3 text-sm">
            <strong>No-Report-Found Test IMEI:</strong>{" "}
            <span className="font-mono font-bold">{result.noMatchImei}</span>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(result.noMatchImei)}
              className="ml-3 text-xs font-semibold text-navy underline"
            >
              Copy IMEI
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
