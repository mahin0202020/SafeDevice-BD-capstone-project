import Link from "next/link";

const results = [
  {
    name: "Lost / Stolen Device Reported",
    text: "A verified report on SafeDevice BD matches this IMEI/serial, including its reported area (e.g., Tongi, Gazipur). Do not buy. Contact the nearest police station.",
    cls: "bg-alert-tint text-alert border-alert",
  },
  {
    name: "Under Verification / Suspicious Report",
    text: "A matching report is pending admin review or its GD document triggered automated screening flags. Hold off on buying until verified.",
    cls: "bg-caution-tint text-caution border-caution",
  },
  {
    name: "Recovered Device",
    text: "The device had a previous lost/stolen report that the owner marked as recovered. Always confirm legitimate seller proof.",
    cls: "bg-navy-tint text-navy border-navy",
  },
  {
    name: "No Report Found",
    text: "No report exists in SafeDevice BD's database. This does NOT mean the device is officially clean or cleared by Bangladesh Police/BTRC/NEIR.",
    cls: "bg-verified-tint text-verified border-verified",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <span className="text-lg font-bold text-navy">SafeDevice BD</span>
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/login" className="font-semibold text-navy">Log in</Link>
          <Link href="/register" className="btn-primary">Create account</Link>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-5">
        <section className="grid items-center gap-10 py-14 sm:grid-cols-2 sm:py-20">
          <div className="anim-fade-up">
            <p className="mb-2 inline-block rounded-full bg-navy-tint px-3 py-1 text-xs font-bold text-navy">
              AI-Assisted Lost &amp; Stolen Device Verification · Bangladesh
            </p>
            <h1 className="max-w-2xl text-4xl font-bold leading-tight text-navy sm:text-5xl">
              Check the device before you pay for it.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-ink/80">
              Verify second-hand phones, laptops, and tablets using IMEI or serial lookup, location-aware lost device alerts, AI-assisted Bangladesh Police Online GD screening, and ownership transfer tracking.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="btn-primary">Create a free account</Link>
              <Link href="/login" className="btn-ghost">Log in to verify IMEI</Link>
            </div>
            <p className="mt-3 text-xs text-ink/60">
              Mandatory authentication protects every IMEI lookup and prevents misuse.
            </p>
          </div>
          <div className="anim-float mx-auto" aria-hidden="true">
            <svg viewBox="0 0 220 300" className="h-72 w-auto">
              <rect x="30" y="10" width="160" height="280" rx="26" fill="#0B2545" />
              <rect x="42" y="30" width="136" height="240" rx="12" fill="#F6F8FB" />
              <text x="110" y="62" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0B2545">IMEI 3567 …</text>
              <rect x="56" y="76" width="108" height="8" rx="4" fill="#E8EEF7" />
              <rect x="56" y="92" width="80" height="8" rx="4" fill="#E8EEF7" />
              <g className="anim-scan"><rect x="46" y="104" width="128" height="4" rx="2" fill="#1F7A4D" opacity=".85" /></g>
              <rect x="56" y="200" width="108" height="46" rx="10" fill="#E3F3EA" />
              <path d="M76 223l9 9 18-20" stroke="#1F7A4D" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <text x="112" y="228" fontSize="10" fontWeight="700" fill="#1F7A4D">Verified</text>
            </svg>
          </div>
        </section>

        <section className="pb-16" aria-labelledby="results-h">
          <h2 id="results-h" className="text-xl font-bold text-navy">What each verification result means</h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2">
            {results.map((r) => (
              <li key={r.name} className={`rounded-lg border-l-4 p-4 ${r.cls}`}>
                <p className="font-bold">{r.name}</p>
                <p className="mt-1 text-sm text-ink/85">{r.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-2xl text-sm text-ink/70">
            SafeDevice BD is an independent university capstone platform and is NOT officially integrated with Bangladesh Police, BTRC, or NEIR. Owner personal identity and raw GD PDFs are never shown publicly.
          </p>
        </section>
      </main>
    </div>
  );
}
