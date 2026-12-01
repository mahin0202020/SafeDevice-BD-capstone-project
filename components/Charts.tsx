import type { CSSProperties } from "react";

export type Seg = { label: string; value: number; color: string };

export function Donut({ data, title }: { data: Seg[]; title: string }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  const C = 251.3;
  let acc = 0;
  return (
    <figure className="flex items-center gap-5" aria-label={title}>
      <svg viewBox="0 0 100 100" className="h-32 w-32 shrink-0 -rotate-90" role="img" aria-label={`${title}: ${total} total`}>
        <circle cx="50" cy="50" r="40" fill="none" stroke="#E8EEF7" strokeWidth="14" />
        {total > 0 && data.filter((d) => d.value > 0).map((d) => {
          const len = (d.value / total) * C;
          const el = <circle key={d.label} cx="50" cy="50" r="40" fill="none" stroke={d.color} strokeWidth="14" className="seg" style={{ "--len": len, strokeDashoffset: -acc } as CSSProperties} />;
          acc += len;
          return el;
        })}
      </svg>
      <figcaption>
        <p className="text-3xl font-bold text-navy">{total}</p>
        <ul className="mt-1 space-y-0.5 text-xs text-ink/75">
          {data.map((d) => <li key={d.label}><span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: d.color }} />{d.label}: {d.value}</li>)}
        </ul>
      </figcaption>
    </figure>
  );
}

export type Day = { label: string; flagged: number; clear: number };
export function DayBars({ days }: { days: Day[] }) {
  const max = Math.max(1, ...days.map((d) => d.flagged + d.clear));
  return (
    <div>
      <div className="flex h-36 items-end gap-2" role="img" aria-label="IMEI checks in the last 7 days">
        {days.map((d, i) => (
          <div key={d.label} className="flex flex-1 flex-col justify-end" title={`${d.label}: ${d.flagged} flagged, ${d.clear} clear`}>
            <div className="bar-grow flex flex-col-reverse overflow-hidden rounded-t" style={{ height: `${((d.flagged + d.clear) / max) * 100}%`, animationDelay: `${i * 70}ms` }}>
              <div className="bg-verified" style={{ flexGrow: d.clear }} />
              <div className="bg-alert" style={{ flexGrow: d.flagged }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-2 text-[10px] text-ink/60">{days.map((d) => <span key={d.label} className="flex-1 text-center">{d.label}</span>)}</div>
      <p className="mt-2 text-xs text-ink/70"><span className="mr-1 inline-block h-2 w-2 rounded-full bg-alert" />flagged <span className="ml-3 mr-1 inline-block h-2 w-2 rounded-full bg-verified" />no match</p>
    </div>
  );
}
