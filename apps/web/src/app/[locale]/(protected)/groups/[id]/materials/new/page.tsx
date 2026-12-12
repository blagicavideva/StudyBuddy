import { z } from "zod";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { requireUser } from "@/features/auth/require-user";
import { TextMaterialForm, UploadMaterialForm } from "@/features/materials/material-forms";
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await requireUser(locale);
  const { data } = await supabase.from("groups").select("id").eq("id", id).single();
  if (!data) notFound();
  const t = await getTranslations("Materials");
  return (
    <>
      <h1 className="mb-8 text-3xl font-bold">{t("newTitle")}</h1>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <TextMaterialForm groupId={id} />
        <UploadMaterialForm groupId={id} />
      </div>
    </>
  );
}
