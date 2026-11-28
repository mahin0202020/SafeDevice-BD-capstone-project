import Link from "next/link";

export default function VictimHelpCenter() {
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">Victim Help Center — Bangladesh (সহায়তা কেন্দ্র)</h1>
        <p className="mt-1 text-sm text-ink/70">
          Practical step-by-step guidance for filing a Bangladesh Police Online GD, preparing evidence, and protecting your stolen or lost device.
        </p>
      </div>

      {/* Mandatory Disclaimer */}
      <div className="rounded-lg border border-caution/40 bg-caution-tint p-4 text-xs text-caution">
        <strong>Official Information Disclaimer:</strong> Hotline numbers, legal procedures, and official police portal workflows can change. Always verify emergency numbers, legal requirements, and police instructions directly through official Bangladesh Police channels. SafeDevice BD provides educational guidance and does not offer legal advice.
      </div>

      {/* Official Online GD Portal Card */}
      <section className="rounded-xl border border-navy/20 bg-navy p-5 text-white">
        <p className="text-xs font-bold uppercase tracking-wider text-verified-tint">Official Portal</p>
        <h2 className="mt-1 text-xl font-bold">Bangladesh Police Online GD Portal</h2>
        <p className="mt-1 text-sm text-white/85">
          File your General Diary (সাধারণ ডায়েরি) online for lost mobile phones, SIM cards, laptops, or documents from anywhere in Bangladesh.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a
            href="https://gd.police.gov.bd/"
            target="_blank"
            rel="noreferrer"
            className="btn bg-white text-navy hover:bg-navy-tint"
          >
            Open https://gd.police.gov.bd/ ↗
          </a>
          <Link href="/dashboard/report" className="btn border border-white/30 text-white hover:bg-white/10">
            Already have a GD? Report on SafeDevice BD →
          </Link>
        </div>
      </section>

      {/* Step-by-step Lost Phone Reporting Guide */}
      <section className="rounded-xl border border-navy/15 bg-white p-5">
        <h2 className="text-lg font-bold text-navy">1. Lost Phone Reporting Guide (ধাপে ধাপে করণীয়)</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink/85">
          <li><strong>Lock &amp; locate immediately:</strong> Use Google Find My Device (Android) or Apple Find My (iPhone) to lock the screen and protect mobile banking apps (bKash, Nagad, Rocket, bank apps).</li>
          <li><strong>Block your SIM card:</strong> Call your mobile operator (Grameenphone, Robi, Banglalink, Teletalk) immediately to temporarily block the SIM and prevent OTP theft.</li>
          <li><strong>Collect IMEI &amp; proof:</strong> Locate the 15-digit IMEI from the original phone box, purchase invoice, or Google/Apple account dashboard.</li>
          <li><strong>File an Online GD:</strong> Visit <a href="https://gd.police.gov.bd/" target="_blank" rel="noreferrer" className="font-semibold text-navy underline">gd.police.gov.bd</a> (or visit the nearest police station where the incident occurred), fill out your NID and device details, and print/save the approved Online GD PDF.</li>
          <li><strong>Register on SafeDevice BD:</strong> Upload the GD details and IMEI under <Link href="/dashboard/report" className="font-semibold text-navy underline">Report Lost Device</Link> so prospective buyers in Tongi, Uttara, Mirpur, or nationwide receive a warning once verified.</li>
        </ol>
      </section>

      {/* GD vs Criminal Case (FIR) */}
      <section className="rounded-xl border border-navy/15 bg-white p-5">
        <h2 className="text-lg font-bold text-navy">2. General Diary (GD) vs. Criminal Case (FIR / মামলা)</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-navy/15 bg-paper text-xs uppercase text-navy">
                <th className="p-2.5">Aspect</th>
                <th className="p-2.5">General Diary (GD / সাধারণ ডায়েরি)</th>
                <th className="p-2.5">Criminal Case (FIR / এজাহার)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10 text-ink/85">
              <tr>
                <td className="p-2.5 font-semibold">When to use</td>
                <td className="p-2.5">Accidental loss (হারানো), misplaced phone/laptop, SIM loss, or non-cognizable incident record.</td>
                <td className="p-2.5">Active theft, snatching (ছিনতাই), robbery, mugging, assault, or extortion involving a cognizable offense.</td>
              </tr>
              <tr>
                <td className="p-2.5 font-semibold">How to file</td>
                <td className="p-2.5">Online at gd.police.gov.bd or in person at the local Thana.</td>
                <td className="p-2.5">In person at the police station (Thana) having jurisdiction over the crime scene.</td>
              </tr>
              <tr>
                <td className="p-2.5 font-semibold">Legal purpose</td>
                <td className="p-2.5">Creates an official record to protect you from misuse of your device/SIM and aids IMEI tracking requests.</td>
                <td className="p-2.5">Initiates a formal criminal investigation and court prosecution under Bangladesh law.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Evidence Checklist & Emergency Contacts */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-navy/15 bg-white p-5">
          <h2 className="text-base font-bold text-navy">3. Evidence Checklist (প্রয়োজনীয় কাগজপত্র)</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink/85">
            <li>✓ 15-digit IMEI (both SIM slots if dual-SIM) or laptop Serial Number</li>
            <li>✓ Original device box / barcode sticker photo</li>
            <li>✓ Purchase cash memo / digital invoice</li>
            <li>✓ National ID (NID) number of the applicant</li>
            <li>✓ Registered SIM numbers used inside the lost phone</li>
            <li>✓ Exact date, time window, and area/landmark of incident</li>
            <li>✓ Printed Online GD PDF (for SafeDevice BD screening)</li>
          </ul>
        </section>

        <section className="rounded-xl border border-navy/15 bg-white p-5">
          <h2 className="text-base font-bold text-navy">4. Emergency &amp; Recovery Assistance</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-ink/85">
            <li><strong>National Emergency Service (Bangladesh):</strong> <span className="font-mono font-bold text-alert">999</span> (24/7 Police, Fire, Ambulance — verify availability via official sources)</li>
            <li><strong>Government Info &amp; Services:</strong> <span className="font-mono font-bold text-navy">333</span></li>
            <li><strong>Online GD Portal:</strong> <a href="https://gd.police.gov.bd/" target="_blank" rel="noreferrer" className="text-navy underline">gd.police.gov.bd</a></li>
            <li><strong>Nearest Police Station:</strong> <Link href="/dashboard/stations" className="font-semibold text-navy underline">Open Interactive Police Station Map →</Link></li>
          </ul>
          <div className="mt-4 rounded-lg bg-paper p-3 text-xs text-ink/75">
            <strong>Recovery Steps:</strong> Once police recover your device or you receive it back, bring your NID, original box, and GD copy to the station, then mark the device as <strong>Recovered</strong> under <Link href="/dashboard/reports" className="font-semibold text-navy underline">My Reports</Link>.
          </div>
        </section>
      </div>
    </div>
  );
}
