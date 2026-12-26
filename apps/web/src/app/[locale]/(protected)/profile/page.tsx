import Image from "next/image";
import { Pencil, UserRound } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/features/auth/require-user";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { user, supabase } = await requireUser(locale);
  const t = await getTranslations("Profile");
  const [{ data: profile }, { data: selected }, { count: groups }, { count: cycles }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("user_subjects").select("subject_id,purpose").eq("user_id", user.id),
    supabase.from("group_members").select("*", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("pomodoro_sessions").select("*", { count: "exact", head: true })
      .eq("user_id", user.id).eq("kind", "focus").eq("completed", true),
  ]);
  if (!profile) throw new Error("Profile unavailable");
  const ids = (selected ?? []).map(s => s.subject_id);
  const [{ data: faculty }, { data: program }, { data: subjects }] = await Promise.all([
    profile.faculty_id ? supabase.from("faculties").select("*").eq("id", profile.faculty_id).maybeSingle() : Promise.resolve({ data: null }),
    profile.program_id ? supabase.from("programs").select("*").eq("id", profile.program_id).maybeSingle() : Promise.resolve({ data: null }),
    ids.length ? supabase.from("subjects").select("*").in("id", ids) : Promise.resolve({ data: [] }),
  ]);
  const name = (item: { name_sl: string; name_en: string }) => locale === "sl" ? item.name_sl : item.name_en;
  return (
    <div className="mx-auto grid max-w-4xl gap-6">
      <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
      <section className="rounded-2xl border bg-card p-5 sm:p-8">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <div className="flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-primary sm:size-32">
            {profile.avatar_path
              ? <Image unoptimized src="/api/avatar" width={128} height={128} alt={t("avatar")} className="size-full object-cover" />
              : <UserRound className="size-14" aria-hidden />}
          </div>
          <div className="grid min-w-0 flex-1 gap-4 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
              <h2 className="text-2xl font-bold break-words">{profile.display_name}</h2>
              <Link href="/profile/edit" className="inline-flex items-center gap-2 rounded-xl border bg-secondary px-4 py-2 text-sm font-semibold hover:bg-secondary/80">
                <Pencil className="size-4" aria-hidden />{t("editProfile")}
              </Link>
            </div>
            <div className="flex flex-wrap justify-center gap-5 sm:justify-start">
              {[[ids.length, t("subjects")], [groups ?? 0, t("profileGroups")], [cycles ?? 0, t("profileCycles")]].map(([count, label]) =>
                <div key={label} className="text-sm"><strong className="block text-xl">{count}</strong><span className="text-muted-foreground">{label}</span></div>)}
            </div>
            <div className="text-sm text-muted-foreground">
              {faculty && <p>{name(faculty)}</p>}
              {program && <p>{name(program)}</p>}
              {profile.study_year && <p>{t("yearOption", { year: profile.study_year })}</p>}
              {!faculty && !program && <p>{t("emptyStudy")}</p>}
            </div>
          </div>
        </div>
      </section>
      <section className="rounded-2xl border bg-card p-5 sm:p-6">
        <h2 className="mb-4 text-xl font-bold">{t("subjects")}</h2>
        {subjects?.length ? <div className="grid gap-3 sm:grid-cols-2">
          {subjects.map(subject => {
            const purpose = selected?.find(s => s.subject_id === subject.id)?.purpose;
            return <article key={subject.id} className="rounded-xl border p-4">
              <h3 className="font-semibold">{name(subject)}</h3>
              {purpose && ["studying", "repeating", "help"].includes(purpose) &&
                <p className="mt-1 text-sm text-muted-foreground">{t(purpose as "studying" | "repeating" | "help")}</p>}
            </article>;
          })}
        </div> : <p className="text-sm text-muted-foreground">{t("emptySubjects")}</p>}
      </section>
    </div>
  );
}
