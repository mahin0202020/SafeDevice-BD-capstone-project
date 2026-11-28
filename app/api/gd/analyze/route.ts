import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isValidImei } from "@/lib/imei";
import { screenGd } from "@/lib/gd";

export const dynamic = "force-dynamic";
const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a PDF file." }, { status: 400 });
  if (file.size === 0 || file.size > MAX_BYTES) {
    return NextResponse.json({ error: "The file must be a PDF up to 4 MB." }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (String.fromCharCode(...bytes.slice(0, 4)) !== "%PDF") {
    return NextResponse.json(
      { error: "Only PDF files are supported for automated screening. Scanned images require manual admin review." },
      { status: 400 }
    );
  }

  const imei = String(form?.get("expected_imei") ?? "").replace(/[\s-]/g, "");
  if (imei && !isValidImei(imei)) {
    return NextResponse.json({ error: "The IMEI you entered is not valid." }, { status: 400 });
  }

  const summary = await screenGd(bytes, imei);
  return NextResponse.json(summary);
}
