"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { DEVICE_CATEGORIES, type DeviceCategory } from "@/lib/locations";

type DeviceOpt = { id: string; brand: string; model: string; imei_last4: string; device_category?: string };
type TransferItem = {
  id: string;
  status: string;
  role: "seller" | "buyer";
  seller_name: string;
  buyer_name: string;
  buyer_email: string | null;
  seller_consent: boolean;
  buyer_consent: boolean;
  admin_note: string | null;
  created_at: string;
  devices: { brand: string; model: string; imei_last4: string; device_category?: string } | null;
};

const T_BADGE: Record<string, string> = {
  pending: "bg-caution-tint text-caution",
  accepted: "bg-navy-tint text-navy",
  completed: "bg-verified-tint text-verified",
  rejected: "bg-alert-tint text-alert",
  cancelled: "bg-paper text-ink/60",
  disputed: "bg-alert-tint text-alert",
};

export default function TransferPanel() {
  const [items, setItems] = useState<TransferItem[]>([]);
  const [devices, setDevices] = useState<DeviceOpt[]>([]);
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [deviceId, setDeviceId] = useState("");
  const [category, setCategory] = useState<DeviceCategory>("mobile");
  const [imei, setImei] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/transfers");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
      setDevices(data.myDevices ?? []);
      if ((data.myDevices ?? []).length === 0) setMode("new");
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function initiate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const payload =
        mode === "existing" && deviceId
          ? { device_id: deviceId, buyer_email: buyerEmail, seller_consent: consent }
          : { imei, brand, model, device_category: category, buyer_email: buyerEmail, seller_consent: consent };
      const res = await fetch("/api/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Transfer failed.");
      setNotice("Transfer initiated! The buyer must log in and accept it, followed by Admin verification.");
      setBuyerEmail("");
      setImei("");
      setBrand("");
      setModel("");
      setConsent(false);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Transfer failed.");
    } finally {
      setBusy(false);
    }
  }

  async function respond(id: string, action: "accept" | "reject" | "cancel") {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/transfers/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Action failed.");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 space-y-6">
      <div className="rounded-lg border border-caution/40 bg-caution-tint p-3.5 text-xs text-caution">
        <strong>Important Legal Disclaimer:</strong> A SafeDevice BD ownership transfer record documents mutual user consent and admin review on this platform only. It is <strong>not</strong> an official government title or legal proof of ownership. Always keep original purchase receipts/NID agreements.
      </div>

      <form onSubmit={initiate} className="space-y-4 rounded-xl border border-navy/15 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-navy">Initiate Ownership Transfer (Previous Owner)</h2>
          {devices.length > 0 && (
            <div className="flex gap-2 text-xs">
              <button type="button" onClick={() => setMode("existing")} className={`rounded-full px-2.5 py-1 font-semibold ${mode === "existing" ? "bg-navy text-white" : "bg-paper text-navy"}`}>My Registered Devices</button>
              <button type="button" onClick={() => setMode("new")} className={`rounded-full px-2.5 py-1 font-semibold ${mode === "new" ? "bg-navy text-white" : "bg-paper text-navy"}`}>Enter Device IMEI/Serial</button>
            </div>
          )}
        </div>

        {mode === "existing" && devices.length > 0 ? (
          <label className="block text-sm font-medium">
            Select your device
            <select value={deviceId} onChange={(e) => setDeviceId(e.target.value)} required className="field mt-1">
              <option value="">— Choose a registered device —</option>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.brand} {d.model} (···{d.imei_last4})
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Category
              <select value={category} onChange={(e) => setCategory(e.target.value as DeviceCategory)} className="field mt-1">
                {DEVICE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">
              IMEI or Serial
              <input value={imei} onChange={(e) => setImei(e.target.value)} required className="field mt-1 font-mono" placeholder="15-digit IMEI or serial" />
            </label>
            <label className="block text-sm font-medium">
              Brand
              <input value={brand} onChange={(e) => setBrand(e.target.value)} required className="field mt-1" placeholder="e.g. Samsung" />
            </label>
            <label className="block text-sm font-medium">
              Model
              <input value={model} onChange={(e) => setModel(e.target.value)} required className="field mt-1" placeholder="e.g. Galaxy S23" />
            </label>
          </div>
        )}

        <label className="block text-sm font-medium">
          New Owner&apos;s Email Address
          <input type="email" value={buyerEmail} onChange={(e) => setBuyerEmail(e.target.value)} required className="field mt-1" placeholder="buyer@example.com" />
        </label>

        <label className="flex items-start gap-2.5 text-xs text-ink/80">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required className="mt-0.5" />
          <span>I confirm that I am transferring this device voluntarily, that it is not subject to an active police dispute, and I understand this record does not replace official legal ownership proof.</span>
        </label>

        {error && <p role="alert" className="rounded-md bg-alert-tint px-3 py-2 text-sm text-alert">{error}</p>}
        {notice && <p role="status" className="rounded-md bg-verified-tint px-3 py-2 text-sm text-verified">{notice}</p>}

        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? "Submitting…" : "Send Transfer Request"}
        </button>
      </form>

      <div>
        <h2 className="text-lg font-bold text-navy">Your Ownership Transfer Records</h2>
        {items.length === 0 ? (
          <p className="mt-2 text-sm text-ink/60">No ownership transfer requests yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {items.map((t) => (
              <li key={t.id} className="rounded-lg border border-navy/15 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-navy">
                    {t.devices?.brand} {t.devices?.model}{" "}
                    <span className="font-normal text-ink/60">(···{t.devices?.imei_last4})</span>
                  </p>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${T_BADGE[t.status] ?? "bg-paper"}`}>
                    {t.status === "accepted" ? "Buyer Accepted · Pending Admin" : t.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink/70">
                  From: <strong>{t.seller_name}</strong> → To: <strong>{t.buyer_name}</strong> · {new Date(t.created_at).toLocaleDateString("en-GB")}
                </p>
                <p className="mt-1 text-xs text-ink/65">
                  Seller consent: {t.seller_consent ? "✓ Confirmed" : "Pending"} · Buyer consent: {t.buyer_consent ? "✓ Confirmed" : "Waiting"}
                </p>
                {t.admin_note && <p className="mt-2 rounded bg-paper px-3 py-1.5 text-xs"><strong>Admin note:</strong> {t.admin_note}</p>}

                {t.status === "pending" && t.role === "buyer" && (
                  <div className="mt-3 flex gap-2">
                    <button disabled={busy} onClick={() => respond(t.id, "accept")} className="btn !bg-verified !px-3 !py-1.5 text-xs text-white">Accept Transfer (Confirm Consent)</button>
                    <button disabled={busy} onClick={() => respond(t.id, "reject")} className="btn !bg-alert !px-3 !py-1.5 text-xs text-white">Decline</button>
                  </div>
                )}
                {t.status === "pending" && t.role === "seller" && (
                  <div className="mt-3">
                    <button disabled={busy} onClick={() => respond(t.id, "cancel")} className="btn-ghost !px-3 !py-1.5 text-xs">Cancel Request</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
