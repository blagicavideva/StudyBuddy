import { getTranslations } from "next-intl/server";
import { AuthForm } from "@/features/auth/auth-form";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const t = await getTranslations("Auth");
  const { error, next } = await searchParams;
  return (
    <>
      <h1 className="mb-8 text-3xl font-bold tracking-tight">{t("login")}</h1>
      <AuthForm
        mode="login"
        initialError={error === "invalidLink" ? error : undefined}
        nextPath={next}
      />
    </>
  );
}
