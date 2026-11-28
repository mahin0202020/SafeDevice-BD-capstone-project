import { createHmac } from "crypto";

export type Risk = "reported" | "potential_risk" | "no_match" | "manual_review";

export type DetailedStatus =
  | "no_report_found"
  | "lost_device_reported"
  | "stolen_device_reported"
  | "under_verification"
  | "suspicious_report"
  | "recovered_device";

/** 15 digits and a valid Luhn check digit. */
export function isValidImei(v: string): boolean {
  if (!/^\d{15}$/.test(v)) return false;
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let d = Number(v[i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

/** Validates a laptop/tablet/electronic serial number (6 to 32 alphanumeric chars). */
export function isValidSerial(v: string): boolean {
  return /^[A-Za-z0-9-]{6,32}$/.test(v);
}

/** HMAC-SHA256 of an IMEI or normalized serial. Server only: secret never reaches the browser. */
export function hashImei(identifier: string): string {
  const secret = process.env.IMEI_HMAC_SECRET;
  if (!secret || secret.length < 16) throw new Error("IMEI_SECRET_MISSING");
  return createHmac("sha256", secret).update(identifier.toUpperCase()).digest("hex");
}

export const RISK_UI: Record<Risk, { label: string; text: string; cls: string }> = {
  reported: {
    label: "Reported lost or stolen",
    text: "A verified report on SafeDevice BD matches this device. Do not buy. Contact your nearest police station.",
    cls: "border-alert bg-alert-tint text-alert",
  },
  potential_risk: {
    label: "Potential risk (Under Verification)",
    text: "A pending report matches this device and is awaiting admin verification. Ask the seller for original purchase proof before paying.",
    cls: "border-caution bg-caution-tint text-caution",
  },
  manual_review: {
    label: "Manual review required",
    text: "A matching report is currently under admin review. Wait for verification or do not proceed with the purchase.",
    cls: "border-navy bg-navy-tint text-navy",
  },
  no_match: {
    label: "No Report Found",
    text: "No report registered on SafeDevice BD matches this identifier. This does NOT mean the device is officially clean or cleared by Bangladesh Police/BTRC.",
    cls: "border-verified bg-verified-tint text-verified",
  },
};

export const DETAILED_STATUS_UI: Record<DetailedStatus, { label: string; badge: string; text: string; cls: string }> = {
  no_report_found: {
    label: "No Report Found",
    badge: "No Platform Report",
    text: "No report exists in SafeDevice BD's database. Never assume a device is officially clean solely because no report was found here—always inspect original box/receipt and verify seller identity.",
    cls: "border-verified bg-verified-tint text-verified",
  },
  lost_device_reported: {
    label: "Lost Device Reported",
    badge: "VERIFIED LOST",
    text: "A verified lost-device report matches this identifier. Do not buy this device. Contact the nearest police station for guidance.",
    cls: "border-alert bg-alert-tint text-alert",
  },
  stolen_device_reported: {
    label: "Stolen Device Reported",
    badge: "VERIFIED STOLEN",
    text: "A verified stolen-device report matches this identifier. Do not purchase or confront the seller alone; report the details to local police.",
    cls: "border-alert bg-alert-tint text-alert",
  },
  under_verification: {
    label: "Under Verification",
    badge: "PENDING ADMIN REVIEW",
    text: "A report for this device has been submitted and is currently under SafeDevice BD admin review. Hold off on buying until verified.",
    cls: "border-caution bg-caution-tint text-caution",
  },
  suspicious_report: {
    label: "Suspicious Report",
    badge: "FLAGGED FOR MANUAL REVIEW",
    text: "A report exists for this identifier, and its uploaded GD document triggered automated screening flags requiring manual admin verification.",
    cls: "border-caution bg-caution-tint text-caution",
  },
  recovered_device: {
    label: "Recovered Device",
    badge: "PREVIOUSLY RECOVERED",
    text: "This device previously had a lost/stolen report that the owner has since marked as recovered. Still verify legitimate ownership before buying.",
    cls: "border-navy bg-navy-tint text-navy",
  },
};
