import { getTranslations } from "next-intl/server";
import { requireUser } from "@/features/auth/require-user";
import { Link } from "@/i18n/navigation";
import { JoinGroup } from "@/features/groups/join-controls";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { GraduationCap, Handshake } from "lucide-react";
import { FormDialog } from "@/components/form-dialog";
import { GroupForm } from "@/features/groups/group-form";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; subject?: string }>;
}) {
  const { locale } = await params;
  const { q = "", subject } = await searchParams;
  const { supabase } = await requireUser(locale);
  const t = await getTranslations("Groups");
  const partners = await getTranslations("Partners");
  const tutors = await getTranslations("Tutors");
  const { data: subjects } = await supabase.from("subjects").select("*");
  const subjectId = subjects?.find((s) => s.id === subject)?.id;
  const { data: groups } = await supabase.rpc("discover_groups", {
    p_query: q.slice(0, 100),
    p_subject_id: subjectId,
  });
  return (
    <div className="grid gap-8">
      <header className="grid gap-4">
        <div>
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <p className="mt-2 text-muted-foreground">{t("description")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/partners" className="inline-flex items-center gap-2 rounded-xl border bg-card px-5 py-3 text-sm font-bold">
            <Handshake className="size-4" aria-hidden />{partners("title")}
          </Link>
          <Link href="/tutors" className="inline-flex items-center gap-2 rounded-xl border bg-card px-5 py-3 text-sm font-bold">
            <GraduationCap className="size-4" aria-hidden />{tutors("title")}
          </Link>
        </div>
        <div>
          <FormDialog title={t("newTitle")} trigger={t("create")} primary>
            <GroupForm subjects={subjects ?? []} />
          </FormDialog>
        </div>
      </header>
      <form className="flex flex-wrap gap-3" method="get">
        <Input
          name="q"
          defaultValue={q}
          aria-label={t("search")}
          placeholder={t("searchMine")}
          className="min-w-0 flex-1"
        />
        <select
          name="subject"
          defaultValue={subjectId ?? ""}
          aria-label={t("subject")}
          className="select w-auto max-w-full"
        >
          <option value="">{t("allSubjects")}</option>
          {subjects?.map((s) => (
            <option key={s.id} value={s.id}>
              {locale === "sl" ? s.name_sl : s.name_en}
            </option>
          ))}
        </select>
        <Button>{t("filterMine")}</Button>
      </form>
      <section>
        <h2 className="mb-4 text-xl font-bold">{t("mine")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {groups?.map((g) => (
            <article key={g.id} className="grid gap-3 rounded-2xl border bg-card p-5">
              <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                <span>{locale === "sl" ? g.subject_sl : g.subject_en}</span>
              </div>
              <h3 className="text-lg font-bold">{g.name}</h3>
              <p className="line-clamp-2 text-sm text-muted-foreground">{g.description}</p>
              <p className="text-xs text-muted-foreground">
                {t("memberCount", { count: g.member_count })}
              </p>
              <Link
                className="font-semibold text-primary dark:text-green-300"
                href={`/groups/${g.id}`}
              >
                {t("open")}
              </Link>
            </article>
          ))}
        </div>
        {!groups?.length && (
          <p className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
            {t("noGroups")}
          </p>
        )}
      </section>
      <section className="max-w-md rounded-2xl border bg-card p-5">
        <h2 className="mb-4 font-bold">{t("joinWithCode")}</h2>
        <JoinGroup showCode />
      </section>
    </div>
  );
}
