import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";
export async function GET(request: NextRequest) {
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100";
  const code = request.nextUrl.searchParams.get("code");
  const locale = request.nextUrl.searchParams.get("locale") === "en" ? "en" : "sl";
  const recovery = request.nextUrl.searchParams.get("recovery") === "1";
  const supabase = await createClient();
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error)
      return NextResponse.redirect(
        new URL(
          `/${locale}${recovery ? "/update-password" : safeNext(request.nextUrl.searchParams.get("next"))}`,
          origin,
        ),
      );
  }
  return NextResponse.redirect(new URL(`/${locale}/login?error=invalidLink`, origin));
}
