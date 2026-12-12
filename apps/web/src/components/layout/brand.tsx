import { BookOpen } from "lucide-react";
import { getTranslations } from "next-intl/server";
export async function Brand() {
  const t = await getTranslations("Common");
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-white">
        <BookOpen className="size-5" aria-hidden />
      </span>
      <span className="text-xl font-bold tracking-tight">{t("brand")}</span>
    </div>
  );
}
