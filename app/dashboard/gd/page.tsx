import GdScreener from "@/components/GdScreener";

export default function GdPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-navy">AI GD Document Screening</h1>
      <p className="mt-1 text-sm text-ink/70">
        Upload a Bangladesh Police <strong>Online GD PDF</strong> printed from{" "}
        <a href="https://gd.police.gov.bd/" target="_blank" rel="noreferrer" className="font-semibold text-navy underline">
          gd.police.gov.bd
        </a>
        . The screening workflow extracts GD fields, checks metadata/font/QR tampering signals, redacts personal PII, and flags items for manual admin review. Automated screening never declares a GD officially genuine or fake.
      </p>
      <GdScreener />
    </div>
  );
}
