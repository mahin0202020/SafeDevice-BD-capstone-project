"use client";
import { useState, type FormEvent } from "react";

type ProfileProps = {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  registeredAt: string;
  roles: string[];
};

export default function ProfileForm({ id, email, fullName, phone, registeredAt, roles }: ProfileProps) {
  const [name, setName] = useState(fullName);
  const [tel, setTel] = useState(phone);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: name, phone: tel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Update failed.");
      setMsg("Profile updated successfully.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 space-y-6">
      <div className="rounded-xl border border-navy/15 bg-white p-5">
        <h2 className="text-sm font-bold text-navy">Account Identity</h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-ink/60">User ID</dt><dd className="font-mono text-xs">{id}</dd></div>
          <div><dt className="text-xs text-ink/60">Email</dt><dd className="font-semibold">{email}</dd></div>
          <div><dt className="text-xs text-ink/60">Assigned Role(s)</dt><dd className="font-semibold capitalize">{roles.join(", ") || "user"}</dd></div>
          <div><dt className="text-xs text-ink/60">Registration Date</dt><dd className="font-semibold">{new Date(registeredAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</dd></div>
        </dl>
      </div>

      <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-navy/15 bg-white p-5">
        <h2 className="text-sm font-bold text-navy">Update Profile Details</h2>
        <label className="block text-sm font-medium">
          Full Name
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} className="field mt-1" />
        </label>
        <label className="block text-sm font-medium">
          Phone Number
          <input value={tel} onChange={(e) => setTel(e.target.value)} maxLength={24} placeholder="+880 17XX-XXXXXX" className="field mt-1" />
        </label>
        {err && <p role="alert" className="rounded-md bg-alert-tint px-3 py-2 text-sm text-alert">{err}</p>}
        {msg && <p role="status" className="rounded-md bg-verified-tint px-3 py-2 text-sm text-verified">{msg}</p>}
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? "Saving…" : "Save Changes"}
        </button>
      </form>
    </div>
  );
}
