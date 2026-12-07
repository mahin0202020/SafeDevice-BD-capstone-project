import ReportForm from "@/components/ReportForm";
import { createClient } from "@/lib/supabase/server";

export default async function ReportPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("police_stations").select("id, name, district").order("district").order("name");
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-navy">Report a lost or stolen phone</h1>
      <p className="mt-1 text-sm text-ink/70">File this after you have a GD. Once an admin verifies it, buyers checking this IMEI are warned.</p>
      <ReportForm stations={(data ?? []) as { id: string; name: string; district: string }[]} />
    </div>
  );
}
