import TransferPanel from "@/components/TransferPanel";

export default function TransfersPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-navy">Device Ownership Transfer</h1>
      <p className="mt-1 text-sm text-ink/70">
        Record a transparent handoff when selling or transferring a used phone or laptop. Requires seller consent, buyer acceptance, and SafeDevice BD admin review.
      </p>
      <TransferPanel />
    </div>
  );
}
