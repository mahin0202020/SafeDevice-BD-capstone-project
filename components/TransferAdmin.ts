"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function TransferAdminActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (status !== "accepted") {
    return <span className="text-xs text-ink/50">{status === "pending" ? "Waiting for buyer consent" : "Reviewed"}</span>;
  }

  async function act(action: "approve" | "reject") {
    setBusy(true);
    setErr(null);
    const r = await fetch(`/api/admin/transfers/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, note }),
    });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(d.error ?? "Failed"); return; }
    setNote("");
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <button disabled={busy} onClick={() => act("approve")} className="btn !bg-verified !px-3 !py-1.5 text-xs text-white">Approve Transfer</button>
        <button disabled={busy} onClick={() => act("reject")} className="btn !bg-alert !px-3 !py-1.5 text-xs text-white">Reject</button>
      </div>
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional admin review note" className="field !py-1 text-xs" />
      {err && <p className="text-xs text-alert">{err}</p>}
    </div>
  );
}
