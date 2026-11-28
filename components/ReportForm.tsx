"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BD_AREAS, DEVICE_CATEGORIES, type DeviceCategory } from "@/lib/locations";

export default function ReportForm() {
  const router = useRouter();
  const [category, setCategory] = useState<DeviceCategory>("mobile");
  const [selectedPreset, setSelectedPreset] = useState("Tongi, Gazipur");
  const [area, setArea] = useState("Tongi");
  const [district, setDistrict] = useState("Gazipur");
  const [thana, setThana] = useState("Tongi West / East Thana");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  function onPresetChange(label: string) {
    setSelectedPreset(label);
    const found = BD_AREAS.find((a) => a.label === label);
    if (found) {
      setArea(found.area);
      setDistrict(found.district);
      setThana(found.thana);
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setError(null);
    const f = (form.elements.namedItem("gd_file") as HTMLInputElement).files?.[0];
    if (f && f.size > 4 * 1024 * 1024) {
      setError("The GD file is larger than 4 MB.");
      return;
    }
    setBusy(true);
    try {
      const r = await fetch("/api/reports/create", { method: "POST", body: new FormData(form) });
      const raw = await r.text();
      let data: { error?: string } | null = null;
      try { data = JSON.parse(raw); } catch { /* not JSON */ }
      if (!data) throw new Error(`Server error (${r.status}). Please try again.`);
      if (!r.ok) throw new Error(data.error ?? "Could not save the report.");
      router.push("/dashboard/reports");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the report.");
      setBusy(false);
    }
  }

  const L = "block text-sm font-medium";
  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-xl border border-navy/15 bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={L}>
          Device category
          <select
            name="device_category"
            value={category}
            onChange={(e) => setCategory(e.target.value as DeviceCategory)}
            className="field mt-1"
          >
            {DEVICE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </label>
        <label className={L}>
          Incident type
          <select name="report_type" defaultValue="lost" className="field mt-1">
            <option value="lost">Lost Device (হারানো)</option>
            <option value="stolen">Stolen Device (চুরি/ছিনতাই)</option>
          </select>
        </label>
      </div>

      <label className={L}>
        {category === "mobile" ? "15-digit IMEI (dial *#06# on the phone)" : "IMEI or Device Serial Number"}
        <input
          name="imei"
          required
          inputMode={category === "mobile" ? "numeric" : "text"}
          maxLength={32}
          className="field mt-1 font-mono"
          placeholder={category === "mobile" ? "15 digits" : "IMEI or laptop/tablet serial number"}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={L}>Brand<input name="brand" required maxLength={60} className="field mt-1" placeholder="e.g. Samsung / Lenovo" /></label>
        <label className={L}>Model<input name="model" required maxLength={60} className="field mt-1" placeholder="e.g. Galaxy A15 / ThinkPad E14" /></label>
      </div>

      <label className={L}>
        Quick-fill Bangladesh incident area (or edit below)
        <select value={selectedPreset} onChange={(e) => onPresetChange(e.target.value)} className="field mt-1">
          {BD_AREAS.map((a) => (
            <option key={a.label} value={a.label}>{a.label}</option>
          ))}
        </select>
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className={L}>Incident area<input name="incident_area" required value={area} onChange={(e) => setArea(e.target.value)} maxLength={80} className="field mt-1" placeholder="e.g. Tongi" /></label>
        <label className={L}>District<input name="incident_district" required value={district} onChange={(e) => setDistrict(e.target.value)} maxLength={60} className="field mt-1" placeholder="e.g. Gazipur" /></label>
        <label className={L}>Police station (Thana)<input name="police_station_name" value={thana} onChange={(e) => setThana(e.target.value)} maxLength={80} className="field mt-1" placeholder="e.g. Turag Thana" /></label>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className={L}>Lost/stolen date<input name="incident_date" type="date" required max={today} className="field mt-1" /></label>
        <label className={L}>GD number<input name="gd_number" required maxLength={40} className="field mt-1" placeholder="e.g. 1699" /></label>
        <label className={L}>GD date<input name="gd_date" type="date" max={today} className="field mt-1" /></label>
      </div>

      <label className={L}>
        Contact preference (never exposed publicly)
        <select name="contact_preference" defaultValue="in_app" className="field mt-1">
          <option value="in_app">In-app notifications only (recommended)</option>
          <option value="police_only">Police station referral only</option>
          <option value="masked_email">Admin-mediated email contact</option>
        </select>
      </label>

      <label className={L}>
        Incident description (optional)
        <textarea name="incident_details" maxLength={1000} rows={3} className="field mt-1" placeholder="Brief summary of where and how the device was lost or stolen..." />
      </label>

      <label className={L}>
        Bangladesh Police Online GD PDF (optional, up to 4 MB)
        <input name="gd_file" type="file" accept="application/pdf,.pdf" className="field mt-1" />
        <span className="mt-1 block text-xs font-normal text-ink/60">
          Screened automatically for structure &amp; tampering signals (PII redacted), then sent to admin manual review. Raw NID/home address is never shown publicly.
        </span>
      </label>

      {error && <p role="alert" className="rounded-md bg-alert-tint px-3 py-2 text-sm text-alert">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary">
        {busy ? "Submitting & screening…" : "Submit Lost/Stolen Report"}
      </button>
      <p className="text-xs text-ink/60">
        Every report starts as Pending until reviewed by an admin. Buyers only see area-level warnings (e.g., &ldquo;Tongi, Gazipur&rdquo;) after admin verification.
      </p>
    </form>
  );
}
