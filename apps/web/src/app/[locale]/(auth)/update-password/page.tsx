import { getTranslations } from "next-intl/server";
import { AuthForm } from "@/features/auth/auth-form";
import { requireUser } from "@/features/auth/require-user";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  await requireUser(locale);
  const t = await getTranslations("Auth");
  return (
    <>
      <h1 className="mb-8 text-3xl font-bold tracking-tight">{t("updatePassword")}</h1>
      <AuthForm mode="updatePassword" />
    </>
  );
}
