"use client";

import React from "react";
import { groupAreaWiseLatestReports, type LostStolenReport, type RiskLevel } from "@/lib/risk-areas";

interface RiskAreasBoardProps {
  reports: LostStolenReport[];
}

const RISK_STYLES: Record<RiskLevel, string> = {
  low: "bg-emerald-100 text-emerald-800 border-emerald-200",
  medium: "bg-amber-100 text-amber-800 border-amber-200",
  high: "bg-orange-100 text-orange-800 border-orange-200",
  critical: "bg-rose-100 text-rose-800 border-rose-200",
};

export function RiskAreasBoard({ reports }: RiskAreasBoardProps) {
  const summaries = groupAreaWiseLatestReports(reports);

  if (summaries.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        No area-wise lost or stolen reports available yet.
      </div>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Risk Areas — Latest Reports</h2>
          <p className="text-sm text-slate-500">
            Grouped by locality with latest incident snapshot and risk severity.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
          {summaries.length} Active Areas
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {summaries.map((area) => (
          <article
            key={area.area_name}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900">{area.area_name}</h3>
                <p className="text-xs text-slate-500">
                  {area.total_reports} reports ({area.stolen_count} stolen · {area.lost_count} lost)
                </p>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase ${
                  RISK_STYLES[area.highest_risk_level]
                }`}
              >
                {area.highest_risk_level}
              </span>
            </div>

            <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
              <div className="flex items-center justify-between font-medium text-slate-900">
                <span>Latest IMEI: {area.latest_report.imei}</span>
                <span>Score: {area.latest_report.risk_score.toFixed(2)}</span>
              </div>
              <p className="mt-1 line-clamp-2 text-slate-600">
                {area.latest_report.gd_summary || "No GD narrative provided."}
              </p>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>GD: {area.latest_report.gd_number || "Unfiled"}</span>
                <span>{new Date(area.latest_report.created_at).toLocaleString()}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
