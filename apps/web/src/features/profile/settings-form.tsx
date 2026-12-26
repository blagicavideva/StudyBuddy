"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { saveLocale } from "./actions";
export function SettingsForm() {
  const locale = useLocale(),
    t = useTranslations("Settings"),
    n = useTranslations("Nav"),
    c = useTranslations("Common");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(false);
  return (
    <div className="grid gap-5">
      <section className="rounded-2xl border bg-card p-6">
        <label htmlFor="locale" className="font-semibold">
          {t("language")}
        </label>
        <p className="mb-4 mt-2 text-sm text-muted-foreground">{t("languageHelp")}</p>
        <select
          id="locale"
          className="select max-w-xs"
          value={locale}
          disabled={busy}
          onChange={async (e) => {
            const next = e.target.value as "sl" | "en";
            setBusy(true);
            setError(false);
            try {
              const result = await saveLocale(next);
              if (result.error) throw new Error("Unable to save language");
              // The locale layout owns the document and theme initialization script.
              // Load the new document so that script runs during HTML parsing.
              const url = new URL(window.location.href);
              url.pathname = url.pathname.replace(/^\/(sl|en)(?=\/|$)/, `/${next}`);
              window.location.replace(url.toString());
            } catch {
              setError(true);
              setBusy(false);
            }
          }}
        >
          <option value="sl">{n("sl")}</option>
          <option value="en">{n("en")}</option>
        </select>
        {error && (
          <p role="alert" className="mt-3 text-destructive">
            {c("error")}
          </p>
        )}
      </section>
      <section className="flex items-center justify-between gap-5 rounded-2xl border bg-card p-6">
        <div>
          <h2 className="font-semibold">{t("appearance")}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{t("appearanceHelp")}</p>
        </div>
        <ThemeToggle />
      </section>
    </div>
  );
}
