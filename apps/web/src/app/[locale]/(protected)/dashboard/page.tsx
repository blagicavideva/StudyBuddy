import { getTranslations, getFormatter } from "next-intl/server";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { requireUser } from "@/features/auth/require-user";
import { Link } from "@/i18n/navigation";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { user, supabase } = await requireUser(locale);
  const [{ data: profile }, { data: selected }, { data: groups }, { data: events }, { data: notices }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user.id).single(),
    supabase.from("user_subjects").select("subjects(id,name_sl,name_en)").eq("user_id", user.id),
    supabase.rpc("discover_groups", {}),
    supabase.from("group_events").select("id,group_id,title,starts_at,location").gte("starts_at",new Date().toISOString()).order("starts_at").limit(6),
    supabase.from("user_notifications").select("id,group_id,title,body,kind,created_at").eq("user_id",user.id).is("read_at",null).order("created_at",{ascending:false}).limit(8),
  ]);
  const t = await getTranslations("Dashboard"),
    format = await getFormatter();
  return (
    <div className="grid gap-8">
      <header>
        <p className="mb-3 text-xs font-semibold uppercase tracking-[.18em] text-primary dark:text-green-300">
          {t("eyebrow")}
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {t("greeting", { name: profile?.display_name?.split(" ")[0] ?? "" })}
        </h1>
        <p className="mt-3 text-muted-foreground">{t("intro")}</p>
        <p className="mt-3 text-sm text-muted-foreground">
          {format.dateTime(new Date(), { dateStyle: "full", timeZone: "Europe/Ljubljana" })}
        </p>
      </header>
      <section className="relative overflow-hidden rounded-3xl bg-primary p-7 text-white sm:p-10">
        <Sparkles className="mb-5 size-8" aria-hidden />
        <h2 className="text-2xl font-bold">{t("profileTitle")}</h2>
        <p className="mt-3 max-w-lg text-white/85">{t("profileText")}</p>
        <Link
          href="/profile"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-primary"
        >
          {t("profileAction")}
          <ArrowUpRight className="size-4" aria-hidden />
        </Link>
      </section>
      <section className="rounded-2xl border bg-card p-6">
        <h2 className="mb-5 text-lg font-bold">{t("subjects")}</h2>
        {selected?.length ? (
          <div className="flex flex-wrap gap-3">
            {selected.map((item, index) => {
              const s = item.subjects;
              return (
                <span key={index} className="rounded-xl bg-secondary px-4 py-3 text-sm font-medium">
                  {locale === "sl" ? s.name_sl : s.name_en}
                </span>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t("noSubjects")}</p>
        )}
      </section>
      <section className="grid gap-5 md:grid-cols-2"><div className="rounded-2xl border bg-card p-6"><h2 className="mb-4 text-lg font-bold">{t("events")}</h2><ul className="grid gap-3">{events?.map(e=><li key={e.id}><Link className="font-semibold text-primary" href={`/groups/${e.group_id}`}>{e.title}</Link><p className="text-sm text-muted-foreground">{format.dateTime(new Date(e.starts_at),{dateStyle:"medium",timeStyle:"short"})}{e.location?` · ${e.location}`:""}</p></li>)}</ul>{!events?.length&&<p className="text-sm text-muted-foreground">{t("noEvents")}</p>}</div><div className="rounded-2xl border bg-card p-6"><h2 className="mb-4 text-lg font-bold">{t("notifications")}</h2><ul className="grid gap-3">{notices?.map(n=><li key={n.id} className="text-sm"><Link href={`/groups/${n.group_id}`} className="font-semibold text-primary">{n.title}</Link>{n.body&&<p className="text-muted-foreground">{n.body}</p>}</li>)}</ul>{!notices?.length&&<p className="text-sm text-muted-foreground">{t("noNotifications")}</p>}</div></section>
      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{t("groups")}</h2>
          <Link href="/groups" className="text-sm font-semibold text-primary dark:text-green-300">
            {(await getTranslations("Groups"))("discover")}
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {groups
            ?.filter((g) => !!g.my_role)
            .slice(0, 4)
            .map((g) => (
              <Link key={g.id} href={`/groups/${g.id}`} className="rounded-2xl border bg-card p-5">
                <p className="mb-2 text-xs text-muted-foreground">
                  {locale === "sl" ? g.subject_sl : g.subject_en}
                </p>
                <h3 className="font-bold">{g.name}</h3>
              </Link>
            ))}
        </div>
        {!groups?.some((g) => !!g.my_role) && (
          <p className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
            {t("noGroups")}
          </p>
        )}
      </section>
    </div>
  );
}
