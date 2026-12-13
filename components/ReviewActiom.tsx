"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ReviewActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(action: "review" | "verify" | "reject") {
    setError(null); setBusy(true);
    const r = await fetch(`/api/admin/reports/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, note }),
    });
    const data = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setError(data.error ?? "Failed."); return; }
    setNote(""); router.refresh();
  }
  if (status !== "pending" && status !== "under_review") return <span className="text-xs text-ink/50">No action needed</span>;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {status === "pending" && <button disabled={busy} onClick={() => act("review")} className="btn-ghost !px-3 !py-1.5">Start review</button>}
        <button disabled={busy} onClick={() => act("verify")} className="btn !bg-verified !px-3 !py-1.5 text-white">Verify</button>
        <button disabled={busy} onClick={() => act("reject")} className="btn !bg-alert !px-3 !py-1.5 text-white">Reject</button>
      </div>
      <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Note to the owner (required to reject)" className="field !py-1.5 text-xs" aria-label="Note to the owner" />
      {error && <p role="alert" className="text-xs text-alert">{error}</p>}
    </div>
  );
}
