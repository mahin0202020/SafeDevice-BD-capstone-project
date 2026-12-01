"use client";

import React, { useEffect, useState } from "react";
import { flushPendingSyncQueue, readPendingSyncQueue, type AuditLogEntry } from "@/lib/audit-sync";

interface AuditSyncPanelProps {
  auditLogs: AuditLogEntry[];
  cloudBackend: string;
  onSyncComplete: () => Promise<void> | void;
}

export function AuditSyncPanel({
  auditLogs,
  cloudBackend,
  onSyncComplete,
}: AuditSyncPanelProps) {
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setPendingCount(readPendingSyncQueue().length);
  }, [auditLogs]);

  async function handleManualSync() {
    setSyncing(true);
    try {
      const result = await flushPendingSyncQueue();
      setPendingCount(result.remainingCount);
      await onSyncComplete();
    } finally {
      setSyncing(false);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Cloud Sync & Audit Trail</h2>
          <p className="text-xs text-slate-500">
            Backend: <span className="font-medium text-slate-700">{cloudBackend}</span> · Offline
            queued items: <span className="font-semibold text-slate-900">{pendingCount}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={handleManualSync}
          disabled={syncing || pendingCount === 0}
          className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {syncing ? "Syncing..." : "Sync Pending Queue"}
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-slate-900">Recent Audit Logs</h3>
        {auditLogs.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">No audit events recorded yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 text-xs">
            {auditLogs.slice(0, 12).map((log) => (
              <li key={log.id} className="flex items-center justify-between gap-2 py-2">
                <div>
                  <span className="font-semibold text-slate-800">{log.action}</span>
                  <span className="ml-2 text-slate-500">by {log.actor}</span>
                  <span className="ml-2 font-mono text-[11px] text-slate-400">
                    ({log.entity_id.slice(0, 8)})
                  </span>
                </div>
                <span className="text-[11px] text-slate-500">
                  {new Date(log.created_at).toLocaleTimeString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
