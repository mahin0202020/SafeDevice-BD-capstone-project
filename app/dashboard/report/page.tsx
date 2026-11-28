import ReportForm from "@/components/ReportForm";

export default function ReportPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-navy">Report a Lost or Stolen Device</h1>
      <p className="mt-1 text-sm text-ink/70">
        Supports mobile phones, laptops, tablets, and other electronics. File an Online GD at{" "}
        <a href="https://gd.police.gov.bd/" target="_blank" rel="noreferrer" className="font-semibold text-navy underline">
          gd.police.gov.bd
        </a>{" "}
        first, then submit your report here for admin verification.
      </p>
      <ReportForm />
    </div>
  );
}
