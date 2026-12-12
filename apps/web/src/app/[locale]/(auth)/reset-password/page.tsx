import { getTranslations } from "next-intl/server";
import { AuthForm } from "@/features/auth/auth-form";
export default async function Page() {
  const t = await getTranslations("Auth");
  return (
    <>
      <h1 className="mb-8 text-3xl font-bold tracking-tight">{t("reset")}</h1>
      <AuthForm mode="reset" />
    </>
  );
}
