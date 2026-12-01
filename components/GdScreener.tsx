"use client";
import { useState, type FormEvent } from "react";

type Finding = { level: "ok" | "warn" | "bad"; code?: string; message: string };
type Analysis = {
  result: "format_recognized" | "possible_tampering" | "uncertain" | "unsupported";
  screening_label?: string;
  format_match_score: number;
  tamper_score: number;
  findings: Finding[];
  extracted: Record<string, string | number | boolean | null>;
  disclaimer?: string;
  model_version?: string;
};

const R = {
  format_recognized: {
    label: "No obvious issue detected",
    cls: "border-verified bg-verified-tint text-verified",
    note: "The Online GD structure and metadata are consistent with the Bangladesh Police print format. This does NOT prove official police authenticity—manual admin review is still required.",
  },
  possible_tampering: {
    label: "Possible text alteration",
    cls: "border-alert bg-alert-tint text-alert",
    note: "One or more editing or inconsistency signals were flagged. Route to manual admin verification. Automated signals alone are never proof of forgery.",
  },
  uncertain: {
    label: "Manual verification required",
    cls: "border-caution bg-caution-tint text-caution",
    note: "Missing fields, layout variance, or fallback screening mode triggered. An admin must inspect this GD manually.",
  },
  unsupported: {
    label: "Low-quality / unsupported document",
    cls: "border-navy bg-navy-tint text-navy",
    note: "Only digital Online GD PDFs printed from gd.police.gov.bd can be screened automatically. Scanned photos require manual admin review.",
  },
} as const;
const ICON = { ok: "✓", warn: "!", bad: "✕" } as const;
const TONE = { ok: "text-verified", warn: "text-caution", bad: "text-alert" } as const;

export default function GdScreener() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [res, setRes] = useState<Analysis | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setError(null);
    setRes(null);
    const file = (form.elements.namedItem("file") as HTMLInputElement).files?.[0];
    if (file && file.size > 4 * 1024 * 1024) {
      setError(`This file is ${(file.size / 1048576).toFixed(1)} MB. Limit is 4 MB.`);
      return;
    }
    setBusy(true);
    try {
      const r = await fetch("/api/gd/analyze", { method: "POST", body: new FormData(form) });
      const raw = await r.text();
      let data: (Analysis & { error?: string }) | null = null;
      try { data = JSON.parse(raw); } catch { /* not JSON */ }
      if (!data) throw new Error(`Server error (${r.status}). Please try again.`);
      if (!r.ok) throw new Error(data.error ?? "Screening failed.");
      setRes(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Screening failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6">
      <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-navy/15 bg-white p-5">
        <label className="block text-sm font-medium">
          Bangladesh Police Online GD (PDF from gd.police.gov.bd)
          <input name="file" type="file" accept="application/pdf,.pdf" required className="field mt-1" />
        </label>
        <label className="block text-sm font-medium">
          Reported IMEI (optional, to cross-check against GD text)
          <input name="expected_imei" inputMode="numeric" maxLength={20} className="field mt-1 font-mono" placeholder="15 digits" />
        </label>
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? "Extracting & screening…" : "Run AI GD Screening"}
        </button>
      </form>
      <p className="mt-3 text-xs text-ink/60">
        Privacy protection: Personal NID, phone, and email strings are automatically masked in extracted snippets, and raw PDFs are never exposed publicly.
      </p>
      {error && <p role="alert" className="mt-4 rounded-md bg-alert-tint px-3 py-2 text-sm text-alert">{error}</p>}
      {res && (
        <section aria-live="polite" className="mt-6 space-y-4">
          <div className={`rounded-lg border-l-4 p-4 ${R[res.result].cls}`}>
            <p className="font-bold">{res.screening_label || R[res.result].label}</p>
            <p className="mt-1 text-sm text-ink/85">{R[res.result].note}</p>
            <p className="mt-2 text-xs text-ink/70">
              Format match: {Math.round((res.format_match_score ?? 0) * 100)}% · Tamper signals: {Math.round((res.tamper_score ?? 0) * 100)}%
              {res.model_version ? ` · Engine: ${res.model_version}` : ""}
            </p>
          </div>

          <div className="rounded-lg border border-navy/15 bg-white p-4">
            <h2 className="text-sm font-bold text-navy">Extracted Online GD Fields (PII Masked)</h2>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-ink/60">GD Number (জিডি নং)</dt><dd className="font-semibold">{String(res.extracted?.gd_no ?? "Not detected")}</dd></div>
              <div><dt className="text-xs text-ink/60">Tracking Number (ট্র্যাকিং নং)</dt><dd className="font-semibold">{String(res.extracted?.tracking_no ?? "Not detected")}</dd></div>
              <div><dt className="text-xs text-ink/60">GD Date (তারিখ)</dt><dd className="font-semibold">{String(res.extracted?.gd_date ?? "Not detected")}</dd></div>
              <div><dt className="text-xs text-ink/60">Police Station (থানা)</dt><dd className="font-semibold">{String(res.extracted?.police_station ?? "Not detected")}</dd></div>
              <div><dt className="text-xs text-ink/60">Applicant (Masked)</dt><dd className="font-semibold">{String(res.extracted?.applicant_name_masked ?? "Hidden / not detected")}</dd></div>
              <div><dt className="text-xs text-ink/60">IMEI in GD</dt><dd className="font-mono font-semibold">{String(res.extracted?.imei_in_gd ?? "None found")}</dd></div>
              {res.extracted?.incident_snippet && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-ink/60">Incident Description Snippet (PII Redacted)</dt>
                  <dd className="mt-0.5 text-xs text-ink/85">{String(res.extracted.incident_snippet)}</dd>
                </div>
              )}
            </dl>
          </div>

          <div>
            <h2 className="text-sm font-bold text-navy">Explainable Screening Findings</h2>
            <ul className="mt-2 divide-y divide-navy/10 rounded-lg border border-navy/15 bg-white">
              {res.findings.map((f, idx) => (
                <li key={f.code ?? idx} className="flex gap-3 px-4 py-2.5 text-sm">
                  <span className={`w-4 font-bold ${TONE[f.level]}`} aria-label={f.level}>{ICON[f.level]}</span>
                  <span>{f.message}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
