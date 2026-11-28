import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const [{ data: profile }, { data: roles }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, phone, created_at").eq("id", user.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
  ]);

  return NextResponse.json({
    id: user.id,
    email: user.email,
    full_name: profile?.full_name ?? "",
    phone: profile?.phone ?? "",
    registered_at: profile?.created_at ?? user.created_at,
    roles: (roles ?? []).map((r) => r.role),
  });
}

export async function PATCH(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { full_name?: unknown; phone?: unknown };
  const full_name = typeof body.full_name === "string" ? body.full_name.trim().slice(0, 100) : "";
  const phone = typeof body.phone === "string" ? body.phone.trim().slice(0, 24) : "";

  if (!full_name) return NextResponse.json({ error: "Full name is required." }, { status: 400 });
  if (phone && !/^[+\d\s-]{8,20}$/.test(phone)) {
    return NextResponse.json({ error: "Enter a valid phone number (e.g. +880 17XX-XXXXXX)." }, { status: 400 });
  }

  const { error } = await supabase
    .from("profiles")
    .update({ full_name, phone: phone || null })
    .eq("id", user.id);

  if (error) return NextResponse.json({ error: "Could not update profile." }, { status: 500 });
  return NextResponse.json({ ok: true, full_name, phone });
}
