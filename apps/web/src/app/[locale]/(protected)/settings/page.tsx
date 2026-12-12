import { getTranslations } from "next-intl/server";
import { SettingsForm } from "@/features/profile/settings-form";
import { logout } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
export default async function Page() {
  const t = await getTranslations("Settings"),
    n = await getTranslations("Nav");
  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <p className="mb-8 mt-2 text-muted-foreground">{t("description")}</p>
      <SettingsForm />
      <section className="mt-5 rounded-2xl border bg-card p-6">
        <h2 className="font-semibold">{t("account")}</h2>
        <p className="mb-4 mt-2 text-sm text-muted-foreground">{t("accountHelp")}</p>
        <form action={logout}>
          <Button variant="outline">{n("logout")}</Button>
        </form>
      </section>
    </div>
  );
}
