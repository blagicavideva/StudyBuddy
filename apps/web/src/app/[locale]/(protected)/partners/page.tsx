import { z } from "zod";
import { getNow, getTranslations } from "next-intl/server";
import { requireUser } from "@/features/auth/require-user";
import { defaultZone, validZone } from "@/features/calendar/dates";
import { PartnerPanel } from "@/features/study-partners/panel";

export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<{ request?: string }>;
}) {
  const { locale } = await params;
  const { user, supabase: s } = await requireUser(locale);
  const [requests, subjects, invitations, prefs, query, now, t] = await Promise.all([
    s.from("study_requests").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    s.from("user_subjects").select("subject_id,subjects(id,name_sl,name_en)").eq("user_id", user.id),
    s.rpc("my_study_invitations"),
    s.from("pomodoro_settings").select("timezone").eq("user_id", user.id).maybeSingle(),
    searchParams, getNow(), getTranslations("Partners"),
  ]);
  if (requests.error || subjects.error || invitations.error) throw new Error("Study partners unavailable");
  const own = requests.data ?? [];
  const source = own.find(r => r.id === query.request && r.status === "open" && Date.parse(r.starts_at) > now.getTime())
    ?? own.find(r => r.status === "open" && Date.parse(r.starts_at) > now.getTime());
  const matches = source && z.uuid().safeParse(source.id).success ? await s.rpc("discover_study_partners", { p_source: source.id }) : { data: [], error: null };
  if (matches.error) throw new Error("Study partner matches unavailable");
  return <div className="mx-auto grid max-w-4xl gap-6">
    <header><h1 className="text-3xl font-bold">{t("title")}</h1><p className="mt-2 text-muted-foreground">{t("intro")}</p></header>
    <PartnerPanel requests={own} subjects={(subjects.data ?? []).flatMap(s => s.subjects ? [s.subjects] : [])}
      invitations={invitations.data ?? []} matches={matches.data ?? []} sourceId={source?.id ?? ""}
      zone={validZone(prefs.data?.timezone ?? defaultZone)} locale={locale} now={now.getTime()} />
  </div>;
}
