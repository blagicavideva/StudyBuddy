import { getTranslations } from "next-intl/server";
import { Brand } from "@/components/layout/brand";
import { ThemeToggle } from "@/components/layout/theme-toggle";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("Auth");
  const n = await getTranslations("Nav");
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-primary p-14 text-white lg:flex">
        <Brand />
        <div>
          <div className="mb-10 flex gap-3" aria-hidden>
            <span className="size-16 rounded-full bg-white/15" />
            <span className="size-16 rounded-2xl bg-white/25" />
            <span className="size-16 rotate-12 rounded-2xl border-2 border-white/30" />
          </div>
          <p className="max-w-lg text-6xl font-bold leading-tight tracking-tight">{t("welcome")}</p>
          <p className="mt-6 max-w-md text-xl leading-relaxed text-white/80">{t("intro")}</p>
        </div>
        <p className="text-sm text-white/70">
          {n("sl")} · {n("en")}
        </p>
      </aside>
      <section className="flex min-w-0 flex-col p-6 sm:p-10">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="lg:hidden">
            <Brand />
          </div>
          {/* Locale changes require a new document for theme initialization. */}
          {/* eslint-disable @next/next/no-html-link-for-pages */}
          <div className="ml-auto flex items-center gap-3">
            <a href="/sl/login" className="text-sm font-semibold">
              {n("sl")}
            </a>
            <a href="/en/login" className="text-sm font-semibold">
              {n("en")}
            </a>
            <ThemeToggle />
          </div>
          {/* eslint-enable @next/next/no-html-link-for-pages */}
        </header>
        <div className="mx-auto my-auto w-full max-w-sm py-12">{children}</div>
      </section>
    </main>
  );
}
