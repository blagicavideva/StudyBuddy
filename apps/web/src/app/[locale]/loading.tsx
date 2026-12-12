import { useTranslations } from "next-intl";

export default function Loading() {
  const t = useTranslations("Common");
  return (
    <div role="status" className="mx-auto grid max-w-3xl gap-5 p-8">
      <span className="sr-only">{t("loading")}</span>
      <div
        aria-hidden
        className="h-10 w-2/3 animate-pulse rounded-xl bg-secondary motion-reduce:animate-none"
      />
      <div
        aria-hidden
        className="h-48 animate-pulse rounded-3xl bg-secondary motion-reduce:animate-none"
      />
    </div>
  );
}
