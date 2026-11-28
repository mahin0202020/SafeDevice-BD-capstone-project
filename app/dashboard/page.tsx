import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import CountUp from "@/components/CountUp";
import ExplainerSection from "@/components/ExplainerSection";

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const head = (t: string) => supabase.from(t).select("id", { count: "exact", head: true });
  const [{ data: profile }, { data: roles }, searches, reports, open, unread, { data: notes }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user!.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user!.id),
    head("imei_search_logs").eq("user_id", user!.id),
    head("lost_reports").eq("reporter_id", user!.id),
    head("lost_reports").eq("reporter_id", user!.id).in("status", ["pending", "under_review"]),
    head("notifications").eq("user_id", user!.id).eq("read", false),
    supabase.from("notifications").select("id, title, body, created_at").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(5),
  ]);

  const cards = [
    ["Your IMEI Checks", searches.count ?? 0],
    ["Reports Filed", reports.count ?? 0],
    ["Under Review", open.count ?? 0],
    ["Unread Alerts", unread.count ?? 0],
  ] as const;

  const actions = [
    ["/dashboard/imei", "Check IMEI / Serial", "Verify a second-hand phone or laptop & see location-based warnings"],
    ["/dashboard/report", "Report Lost / Stolen Device", "Submit IMEI/serial, incident area, and Online GD PDF"],
    ["/dashboard/gd", "AI GD Document Screening", "Extract Bangladesh Police Online GD fields & screen tampering signals"],
    ["/dashboard/transfers", "Ownership Transfer", "Record mutual seller–buyer consent with admin verification"],
    ["/dashboard/help", "Victim Help Center (BD)", "Online GD portal (gd.police.gov.bd), GD vs Case, evidence checklist"],
    ["/dashboard/demo", "Load Capstone Demo Data", "Seed Tongi, Uttara, Mirpur & Dhanmondi synthetic scenarios"],
  ];

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-navy">Welcome{profile?.full_name ? `, ${profile.full_name}` : ""}</h1>
        <p className="mt-1 text-sm text-ink/70">
          {user!.email} · Role: <strong className="capitalize">{roles?.map((r) => r.role).join(", ") || "user"}</strong>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map(([label, n], i) => (
          <div key={label} className="anim-fade-up rounded-lg border border-navy/15 bg-white p-4" style={{ animationDelay: `${i * 70}ms` }}>
            <p className="text-3xl font-bold text-navy"><CountUp value={n} /></p>
            <p className="mt-1 text-xs text-ink/70">{label}</p>
          </div>
        ))}
      </div>

      <div>
        <h2 className="text-lg font-bold text-navy">Quick Actions</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {actions.map(([href, t, d], i) => (
            <Link
              key={href}
              href={href}
              className="anim-fade-up rounded-lg border border-navy/15 bg-white p-4 transition hover:-translate-y-0.5 hover:border-navy hover:shadow-md"
              style={{ animationDelay: `${200 + i * 60}ms` }}
            >
              <p className="font-semibold text-navy">{t}</p>
              <p className="mt-1 text-xs text-ink/70">{d}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Required post-login section: "How SafeDevice BD Works" */}
      <ExplainerSection compact />

      <div>
        <h2 className="text-lg font-bold text-navy">Recent Notifications</h2>
        {(notes ?? []).length === 0 ? (
          <p className="mt-2 text-sm text-ink/60">No notifications yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-navy/10 rounded-lg border border-navy/15 bg-white">
            {notes!.map((n) => (
              <li key={n.id} className="px-4 py-3 text-sm">
                <p className="font-semibold text-navy">{n.title}</p>
                <p className="text-ink/75">{n.body}</p>
                <time className="text-xs text-ink/50">{new Date(n.created_at).toLocaleString("en-GB")}</time>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
