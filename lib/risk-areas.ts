export type ReportType = "lost" | "stolen";
export type ReportStatus = "pending_review" | "verified" | "rejected" | "recovered";
export type RiskLevel = "low" | "medium" | "high" | "critical";
export type SyncState = "synced" | "pending_sync" | "conflict";

export interface LostStolenReport {
  id: string;
  imei: string;
  imei_valid: boolean;
  report_type: ReportType;
  status: ReportStatus;
  area_name: string;
  gd_number?: string | null;
  gd_station?: string | null;
  gd_date?: string | null;
  gd_summary?: string | null;
  risk_score: number;
  risk_level: RiskLevel;
  reporter_contact_hint?: string | null;
  sync_state: SyncState;
  reviewed_by?: string | null;
  review_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AreaRiskSummary {
  area_name: string;
  total_reports: number;
  stolen_count: number;
  lost_count: number;
  highest_risk_level: RiskLevel;
  avg_risk_score: number;
  latest_report: LostStolenReport;
}

const RISK_RANK: Record<RiskLevel, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

export function groupAreaWiseLatestReports(reports: LostStolenReport[]): AreaRiskSummary[] {
  const byArea = new Map<string, LostStolenReport[]>();

  for (const report of reports) {
    const key = report.area_name.trim() || "Unknown Area";
    const list = byArea.get(key) ?? [];
    list.push(report);
    byArea.set(key, list);
  }

  const summaries: AreaRiskSummary[] = [];

  for (const [area_name, areaReports] of byArea.entries()) {
    const sorted = [...areaReports].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    const stolen_count = areaReports.filter((r) => r.report_type === "stolen").length;
    const lost_count = areaReports.filter((r) => r.report_type === "lost").length;

    let highest_risk_level: RiskLevel = "low";
    let scoreSum = 0;

    for (const item of areaReports) {
      scoreSum += item.risk_score;
      if (RISK_RANK[item.risk_level] > RISK_RANK[highest_risk_level]) {
        highest_risk_level = item.risk_level;
      }
    }

    summaries.push({
      area_name,
      total_reports: areaReports.length,
      stolen_count,
      lost_count,
      highest_risk_level,
      avg_risk_score: Number((scoreSum / areaReports.length).toFixed(2)),
      latest_report: sorted[0],
    });
  }

  return summaries.sort((a, b) => {
    const rankDiff = RISK_RANK[b.highest_risk_level] - RISK_RANK[a.highest_risk_level];
    if (rankDiff !== 0) return rankDiff;
    return (
      new Date(b.latest_report.created_at).getTime() -
      new Date(a.latest_report.created_at).getTime()
    );
  });
}
