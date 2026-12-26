import { getTranslations, getFormatter } from "next-intl/server";
import { requireUser } from "@/features/auth/require-user";
import { Link } from "@/i18n/navigation";
import { MaterialCard } from "@/features/materials/material-card";
import { DeleteNoteButton } from "@/features/materials/material-controls";
import { FormDialog } from "@/components/form-dialog";
import { PersonalNoteForm } from "@/features/materials/personal-note-form";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { user, supabase } = await requireUser(locale);
  const [{ data: notes }, { data: saved }, { data: subjects }] = await Promise.all([
    supabase
      .from("personal_notes")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("saved_materials")
      .select("material_id,materials(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase.from("subjects").select("*"),
  ]);
  const t = await getTranslations("Library"),
    c = await getTranslations("Common"),
    format = await getFormatter();
  return (
    <div className="grid gap-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <p className="mt-2 text-muted-foreground">{t("description")}</p>
        </div>
        <FormDialog title={t("newNote")} primary>
          <PersonalNoteForm subjects={subjects ?? []} />
        </FormDialog>
      </header>
      <section>
        <h2 className="mb-4 text-xl font-bold">{t("notes")}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {notes?.map((note) => (
            <article key={note.id} className="grid gap-3 rounded-2xl border bg-card p-5">
              <p className="text-xs text-primary dark:text-green-300">{t("private")}</p>
              <h3 className="break-words text-lg font-bold">{note.title}</h3>
              <p className="line-clamp-2 text-sm text-muted-foreground">{note.content}</p>
              <p className="text-xs text-muted-foreground">
                {format.dateTime(new Date(note.updated_at), { dateStyle: "medium" })}
              </p>
              <div className="flex items-center gap-3">
                <Link
                  href={`/library/notes/${note.id}`}
                  className="text-sm font-semibold text-primary dark:text-green-300"
                >
                  {c("edit")}
                </Link>
                <DeleteNoteButton id={note.id} />
              </div>
            </article>
          ))}
        </div>
        {!notes?.length && (
          <p className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
            {t("noNotes")}
          </p>
        )}
      </section>
      <section>
        <h2 className="mb-4 text-xl font-bold">{t("saved")}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {saved?.map(
            (row) =>
              row.materials && (
                <MaterialCard key={row.material_id} material={row.materials} saved />
              ),
          )}
        </div>
        {!saved?.length && (
          <p className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
            {t("noSaved")}
          </p>
        )}
      </section>
    </div>
  );
}
