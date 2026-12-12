import { getTranslations } from "next-intl/server";
import { Brand } from "@/components/layout/brand";
import { AppNav } from "@/components/layout/app-nav";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { requireUser } from "@/features/auth/require-user";
import { logout } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { UserRound, Settings } from "lucide-react";
import { Link } from "@/i18n/navigation";
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const { user } = await requireUser(locale);
  const t = await getTranslations("Common"),
    n = await getTranslations("Nav");
  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only z-50 bg-card p-4 focus:not-sr-only focus:fixed">
        {t("skip")}
      </a>
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r bg-card p-6 lg:flex">
        <Brand />
        <div className="mt-12">
          <AppNav />
        </div>
        <div className="mt-auto rounded-2xl bg-secondary p-4">
          <p className="text-sm font-semibold">{t("tagline")}</p>
          <p className="mt-2 truncate text-xs text-muted-foreground">{user.email}</p>
          <form action={logout} className="mt-4">
            <Button variant="outline" className="w-full">
              {n("logout")}
            </Button>
          </form>
        </div>
      </aside>
      <div className="lg:pl-64">
        <header className="flex h-20 items-center justify-between border-b bg-card/80 px-5 sm:px-10">
          <div className="lg:hidden">
            <Brand />
          </div>
          <span className="hidden text-sm font-medium text-muted-foreground lg:block">
            {t("tagline")}
          </span>
          <div className="flex items-center gap-2">
            <Link
              href="/profile"
              aria-label={n("profile")}
              title={n("profile")}
              className="flex size-9 items-center justify-center rounded-xl border"
            >
              <UserRound className="size-4" aria-hidden />
            </Link>
            <Link
              href="/settings"
              aria-label={n("settings")}
              title={n("settings")}
              className="flex size-9 items-center justify-center rounded-xl border"
            >
              <Settings className="size-4" aria-hidden />
            </Link>
            <ThemeToggle />
          </div>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-5 py-8 pb-28 sm:px-10 lg:pb-10">
          {children}
        </main>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card px-2 pb-[env(safe-area-inset-bottom)] lg:hidden">
        <AppNav mobile />
      </div>
    </div>
  );
}
