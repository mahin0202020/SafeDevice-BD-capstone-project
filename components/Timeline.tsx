import type { ReportStatus } from "@/lib/status";

export default function Timeline({ status }: { status: ReportStatus }) {
  const rejected = status === "rejected";
  const steps = ["Submitted", "Under review", rejected ? "Rejected" : "Verified", "Recovered"];
  const reached = { pending: 0, under_review: 1, verified: 2, rejected: 2, recovered: 3 }[status];
  return (
    <ol className="flex items-center gap-1 text-xs" aria-label="Report progress">
      {steps.map((s, i) => {
        const on = i <= reached;
        const bad = rejected && i === 2;
        return (
          <li key={s} className="flex flex-1 items-center gap-1">
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${bad ? "bg-alert" : on ? "bg-verified" : "bg-navy/20"}`}>{on ? "✓" : i + 1}</span>
            <span className={on ? "font-semibold text-ink" : "text-ink/50"}>{s}</span>
            {i < steps.length - 1 && <span className={`h-px flex-1 ${i < reached ? "bg-verified" : "bg-navy/20"}`} />}
          </li>
        );
      })}
    </ol>
  );
}
