import createMiddleware from "next-intl/middleware";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
const intl = createMiddleware(routing);
export async function proxy(request: NextRequest) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return intl(request);
  const refreshed: { name: string; value: string; options: CookieOptions }[] = [];
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (values) =>
          values.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            refreshed.push({ name, value, options });
          }),
      },
    },
  );
  await supabase.auth.getUser();
  const savedLocale = request.cookies.get("NEXT_LOCALE")?.value;
  const hasPrefix = /^\/(sl|en)(\/|$)/.test(request.nextUrl.pathname);
  const target = request.nextUrl.clone();
  target.pathname = `/${savedLocale}${request.nextUrl.pathname}`;
  const response =
    !hasPrefix && (savedLocale === "sl" || savedLocale === "en")
      ? NextResponse.redirect(target)
      : intl(request);
  refreshed.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = { matcher: ["/((?!api|auth|_next|.*\\..*).*)"] };
