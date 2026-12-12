"use client";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations("Common");
  return (
    <main className="mx-auto grid min-h-screen max-w-md content-center gap-6 p-6">
      <h1 className="text-xl font-bold">{t("error")}</h1>
      <Button onClick={reset}>{t("retry")}</Button>
    </main>
  );
}
