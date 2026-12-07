import Link from "next/link";
import DemoSeedPanel from "@/components/DemoSeedPanel";

export default function DemoPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-navy">Project demo setup</h1>
      <p className="mt-1 text-sm text-ink/70">Prepare sample records, then demonstrate the lost-report and IMEI lookup workflow.</p>
      <DemoSeedPanel />
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link href="/dashboard/imei" className="rounded-lg border border-navy/15 bg-white p-4 hover:border-navy">
          <strong className="text-navy">Open IMEI checker →</strong>
          <p className="mt-1 text-sm text-ink/70">Test verified, pending and no-match results.</p>
        </Link>
        <Link href="/dashboard/report" className="rounded-lg border border-navy/15 bg-white p-4 hover:border-navy">
          <strong className="text-navy">Open lost/stolen report →</strong>
          <p className="mt-1 text-sm text-ink/70">Show the report submission form and GD PDF screening flow.</p>
        </Link>
      </div>
    </div>
  );
}
