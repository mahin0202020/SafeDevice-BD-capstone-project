"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { DETAILED_STATUS_UI, RISK_UI, isValidImei, isValidSerial, type DetailedStatus, type Risk } from "@/lib/imei";
import { BD_AREAS, DEVICE_CATEGORIES, type DeviceCategory } from "@/lib/locations";

type LocationAlert = {
  triggered: boolean;
  sameAreaAsSearcher: boolean;
  headline: string;
  deviceType: string;
  brandModel: string | null;
  reportedArea: string;
  reportDate: string | null;
  verificationStatus: string;
  recommendedAction: string;
};

type GdMatch = {
  gdNumber: string | null;
  gdDate: string | null;
  stationName: string | null;
  district: string | null;
  reportedArea: string | null;
  address: string | null;
  phone: string | null;
  stationVerified: boolean;
  source: string | null;
  isSynthetic: boolean;
};

type CheckResult = {
  risk: Risk;
  detailedStatus: DetailedStatus;
  last4: string;
  deviceType: string;
  locationLabel: string | null;
  locationSource: "gps" | "approximate" | "none";
  locationAlert: LocationAlert | null;
  disclaimer: string;
  gd: GdMatch | null;
};

type HistoryItem = {
  id: string;
  imei_last4: string;
  risk: Risk;
  device_type?: string | null;
  location_label?: string | null;
  location_source?: string | null;
  created_at: string;
};

export default function ImeiChecker() {
  const [imei, setImei] = useState("");
  const [deviceType, setDeviceType] = useState<DeviceCategory>("mobile");
  const [locationMode, setLocationMode] = useState<"approximate" | "gps" | "none">("approximate");
  const [approxArea, setApproxArea] = useState("Tongi, Gazipur");
  const [gpsLabel, setGpsLabel] = useState<string | null>(null);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [items, setItems] = useState<HistoryItem[]>([]);

  const loadHistory = useCallback(async () => {
    const res = await fetch("/api/imei/history");
    if (res.ok) setItems((await res.json()).items ?? []);
  }, []);
  useEffect(() => { loadHistory(); }, [loadHistory]);

  function requestGps() {
    if (!navigator.geolocation) {
      setError("Browser geolocation is not available. Select an approximate area instead.");
      return;
    }
    setGpsBusy(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(4);
        const lng = pos.coords.longitude.toFixed(4);
        setGpsLabel(`GPS (${lat}, ${lng})`);
        setLocationMode("gps");
        setGpsBusy(false);
      },
      () => {
        setError("Location permission denied. Switched to manual approximate area selection.");
        setLocationMode("approximate");
        setGpsBusy(false);
      },
      { enableHighAccuracy: false, timeout: 10_000 }
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    const clean = imei.replace(/[\s-]/g, "");
    if (deviceType === "mobile" ? !isValidImei(clean) : !isValidImei(clean) && !isValidSerial(clean)) {
      setError(
        deviceType === "mobile"
          ? "Enter a valid 15-digit IMEI. Dial *#06# on the phone to see it."
          : "Enter a valid 15-digit IMEI or 6–32 character device serial number."
      );
      return;
    }

    const locationLabel =
      locationMode === "gps" ? gpsLabel : locationMode === "approximate" ? approxArea : null;

    setBusy(true);
    try {
      const res = await fetch("/api/imei/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imei: clean,
          deviceType,
          locationLabel,
          locationSource: locationLabel ? locationMode : "none",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "The check failed.");
      setResult(data);
      loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The check failed.");
    } finally {
      setBusy(false);
    }
  }

  const statusMeta = result ? DETAILED_STATUS_UI[result.detailedStatus] : null;

  return (
    <div className="mt-6">
      <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-navy/15 bg-white p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-sm font-medium">
            Device type
            <select
              value={deviceType}
              onChange={(e) => setDeviceType(e.target.value as DeviceCategory)}
              className="field mt-1"
            >
              {DEVICE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            {deviceType === "mobile" ? "15-digit IMEI number (*#06#)" : "IMEI or Serial Number"}
            <input
              value={imei}
              onChange={(e) => setImei(e.target.value)}
              inputMode={deviceType === "mobile" ? "numeric" : "text"}
              maxLength={32}
              placeholder={deviceType === "mobile" ? "e.g. 356789123456780" : "IMEI or laptop/tablet serial"}
              className="field mt-1 font-mono"
            />
          </label>
        </div>

        {/* Transparent location sharing control */}
        <div className="rounded-lg border border-navy/10 bg-paper p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-navy">
              Transparent Search Location (Optional)
            </span>
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => setLocationMode("approximate")}
                className={`rounded-full px-2.5 py-1 font-semibold ${
                  locationMode === "approximate" ? "bg-navy text-white" : "bg-white text-navy border border-navy/20"
                }`}
              >
                Approximate Area
              </button>
              <button
                type="button"
                onClick={requestGps}
                disabled={gpsBusy}
                className={`rounded-full px-2.5 py-1 font-semibold ${
                  locationMode === "gps" ? "bg-navy text-white" : "bg-white text-navy border border-navy/20"
                }`}
              >
                {gpsBusy ? "Getting GPS…" : "Use GPS (Permission)"}
              </button>
              <button
                type="button"
                onClick={() => setLocationMode("none")}
                className={`rounded-full px-2.5 py-1 font-semibold ${
                  locationMode === "none" ? "bg-navy text-white" : "bg-white text-navy border border-navy/20"
                }`}
              >
                Don&apos;t Share
              </button>
            </div>
          </div>

          {locationMode === "approximate" && (
            <div className="mt-2.5">
              <select
                value={approxArea}
                onChange={(e) => setApproxArea(e.target.value)}
                aria-label="Approximate checking area"
                className="field !py-1.5 text-xs"
              >
                {BD_AREAS.map((a) => (
                  <option key={a.label} value={a.label}>{a.label}</option>
                ))}
              </select>
            </div>
          )}

          {locationMode === "gps" && gpsLabel && (
            <p className="mt-2 text-xs text-verified font-medium">
              GPS permission granted: <strong>{gpsLabel}</strong> (explicitly tagged as GPS-provided)
            </p>
          )}

          <p className="mt-2 text-[11px] text-ink/65">
            Every IMEI check is logged under your account for fraud monitoring. SafeDevice BD never secretly collects precise GPS coordinates.
          </p>
        </div>

        <button type="submit" disabled={busy} className="btn-primary w-full sm:w-auto">
          {busy ? "Checking SafeDevice BD database…" : "Verify Device / Check IMEI"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 rounded-md bg-alert-tint px-3 py-2 text-sm text-alert">
          {error}
        </p>
      )}

      {/* Location-Based Lost/Stolen Alert Banner (ONLY when IMEI matches a verified report) */}
      {result?.locationAlert?.triggered && (
        <section
          role="alert"
          className="anim-pop anim-ring mt-5 rounded-xl border-2 border-alert bg-alert-tint p-5 text-alert"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-alert px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
              Location-Based Device Alert
            </span>
            {result.locationAlert.sameAreaAsSearcher && (
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-alert">
                Matches Your Checking Area ({result.locationLabel})
              </span>
            )}
          </div>
          <p className="mt-3 text-lg font-bold">{result.locationAlert.headline}</p>
          <dl className="mt-3 grid gap-2 rounded-lg bg-white/85 p-3.5 text-sm text-ink sm:grid-cols-2">
            <div>
              <dt className="text-xs text-ink/60">Device</dt>
              <dd className="font-semibold">
                {result.locationAlert.brandModel ?? result.locationAlert.deviceType} ({result.locationAlert.deviceType})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink/60">Reported Area</dt>
              <dd className="font-semibold text-alert">{result.locationAlert.reportedArea}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink/60">Report Date</dt>
              <dd className="font-semibold">{result.locationAlert.reportDate ?? "Recorded"}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink/60">Verification Status</dt>
              <dd className="font-semibold text-verified">{result.locationAlert.verificationStatus}</dd>
            </div>
          </dl>
          <p className="mt-3 text-sm font-medium text-ink">
            <strong>Recommended Next Action:</strong> {result.locationAlert.recommendedAction}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/dashboard/stations" className="btn !bg-alert !py-1.5 text-xs text-white">
              Find Nearest Police Station →
            </Link>
            <Link href="/dashboard/help" className="btn-ghost !bg-white !py-1.5 text-xs">
              Open Victim &amp; Buyer Help Center
            </Link>
          </div>
        </section>
      )}

      {/* 6-State Status Card */}
      {result && statusMeta && (
        <div role="status" className={`mt-4 rounded-lg border-l-4 p-4 anim-pop ${statusMeta.cls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold">
              {statusMeta.label}{" "}
              <span className="font-normal">(ID ending {result.last4})</span>
            </p>
            <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-bold">
              {statusMeta.badge}
            </span>
          </div>
          <p className="mt-1 text-sm">{statusMeta.text}</p>
          <p className="mt-2 text-xs opacity-80">{result.disclaimer}</p>
        </div>
      )}

      {/* Matching Report Metadata (Strict Privacy: zero victim PII) */}
      {result?.gd && (
        <section className="mt-4 rounded-lg border border-navy/15 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-navy">Public Report Summary (Victim PII Protected)</h2>
            {result.gd.isSynthetic && (
              <span className="rounded-full bg-caution-tint px-2.5 py-0.5 text-xs font-bold text-caution">
                DEMO / SYNTHETIC RECORD
              </span>
            )}
          </div>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-ink/60">GD number</dt><dd className="font-semibold">{result.gd.gdNumber || "Not available"}</dd></div>
            <div><dt className="text-ink/60">GD date</dt><dd className="font-semibold">{result.gd.gdDate || "Not available"}</dd></div>
            <div><dt className="text-ink/60">Police station (Thana)</dt><dd className="font-semibold">{result.gd.stationName || "Not recorded"}</dd></div>
            <div><dt className="text-ink/60">Reported Area / District</dt><dd className="font-semibold">{result.gd.reportedArea || result.gd.district || "Not recorded"}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-ink/60">
            Owner name, phone number, home address, and full GD PDF are strictly hidden to protect victim privacy.
          </p>
        </section>
      )}

      <h2 className="mt-10 text-lg font-bold text-navy">Your recent IMEI / serial checks</h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-ink/60">No checks yet. Enter an IMEI above to start.</p>
      ) : (
        <ul className="mt-3 divide-y divide-navy/10 rounded-lg border border-navy/15 bg-white">
          {items.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <div>
                <span className="font-mono font-semibold">···{i.imei_last4}</span>
                <span className="mx-1.5 text-ink/40">·</span>
                <span className="capitalize text-ink/70">{i.device_type ?? "mobile"}</span>
                <span className="mx-1.5 text-ink/40">·</span>
                <span>{RISK_UI[i.risk]?.label ?? i.risk}</span>
                {i.location_label && (
                  <span className="ml-2 rounded bg-navy-tint px-1.5 py-0.5 text-[11px] text-navy">
                    {i.location_source === "gps" ? "GPS" : "Approx"}: {i.location_label}
                  </span>
                )}
              </div>
              <time className="shrink-0 text-xs text-ink/60" dateTime={i.created_at}>
                {new Date(i.created_at).toLocaleString("en-GB")}
              </time>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
