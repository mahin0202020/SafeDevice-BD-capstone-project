"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RecoveredButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function go() {
    if (!confirm("Mark this phone as recovered? The lost warning will stop showing for buyers.")) return;
    setBusy(true); setError(null);
    const r = await fetch(`/api/reports/${id}/recovered`, { method: "POST" });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setError(d.error ?? "Failed."); return; }
    router.refresh();
  }
  return <div><button onClick={go} disabled={busy} className="btn-ghost !py-1.5">I got my phone back</button>{error && <p role="alert" className="mt-1 text-xs text-alert">{error}</p>}</div>;
}
