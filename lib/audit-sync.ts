import type { LostStolenReport } from "./risk-areas";

export interface AuditLogEntry {
  id: string;
  entity_type: "report" | "gd_screening" | "cloud_sync";
  entity_id: string;
  action: string;
  actor: string;
  details: Record<string, unknown>;
  created_at: string;
}

const OFFLINE_QUEUE_KEY = "safedevice_bd_pending_sync_v1";

export function readPendingSyncQueue(): LostStolenReport[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? (JSON.parse(raw) as LostStolenReport[]) : [];
  } catch {
    return [];
  }
}

export function enqueuePendingSyncReport(report: LostStolenReport): void {
  if (typeof window === "undefined") return;
  const current = readPendingSyncQueue();
  const next = [{ ...report, sync_state: "pending_sync" as const }, ...current];
  window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(next));
}

export async function flushPendingSyncQueue(): Promise<{
  syncedCount: number;
  remainingCount: number;
}> {
  if (typeof window === "undefined") return { syncedCount: 0, remainingCount: 0 };
  const queue = readPendingSyncQueue();
  if (queue.length === 0) return { syncedCount: 0, remainingCount: 0 };

  const remaining: LostStolenReport[] = [];
  let syncedCount = 0;

  for (const item of queue) {
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imei: item.imei,
          report_type: item.report_type,
          area_name: item.area_name,
          gd_number: item.gd_number,
          gd_station: item.gd_station,
          gd_date: item.gd_date,
          gd_summary: item.gd_summary,
          reporter_contact_hint: item.reporter_contact_hint,
          synced_from_offline_queue: true,
        }),
      });
      if (res.ok) {
        syncedCount += 1;
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
  return { syncedCount, remainingCount: remaining.length };
}
