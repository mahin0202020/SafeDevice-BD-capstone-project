import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import CountUp from "@/components/CountUp";

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const head = (t: string) => supabase.from(t).select("id", { count: "exact", head: true });
  const [{ data: profile }, { data: roles }, searches, reports, open, unread, { data: notes }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user!.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user!.id),
    head("imei_search_logs"), head("lost_reports"),
    head("lost_reports").in("status", ["pending", "under_review"]),
    head("notifications").eq("read", false),
    supabase.from("notifications").select("id, title, body, created_at").order("created_at", { ascending: false }).limit(5),
  ]);
  const cards = [["IMEI checks", searches.count ?? 0], ["Reports filed", reports.count ?? 0], ["Waiting for review", open.count ?? 0], ["Unread notifications", unread.count ?? 0]] as const;
  const actions = [["/dashboard/imei", "Check a phone’s IMEI", "Before you buy a second-hand phone"], ["/dashboard/risk", "Risk map", "Which areas lose the most phones"], ["/dashboard/report", "Report a lost phone", "After you have filed a GD"], ["/dashboard/reports", "My reports", "Track status and mark recovered"], ["/dashboard/gd", "Screen an online GD", "Look for signs of editing"]];
  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-navy">Welcome{profile?.full_name ? `, ${profile.full_name}` : ""}</h1>
      <p className="mt-1 text-sm text-ink/70">{user!.email} · role: {roles?.map((r) => r.role).join(", ") || "user"}</p>
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map(([label, n], i) => <div key={label} className="anim-fade-up rounded-lg border border-navy/15 bg-white p-4" style={{ animationDelay: `${i * 80}ms` }}><p className="text-3xl font-bold text-navy"><CountUp value={n} /></p><p className="mt-1 text-xs text-ink/70">{label}</p></div>)}
      </div>
      <h2 className="mt-10 text-lg font-bold text-navy">What do you want to do?</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {actions.map(([href, t, d], i) => <Link key={href} href={href} className="anim-fade-up rounded-lg border border-navy/15 bg-white p-4 transition hover:-translate-y-0.5 hover:border-navy hover:shadow-md" style={{ animationDelay: `${300 + i * 80}ms` }}><p className="font-semibold text-navy">{t}</p><p className="mt-0.5 text-sm text-ink/70">{d}</p></Link>)}
      </div>
      <h2 className="mt-10 text-lg font-bold text-navy">Recent notifications</h2>
      {(notes ?? []).length === 0 ? <p className="mt-2 text-sm text-ink/60">Nothing yet.</p> : (
        <ul className="mt-3 divide-y divide-navy/10 rounded-lg border border-navy/15 bg-white">
          {notes!.map((n) => <li key={n.id} className="px-4 py-3 text-sm"><p className="font-semibold">{n.title}</p><p className="text-ink/75">{n.body}</p><time className="text-xs text-ink/50">{new Date(n.created_at).toLocaleString("en-GB")}</time></li>)}
        </ul>
      )}
    </div>
  );
}
