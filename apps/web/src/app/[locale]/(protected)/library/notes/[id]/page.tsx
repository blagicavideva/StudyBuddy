import { z } from "zod";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { requireUser } from "@/features/auth/require-user";
import { PersonalNoteForm } from "@/features/materials/personal-note-form";
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { user, supabase } = await requireUser(locale);
  const [{ data: note }, { data: subjects }] = await Promise.all([
    supabase.from("personal_notes").select("*").eq("id", id).eq("user_id", user.id).single(),
    supabase.from("subjects").select("*"),
  ]);
  if (!note) notFound();
  const t = await getTranslations("Library");
  return (
    <>
      <h1 className="mb-8 text-3xl font-bold">{t("editNote")}</h1>
      <PersonalNoteForm note={note} subjects={subjects ?? []} />
    </>
  );
}
