"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type Station = { id: string; name: string; district: string };

export default function ReportForm({ stations }: { stations: Station[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setError(null);
    const f = (form.elements.namedItem("gd_file") as HTMLInputElement).files?.[0];
    if (f && f.size > 4 * 1024 * 1024) { setError("The GD file is larger than 4 MB."); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/reports/create", { method: "POST", body: new FormData(form) });
      const raw = await r.text();
      let data: { error?: string } | null = null;
      try { data = JSON.parse(raw); } catch { /* not JSON */ }
      if (!data) throw new Error(`Server error (${r.status}). Please try again.`);
      if (!r.ok) throw new Error(data.error ?? "Could not save the report.");
      router.push("/dashboard/reports"); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save the report."); setBusy(false); }
  }

  const L = "block text-sm font-medium";
  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <label className={L}>IMEI (dial *#06# on the phone to see it)<input name="imei" required inputMode="numeric" maxLength={20} className="field mt-1" placeholder="15 digits" /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={L}>Brand<input name="brand" required maxLength={60} className="field mt-1" placeholder="e.g. Samsung" /></label>
        <label className={L}>Model<input name="model" required maxLength={60} className="field mt-1" placeholder="e.g. Galaxy A15" /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={L}>Date it was lost or stolen<input name="incident_date" type="date" required max={today} className="field mt-1" /></label>
        <label className={L}>Police station (thana)
          <select name="police_station_id" required defaultValue="" className="field mt-1"><option value="" disabled>Choose…</option>
            {[...new Set(stations.map((s) => s.district))].map((d) => <optgroup key={d} label={d}>{stations.filter((s) => s.district === d).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>)}
          </select>
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={L}>GD number<input name="gd_number" required maxLength={40} className="field mt-1" /></label>
        <label className={L}>GD date<input name="gd_date" type="date" max={today} className="field mt-1" /></label>
      </div>
      <label className={L}>What happened (optional)<textarea name="incident_details" maxLength={1000} rows={3} className="field mt-1" /></label>
      <label className={L}>Online GD PDF (optional, up to 4 MB)
        <input name="gd_file" type="file" accept="application/pdf,.pdf" className="field mt-1" />
        <span className="mt-1 block text-xs font-normal text-ink/60">It is screened for signs of editing and then discarded. It is not stored.</span>
      </label>
      {error && <p role="alert" className="rounded-md bg-alert-tint px-3 py-2 text-sm text-alert">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary">{busy ? "Submitting…" : "Submit report"}</button>
      <p className="text-xs text-ink/60">An admin reviews every report. Buyers only see a warning once a report is verified. Your name and phone are never shown to buyers.</p>
    </form>
  );
}
