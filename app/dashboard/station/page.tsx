import NearbyPolice from "@/components/NearbyPolice";

export default function StationsPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-navy">Police station finder</h1>
      <p className="mt-1 text-sm text-ink/70">Find the nearest police stations to file a GD or report a phone you were offered.</p>
      <NearbyPolice heading="Stations near you" />
    </div>
  );
}
