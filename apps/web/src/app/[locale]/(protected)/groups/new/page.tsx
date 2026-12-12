import { getTranslations } from "next-intl/server";
import { requireUser } from "@/features/auth/require-user";
import { GroupForm } from "@/features/groups/group-form";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { supabase } = await requireUser(locale);
  const { data } = await supabase.from("subjects").select("*");
  const t = await getTranslations("Groups");
  return (
    <>
      <h1 className="mb-8 text-3xl font-bold">{t("newTitle")}</h1>
      <GroupForm subjects={data ?? []} />
    </>
  );
}
