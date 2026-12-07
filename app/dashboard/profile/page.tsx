import { createClient } from "@/lib/supabase/server";
import ProfileForm from "@/components/ProfileForm";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [{ data: profile }, { data: roles }] = await Promise.all([
    supabase.from("profiles").select("full_name, phone, created_at").eq("id", user!.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user!.id),
  ]);

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-navy">My Profile</h1>
      <p className="mt-1 text-sm text-ink/70">
        Manage your SafeDevice BD identity details. Your personal contact information is never shown publicly to second-hand buyers.
      </p>
      <ProfileForm
        id={user!.id}
        email={user!.email ?? ""}
        fullName={profile?.full_name ?? ""}
        phone={profile?.phone ?? ""}
        registeredAt={profile?.created_at ?? user!.created_at}
        roles={(roles ?? []).map((r) => r.role)}
      />
    </div>
  );
}
