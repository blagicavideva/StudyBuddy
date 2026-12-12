import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
export default async function NotFound() {
  const t = await getTranslations("Errors"),
    c = await getTranslations("Common");
  return (
    <section className="mx-auto grid max-w-lg gap-5 p-8">
      <h1 className="text-2xl font-bold">{t("notFound")}</h1>
      <Link href="/dashboard" className="font-semibold text-primary dark:text-green-300">
        {c("back")}
      </Link>
    </section>
  );
}
