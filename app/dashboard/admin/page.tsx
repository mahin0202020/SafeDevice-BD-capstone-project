import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { STATUS, type ReportStatus } from "@/lib/status";
import { GD_LABEL, type GdSummary } from "@/lib/gd";
import { RISK_UI, type Risk } from "@/lib/imei";
import ReviewActions from "@/components/ReviewActions";
import TransferAdminActions from "@/components/TransferAdminActions";
import CountUp from "@/components/CountUp";
import { Donut, DayBars, type Day } from "@/components/Charts";

type ReportRow = {
  id: string;
  status: ReportStatus;
  report_type?: string | null;
  reporter_id: string;
  incident_date: string;
  incident_area?: string | null;
  incident_district?: string | null;
  gd_number: string | null;
  gd_date: string | null;
  police_station_name: string | null;
  incident_details: string | null;
  is_synthetic?: boolean;
  created_at: string;
  gd_screening: GdSummary | null;
  devices: { brand: string; model: string; imei_last4: string; device_category?: string } | null;
};

type SearchLogRow = {
  id: string;
  user_id: string;
  imei_last4: string | null;
  risk: Risk;
  device_type?: string | null;
  location_label?: string | null;
  location_source?: string | null;
  session_id?: string | null;
  is_synthetic?: boolean;
  created_at: string;
};

type TransferRow = {
  id: string;
  status: string;
  seller_id: string;
  buyer_id: string | null;
  buyer_email: string | null;
  seller_consent: boolean;
  buyer_consent: boolean;
  created_at: string;
  devices: { brand: string; model: string; imei_last4: string } | null;
};

type AuditRow = {
  id: string;
  actor_id: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  created_at: string;
};

export default async function AdminPage() {
  const ctx = await requireAdmin();
  if (!ctx) redirect("/dashboard");
  const { admin } = ctx;

  const count = async (t: string, col?: string, val?: string) => {
    let q = admin.from(t).select("id", { count: "exact", head: true });
    if (col && val) q = q.eq(col, val);
    return (await q).count ?? 0;
  };

  const [users, devices, totalReports, searches, pending, verified, rejectedN, recovered] = await Promise.all([
    count("profiles"),
    count("devices"),
    count("lost_reports"),
    count("imei_search_logs"),
    count("lost_reports", "status", "pending"),
    count("lost_reports", "status", "verified"),
    count("lost_reports", "status", "rejected"),
    count("lost_reports", "status", "recovered"),
  ]);

  const since = new Date(Date.now() - 6 * 86400_000);
  since.setHours(0, 0, 0, 0);

  const [
    { data: weekLogs },
    { data: reps },
    { data: searchActivity },
    { data: transfers },
    { data: audits },
    { data: events },
  ] = await Promise.all([
    admin.from("imei_search_logs").select("risk, created_at").gte("created_at", since.toISOString()),
    admin
      .from("lost_reports")
      .select("id, status, report_type, reporter_id, incident_date, incident_area, incident_district, gd_number, gd_date, police_station_name, incident_details, is_synthetic, created_at, gd_screening, devices(brand, model, imei_last4, device_category)")
      .order("created_at", { ascending: false })
      .limit(60),
    admin
      .from("imei_search_logs")
      .select("id, user_id, imei_last4, risk, device_type, location_label, location_source, session_id, is_synthetic, created_at")
      .order("created_at", { ascending: false })
      .limit(30),
    admin
      .from("ownership_transfers")
      .select("id, status, seller_id, buyer_id, buyer_email, seller_consent, buyer_consent, created_at, devices(brand, model, imei_last4)")
      .order("created_at", { ascending: false })
      .limit(20),
    admin
      .from("audit_logs")
      .select("id, actor_id, action, entity, entity_id, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
    admin
      .from("security_events")
      .select("id, event_type, severity, created_at, user_id")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const key = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  const days: Day[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86400_000);
    return {
      label: d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "Asia/Dhaka" }),
      flagged: 0,
      clear: 0,
      k: key(d),
    };
  });
  for (const l of (weekLogs ?? []) as { risk: string; created_at: string }[]) {
    const day = (days as (Day & { k: string })[]).find((x) => x.k === key(new Date(l.created_at)));
    if (day) {
      if (l.risk === "no_match") day.clear++;
      else day.flagged++;
    }
  }

  const rows = ((reps ?? []) as unknown as ReportRow[]).sort(
    (a, b) =>
      Number(b.status === "pending" || b.status === "under_review") -
      Number(a.status === "pending" || a.status === "under_review")
  );
  const suspiciousCount = rows.filter((r) => r.gd_screening?.result === "possible_tampering").length;

  // Location-based report statistics
  const areaCounts = new Map<string, number>();
  for (const r of rows) {
    const loc = [r.incident_area, r.incident_district].filter(Boolean).join(", ") || r.police_station_name || "Unspecified";
    areaCounts.set(loc, (areaCounts.get(loc) ?? 0) + 1);
  }
  const topLocations = [...areaCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const maxLoc = Math.max(1, ...topLocations.map(([, c]) => c));

  // Resolve profile names across reports, search logs, transfers, audit logs
  const searchRows = (searchActivity ?? []) as unknown as SearchLogRow[];
  const transferRows = (transfers ?? []) as unknown as TransferRow[];
  const auditRows = (audits ?? []) as unknown as AuditRow[];

  const allUserIds = [
    ...new Set(
      [
        ...rows.map((r) => r.reporter_id),
        ...searchRows.map((s) => s.user_id),
        ...transferRows.flatMap((t) => [t.seller_id, t.buyer_id].filter(Boolean) as string[]),
        ...auditRows.map((a) => a.actor_id).filter(Boolean) as string[],
      ]
    ),
  ];
  const { data: profs } = allUserIds.length
    ? await admin.from("profiles").select("id, full_name").in("id", allUserIds)
    : { data: [] };
  const names = new Map(((profs ?? []) as { id: string; full_name: string | null }[]).map((p) => [p.id, p.full_name ?? "Registered User"]));

  const stats = [
    ["Registered Users", users],
    ["Reported Devices", totalReports],
    ["Verified Reports", verified],
    ["Pending Reports", pending],
    ["Rejected Reports", rejectedN],
    ["Recovered Devices", recovered],
    ["Total IMEI Searches", searches],
    ["Suspicious GD Flags", suspiciousCount],
    ["Tracked Devices", devices],
  ] as const;

  return (
    <div className="max-w-6xl space-y-10">
      <div>
        <h1 className="text-2xl font-bold text-navy">SafeDevice BD — Admin Command Center</h1>
        <p className="mt-1 text-sm text-ink/70">
          Authorized admin workspace for manual GD verification, location analytics, IMEI search monitoring, ownership transfers, and audit governance.
        </p>
      </div>

      {/* 9 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(([l, n], i) => (
          <div key={l} className="anim-fade-up rounded-lg border border-navy/15 bg-white p-4" style={{ animationDelay: `${i * 45}ms` }}>
            <p className="text-2xl font-bold text-navy"><CountUp value={n} /></p>
            <p className="mt-0.5 text-xs text-ink/70">{l}</p>
          </div>
        ))}
      </div>

      {/* Analytics Charts + Location Stats */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-navy/15 bg-white p-5">
          <h2 className="mb-3 text-sm font-bold text-navy">Reports by Status</h2>
          <Donut
            title="Reports by status"
            data={[
              { label: "Pending", value: pending, color: "#8A5A00" },
              { label: "Verified", value: verified, color: "#1F7A4D" },
              { label: "Recovered", value: recovered, color: "#13315C" },
              { label: "Rejected", value: rejectedN, color: "#B3261E" },
            ]}
          />
        </div>
        <div className="rounded-lg border border-navy/15 bg-white p-5">
          <h2 className="mb-3 text-sm font-bold text-navy">IMEI Checks (Last 7 Days)</h2>
          <DayBars days={days} />
        </div>
        <div className="rounded-lg border border-navy/15 bg-white p-5">
          <h2 className="mb-3 text-sm font-bold text-navy">Location-Based Report Stats</h2>
          {topLocations.length === 0 ? (
            <p className="text-xs text-ink/60">No area data yet.</p>
          ) : (
            <ul className="space-y-2.5 text-xs">
              {topLocations.map(([loc, cnt]) => (
                <li key={loc}>
                  <div className="flex justify-between font-medium text-ink/85">
                    <span>{loc}</span>
                    <span className="font-bold text-navy">{cnt}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-navy-tint">
                    <div className="h-full rounded-full bg-navy" style={{ width: `${(cnt / maxLoc) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Lost/Stolen Report Verification Queue */}
      <section>
        <h2 className="text-lg font-bold text-navy">Device Reports &amp; GD Screening Queue</h2>
        {rows.length === 0 ? (
          <p className="mt-2 text-sm text-ink/60">No reports yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {rows.map((r) => {
              const areaStr = [r.incident_area, r.incident_district].filter(Boolean).join(", ");
              const gdBadge = r.gd_screening ? GD_LABEL[r.gd_screening.result] ?? GD_LABEL.uncertain : null;
              return (
                <li key={r.id} className="rounded-lg border border-navy/15 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-navy">
                      {r.devices?.brand} {r.devices?.model}{" "}
                      <span className="font-normal text-ink/60">
                        ({r.devices?.device_category ?? "mobile"} · ending {r.devices?.imei_last4})
                      </span>
                    </p>
                    <div className="flex items-center gap-2">
                      {r.is_synthetic && <span className="rounded-full bg-caution-tint px-2 py-0.5 text-[10px] font-bold text-caution">DEMO</span>}
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS[r.status].cls}`}>
                        {STATUS[r.status].label}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1 text-sm text-ink/70">
                    Reporter: <strong>{names.get(r.reporter_id)}</strong> ·{" "}
                    <span className="capitalize">{r.report_type ?? "lost"}</span> {r.incident_date}
                    {areaStr ? ` · Area: ${areaStr}` : ""} · GD {r.gd_number ?? "-"}
                    {r.police_station_name ? ` · ${r.police_station_name}` : ""}
                  </p>
                  {r.incident_details && <p className="mt-1 text-sm text-ink/85">{r.incident_details}</p>}
                  {r.gd_screening && gdBadge ? (
                    <div className="mt-2 text-xs">
                      <span className={`rounded-full px-2.5 py-0.5 font-semibold ${gdBadge.cls}`}>
                        GD Screening: {r.gd_screening.screening_label || gdBadge.label}
                      </span>
                      {(r.gd_screening.findings ?? []).filter((f) => f.level !== "ok").length > 0 && (
                        <ul className="mt-1.5 list-disc pl-5 text-ink/75">
                          {(r.gd_screening.findings ?? []).filter((f) => f.level !== "ok").map((f, i) => (
                            <li key={i}>{f.message}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-ink/50">No GD PDF attached.</p>
                  )}
                  <div className="mt-3"><ReviewActions id={r.id} status={r.status} /></div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* IMEI Search Activity Monitoring (Admin-only) */}
      <section>
        <h2 className="text-lg font-bold text-navy">IMEI Search Activity Monitoring (Admin Only)</h2>
        <p className="mt-0.5 text-xs text-ink/60">
          Tracks authenticated lookup sessions. Transparently distinguishes GPS-provided location from user-selected approximate area.
        </p>
        <div className="mt-3 overflow-x-auto rounded-lg border border-navy/15 bg-white">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-navy/10 bg-paper text-navy">
                <th className="p-3">User</th>
                <th className="p-3">Identifier</th>
                <th className="p-3">Device</th>
                <th className="p-3">Result</th>
                <th className="p-3">Location &amp; Source</th>
                <th className="p-3">Date / Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {searchRows.length === 0 ? (
                <tr><td colSpan={6} className="p-4 text-center text-ink/50">No IMEI search logs yet.</td></tr>
              ) : (
                searchRows.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3 font-medium text-navy">{names.get(s.user_id) ?? s.user_id.slice(0, 8)}</td>
                    <td className="p-3 font-mono">···{s.imei_last4 ?? "????"}</td>
                    <td className="p-3 capitalize">{s.device_type ?? "mobile"}</td>
                    <td className="p-3">{RISK_UI[s.risk]?.label ?? s.risk}</td>
                    <td className="p-3">
                      {s.location_label ? (
                        <span>
                          {s.location_label}{" "}
                          <span className="rounded bg-navy-tint px-1.5 py-0.5 text-[10px] font-bold uppercase text-navy">
                            {s.location_source ?? "approx"}
                          </span>
                        </span>
                      ) : (
                        <span className="text-ink/45">Not shared</span>
                      )}
                    </td>
                    <td className="p-3 text-ink/65">{new Date(s.created_at).toLocaleString("en-GB")}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Ownership Transfer Review Queue */}
      <section>
        <h2 className="text-lg font-bold text-navy">Ownership Transfer Requests</h2>
        {transferRows.length === 0 ? (
          <p className="mt-2 text-sm text-ink/60">No ownership transfer requests yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {transferRows.map((t) => (
              <li key={t.id} className="rounded-lg border border-navy/15 bg-white p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-navy">
                    {t.devices?.brand} {t.devices?.model} (···{t.devices?.imei_last4})
                  </p>
                  <span className="rounded-full bg-navy-tint px-2.5 py-0.5 text-xs font-semibold uppercase text-navy">
                    {t.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink/70">
                  From: {names.get(t.seller_id)} → To: {t.buyer_id ? names.get(t.buyer_id) : t.buyer_email ?? "Pending"} ·
                  Seller consent: {t.seller_consent ? "Yes" : "No"} · Buyer consent: {t.buyer_consent ? "Yes" : "No"}
                </p>
                <div className="mt-3"><TransferAdminActions id={t.id} status={t.status} /></div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Audit Logs & Security Events */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="text-lg font-bold text-navy">Audit Logs</h2>
          {auditRows.length === 0 ? (
            <p className="mt-2 text-sm text-ink/60">No audit entries yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-navy/10 rounded-lg border border-navy/15 bg-white text-xs">
              {auditRows.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                  <span>
                    <strong className="text-navy">{a.action.replaceAll("_", " ")}</strong> · {a.entity} ·{" "}
                    {a.actor_id ? names.get(a.actor_id) ?? a.actor_id.slice(0, 8) : "system"}
                  </span>
                  <time className="shrink-0 text-ink/55">{new Date(a.created_at).toLocaleString("en-GB")}</time>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="text-lg font-bold text-navy">Suspicious Activity Signals</h2>
          <p className="mt-0.5 text-xs text-ink/60">Rate-limit hits and anomaly signals for admin review.</p>
          {(events ?? []).length === 0 ? (
            <p className="mt-2 text-sm text-ink/60">Nothing flagged.</p>
          ) : (
            <ul className="mt-3 divide-y divide-navy/10 rounded-lg border border-navy/15 bg-white text-xs">
              {(events as { id: string; event_type: string; severity: string; created_at: string; user_id: string | null }[]).map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span>
                    <strong className="text-alert">{e.event_type.replaceAll("_", " ")}</strong> · {e.severity} · user {e.user_id?.slice(0, 8) ?? "?"}
                  </span>
                  <time className="text-ink/55">{new Date(e.created_at).toLocaleString("en-GB")}</time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
