import Link from "next/link";

const results = [
  { name: "Reported lost or stolen", text: "A report on this platform matches the IMEI. Do not buy. Contact your nearest police station.", cls: "bg-alert-tint text-alert border-alert" },
  { name: "Potential risk", text: "A pending or partly matching report exists. Ask the seller for proof of ownership first.", cls: "bg-caution-tint text-caution border-caution" },
  { name: "Manual review required", text: "We could not decide automatically. An admin will look at it.", cls: "bg-navy-tint text-navy border-navy" },
  { name: "No matching report found", text: "Nothing registered here matches. This does not mean the phone is safe, only that nobody has reported it to us.", cls: "bg-verified-tint text-verified border-verified" },
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <span className="text-lg font-bold text-navy">SafeService BD</span>
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/login" className="font-semibold text-navy">Log in</Link>
          <Link href="/register" className="btn-primary">Create account</Link>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-5">
        <section className="grid items-center gap-10 py-14 sm:grid-cols-2 sm:py-20">
          <div className="anim-fade-up">
          <h1 className="max-w-2xl text-4xl font-bold leading-tight text-navy sm:text-5xl">Check the phone before you pay for it.</h1>
          <p className="mt-5 max-w-xl text-lg text-ink/80">Enter a second-hand phone’s IMEI and see whether it has been reported lost or stolen on SafeService BD. Owners can register a lost phone with their GD so buyers get warned.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className="btn-primary">Create a free account</Link>
            <Link href="/login" className="btn-ghost">I already have one</Link>
          </div>
          </div>
          <div className="anim-float mx-auto" aria-hidden="true">
            <svg viewBox="0 0 220 300" className="h-72 w-auto">
              <rect x="30" y="10" width="160" height="280" rx="26" fill="#0B2545" />
              <rect x="42" y="30" width="136" height="240" rx="12" fill="#F6F8FB" />
              <text x="110" y="62" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0B2545">IMEI 3541 …</text>
              <rect x="56" y="76" width="108" height="8" rx="4" fill="#E8EEF7" />
              <rect x="56" y="92" width="80" height="8" rx="4" fill="#E8EEF7" />
              <g className="anim-scan"><rect x="46" y="104" width="128" height="4" rx="2" fill="#1F7A4D" opacity=".85" /></g>
              <rect x="56" y="200" width="108" height="46" rx="10" fill="#E3F3EA" />
              <path d="M76 223l9 9 18-20" stroke="#1F7A4D" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <text x="112" y="228" fontSize="10" fontWeight="700" fill="#1F7A4D">Checked</text>
            </svg>
          </div>
        </section>
        <section className="pb-16" aria-labelledby="results-h">
          <h2 id="results-h" className="text-xl font-bold text-navy">What each result means</h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2">
            {results.map((r) => (
              <li key={r.name} className={`rounded-lg border-l-4 p-4 ${r.cls}`}>
                <p className="font-bold">{r.name}</p>
                <p className="mt-1 text-sm text-ink/85">{r.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-2xl text-sm text-ink/70">SafeService BD is not connected to Bangladesh Police, BTRC or any official IMEI database. Results come only from reports registered here. Owner identity is never shown to buyers.</p>
        </section>

        <section className="pb-16" aria-labelledby="how-h">
          <h2 id="how-h" className="text-xl font-bold text-navy">How it works</h2>
          <ol className="mt-5 grid gap-4 sm:grid-cols-3">
            {[["1. Owner reports", "Lost your phone? File a GD, then report the IMEI here with your GD number."], ["2. We screen and review", "An online GD PDF is screened for signs of editing. An admin verifies the report."], ["3. Buyers get warned", "Anyone checking that IMEI sees a warning. Owner details stay private."]].map(([t, d]) => (
              <li key={t} className="rounded-lg border border-navy/15 bg-white p-5"><p className="font-bold text-navy">{t}</p><p className="mt-2 text-sm text-ink/75">{d}</p></li>
            ))}
          </ol>
        </section>
        <section className="pb-20" aria-labelledby="feat-h">
          <h2 id="feat-h" className="text-xl font-bold text-navy">What you can do</h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2">
            {[["IMEI checker", "Valid-IMEI check, secure matching, four clear results and your own check history."], ["GD document screening", "Online GD PDFs from gd.police.gov.bd are checked for edits, cover-up boxes, odd fonts and date problems. Offline GD is coming later."], ["Report tracking", "Follow a report from submitted to verified to recovered."], ["Admin review", "Every report is reviewed by a person. Suspicious activity is flagged, never treated as proof."]].map(([t, d]) => (
              <li key={t} className="rounded-lg bg-navy-tint p-5"><p className="font-bold text-navy">{t}</p><p className="mt-1 text-sm text-ink/80">{d}</p></li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
