export type GdSummary = {
  result: "format_recognized" | "possible_tampering" | "uncertain" | "unsupported" | "not_screened" | "demo_fixture";
  screening_label?: string;
  format_match_score?: number;
  tamper_score?: number;
  findings?: { level: string; code?: string; message: string }[];
  extracted?: Record<string, string | number | boolean | null>;
  needs_admin_review?: boolean;
  disclaimer?: string;
  model_version?: string;
  is_synthetic?: boolean;
  note?: string;
};

export const GD_LABEL: Record<string, { label: string; cls: string }> = {
  format_recognized: { label: "No obvious issue detected", cls: "bg-verified-tint text-verified" },
  possible_tampering: { label: "Possible text alteration", cls: "bg-alert-tint text-alert" },
  uncertain: { label: "Manual verification required", cls: "bg-caution-tint text-caution" },
  unsupported: { label: "Low-quality / unsupported document", cls: "bg-navy-tint text-navy" },
  not_screened: { label: "Pending manual review", cls: "bg-navy-tint text-navy" },
  demo_fixture: { label: "DEMO / SYNTHETIC fixture", cls: "bg-caution-tint text-caution" },
};

/**
 * Lightweight built-in metadata & byte-level fallback screening when the Python
 * FastAPI AI service (AI_SERVICE_URL) is not running locally.
 * Never claims a GD is officially genuine or fake.
 */
export function fallbackScreenPdf(bytes: Uint8Array): GdSummary {
  const raw = new TextDecoder("latin1").decode(bytes);
  const findings: { level: string; code: string; message: string }[] = [];
  let tamperScore = 0;

  if (!raw.startsWith("%PDF")) {
    return {
      result: "unsupported",
      screening_label: "Low-quality document",
      format_match_score: 0,
      tamper_score: 0,
      needs_admin_review: true,
      model_version: "builtin-fallback-0.1",
      findings: [{ level: "bad", code: "not_pdf", message: "File does not have a valid PDF header." }],
      extracted: {},
      disclaimer: "Automated screening cannot verify official police authenticity. Admin manual review required.",
    };
  }

  const eofCount = (raw.match(/%%EOF/g) ?? []).length;
  if (eofCount > 1) {
    tamperScore += 0.4;
    findings.push({ level: "bad", code: "incremental", message: `PDF has ${eofCount} %%EOF markers (saved/edited after initial creation).` });
  } else {
    findings.push({ level: "ok", code: "single_eof", message: "Single PDF revision marker detected." });
  }

  const hasPortalUrl = raw.includes("gd.police.gov.bd");
  if (hasPortalUrl) {
    findings.push({ level: "ok", code: "portal_url", message: "Reference to gd.police.gov.bd found in PDF stream." });
  } else {
    findings.push({ level: "warn", code: "portal_url_missing", message: "Could not confirm gd.police.gov.bd text in raw PDF bytes (may be compressed; run Python AI service for full OCR/text extraction)." });
  }

  const editors = ["ilovepdf", "smallpdf", "sejda", "photoshop", "canva", "acrobat", "foxit", "libreoffice", "pdfescape"];
  const lower = raw.toLowerCase();
  const matchedEditor = editors.find((e) => lower.includes(e));
  if (matchedEditor) {
    tamperScore += 0.5;
    findings.push({ level: "bad", code: "editor", message: `PDF metadata mentions an external editing tool (${matchedEditor}).` });
  }

  findings.push({
    level: "warn",
    code: "fallback_mode",
    message: "Screened using built-in lightweight fallback. Start ai-service (FastAPI + PyMuPDF + OpenCV) for full Bangla text extraction, QR decoding, and font/box forensics.",
  });

  const clamped = Math.min(1, Number(tamperScore.toFixed(2)));
  const result = clamped >= 0.5 ? "possible_tampering" : "uncertain";
  return {
    result,
    screening_label: clamped >= 0.5 ? "Possible text alteration" : "Manual verification required",
    format_match_score: hasPortalUrl ? 0.5 : 0.2,
    tamper_score: clamped,
    needs_admin_review: true,
    model_version: "builtin-fallback-0.1",
    findings,
    extracted: { gd_no: null, gd_date: null, tracking_no: null, imei_in_gd: null },
    disclaimer: "Automated screening checks structural consistency only and never proves a GD is officially genuine or fake.",
  };
}

/** Sends the PDF to the Python FastAPI service, or falls back to lightweight screening if offline. */
export async function screenGd(bytes: Uint8Array, imei: string): Promise<GdSummary> {
  const base = process.env.AI_SERVICE_URL;
  if (!base) return fallbackScreenPdf(bytes);
  try {
    const out = new FormData();
    out.append("file", new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), "gd.pdf");
    if (imei) out.append("expected_imei", imei);
    const res = await fetch(`${base.replace(/\/$/, "")}/analyze`, {
      method: "POST",
      body: out,
      headers: process.env.AI_SERVICE_KEY ? { "x-api-key": process.env.AI_SERVICE_KEY } : {},
      signal: AbortSignal.timeout(45_000),
    });
    if (!res.ok) return fallbackScreenPdf(bytes);
    const a = await res.json();
    const x = a.extracted ?? {};
    return {
      result: a.result,
      screening_label: a.screening_label,
      format_match_score: a.format_match_score,
      tamper_score: a.tamper_score,
      needs_admin_review: true,
      model_version: a.model_version,
      disclaimer: a.disclaimer,
      findings: (a.findings ?? []).map((f: { level: string; code?: string; message: string }) => ({
        level: f.level,
        code: f.code,
        message: f.message,
      })),
      extracted: {
        gd_no: x.gd_no ?? null,
        gd_date: x.gd_date ?? null,
        tracking_no: x.tracking_no ?? null,
        police_station: x.police_station ?? null,
        applicant_name_masked: x.applicant_name_masked ?? null,
        incident_snippet: x.incident_snippet ?? null,
        imei_in_gd: x.imei_in_gd ?? null,
      },
    };
  } catch {
    return fallbackScreenPdf(bytes);
  }
}
