import ExplainerSection from "@/components/ExplainerSection";

export default function HowItWorksPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">How SafeDevice BD Works</h1>
        <p className="mt-1 text-sm text-ink/70">
          Complete 11-step Bangla explainer with English subtitles and presentation video embed/preview support.
        </p>
      </div>
      <ExplainerSection />
    </div>
  );
}
