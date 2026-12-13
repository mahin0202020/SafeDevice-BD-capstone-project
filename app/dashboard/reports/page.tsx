import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { STATUS, type ReportStatus } from "@/lib/status";
import { GD_LABEL, type GdSummary } from "@/lib/gd";
import Timeline from "@/components/Timeline";
import RecoveredButton from "@/components/RecoveredButton";

type Row = {
  id: string;
  status: ReportStatus;
  report_type?: string | null;
  incident_date: string;
  incident_area?: string | null;
  incident_district?: string | null;
  gd_number: string | null;
  police_station_name: string | null;
  admin_notes: string | null;
  is_synthetic?: boolean;
  created_at: string;
  gd_screening: GdSummary | null;
  devices: { brand: string; model: string; imei_last4: string; device_category?: string } | null;
};

export default async function MyReports() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data } = await supabase
    .from("lost_reports")
    .select("id, status, report_type, incident_date, incident_area, incident_district, gd_number, police_station_name, admin_notes, is_synthetic, created_at, gd_screening, devices(brand, model, imei_last4, device_category)")
    .eq("reporter_id", user!.id)
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as unknown as Row[];

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy">My Device Reports</h1>
        <Link href="/dashboard/report" className="btn-primary">New Report</Link>
      </div>
      {rows.length === 0 ? (
        <p className="mt-6 text-sm text-ink/60">You have not reported any lost or stolen device yet.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {rows.map((r) => {
            const areaText = [r.incident_area, r.incident_district].filter(Boolean).join(", ");
            const gdMeta = r.gd_screening ? GD_LABEL[r.gd_screening.result] ?? GD_LABEL.uncertain : null;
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
                    {r.is_synthetic && (
                      <span className="rounded-full bg-caution-tint px-2 py-0.5 text-[10px] font-bold text-caution">DEMO</span>
                    )}
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS[r.status].cls}`}>
                      {STATUS[r.status].label}
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-sm text-ink/70">
                  <span className="capitalize font-medium">{r.report_type ?? "lost"}</span> on {r.incident_date}
                  {areaText ? ` · ${areaText}` : ""} · GD {r.gd_number ?? "-"}
                  {r.police_station_name ? ` · ${r.police_station_name}` : ""}
                </p>
                <div className="mt-4"><Timeline status={r.status} /></div>
                {gdMeta && (
                  <p className="mt-3 text-xs">
                    <span className={`rounded-full px-2.5 py-0.5 font-semibold ${gdMeta.cls}`}>
                      GD Screening: {r.gd_screening?.screening_label || gdMeta.label}
                    </span>
                  </p>
                )}
                {r.admin_notes && (
                  <p className="mt-3 rounded-md bg-paper px-3 py-2 text-sm">
                    <strong>Admin note:</strong> {r.admin_notes}
                  </p>
                )}
                {r.status === "verified" && <div className="mt-3"><RecoveredButton id={r.id} /></div>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
