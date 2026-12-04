import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const admin = createAdminClient();
  const { data } = await admin.from("user_roles").select("role").eq("user_id", user.id);
  const ok = ((data ?? []) as { role: string }[]).some(
    (r) => r.role === "admin" || r.role === "super_admin"
  );
  return ok ? { user, admin } : null;
}
