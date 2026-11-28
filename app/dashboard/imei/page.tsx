import ImeiChecker from "@/components/ImeiChecker";

export default function ImeiPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-navy">IMEI &amp; Device Verification</h1>
      <p className="mt-1 text-sm text-ink/70">
        Checks reports registered on SafeDevice BD and displays location-aware warnings when an IMEI/serial matches a verified report. Not officially connected to Bangladesh Police or BTRC/NEIR.
      </p>
      <ImeiChecker />
    </div>
  );
}
