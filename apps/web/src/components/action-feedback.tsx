"use client";
import { useTranslations } from "next-intl";
export function ActionFeedback({ error, success }: { error?: string; success?: boolean }) {
  const t = useTranslations("Errors"),
    p = useTranslations("Common");
  if (error)
    return (
      <p role="alert" className="mt-3 text-sm text-destructive">
        {t(error)}
      </p>
    );
  if (success)
    return (
      <p role="status" className="mt-3 text-sm text-primary dark:text-green-300">
        {p("saved")}
      </p>
    );
  return null;
}
