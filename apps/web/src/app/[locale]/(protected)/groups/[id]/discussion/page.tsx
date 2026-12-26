import { z } from "zod";
import { notFound } from "next/navigation";
import { getNow, getTranslations } from "next-intl/server";
import { requireUser } from "@/features/auth/require-user";
import { discussionData } from "@/features/discussions/data";
import { Discussion } from "@/features/discussions/discussion";
import { Link } from "@/i18n/navigation";

export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ tab?: string }>;
}) {
  const { locale, id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { user, supabase } = await requireUser(locale);
  const { data: groups } = await supabase.rpc("discover_groups", { p_group_id: id });
  const group = groups?.[0];
  if (!group) notFound();
  const [data, query, now, t] = await Promise.all([discussionData(supabase, id), searchParams, getNow(), getTranslations("Discussion")]);
  return <div className="mx-auto grid max-w-4xl gap-6">
    <Link href={`/groups/${id}`} className="text-sm font-semibold text-primary">‹ {group.name}</Link>
    <h1 className="text-3xl font-bold">{t("title")}</h1>
    <Discussion key={`${id}-${query.tab}`} groupId={id} userId={user.id} data={data} now={now.getTime()}
      admin={["owner", "admin"].includes(group.my_role)} tab={query.tab === "questions" ? "questions" : "polls"} />
  </div>;
}
