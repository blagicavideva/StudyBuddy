import { z } from "zod";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { requireUser } from "@/features/auth/require-user";
import { Link } from "@/i18n/navigation";
import { LeaveGroup } from "@/features/groups/join-controls";
import { InvitePanel, MemberList, GroupSettings } from "@/features/groups/group-management";
import { MaterialCard } from "@/features/materials/material-card";
import { MaterialFilters } from "@/features/materials/material-filters";
import { materialFiltersSchema } from "@/lib/validation/material-filters";
import { CollaborationPanel } from "@/features/collaboration/collaboration-panel";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { user, supabase } = await requireUser(locale);
  const { data: previews } = await supabase.rpc("discover_groups", { p_group_id: id });
  const preview = previews?.[0];
  if (!preview) notFound();
  const m = await getTranslations("Materials"),
    c = await getTranslations("Common"),
    p = await getTranslations("Profile");
  const filters = materialFiltersSchema.parse(await searchParams);
  const { data: group } = await supabase.from("groups").select("*").eq("id", id).single();
  if (!group) notFound();
  const isAdmin = ["owner", "admin"].includes(preview.my_role);
  let query = supabase.from("materials").select("*", { count: "exact" }).eq("group_id", id);
  if (filters.q) query = query.ilike("title", `%${filters.q}%`);
  if (filters.kind !== "all") query = query.eq("kind", filters.kind);
  if (filters.topic) query = query.ilike("topic", `%${filters.topic}%`);
  if (filters.year) query = query.eq("study_year", filters.year);
  if (filters.from) query = query.gte("created_at", filters.from + "T00:00:00Z");
  if (filters.to)
    query = query.lt(
      "created_at",
      new Date(Date.parse(filters.to + "T00:00:00Z") + 86400000).toISOString(),
    );
  query = query
    .order(filters.sort === "alphabetical" ? "title" : "created_at", {
      ascending: filters.sort !== "newest",
    })
    .range((filters.page - 1) * 24, filters.page * 24 - 1);
  const [
    { data: materials, count },
    { data: members },
    { data: saved },
    { data: events },
    { data: messages },
    { data: tasks },
    { data: notifications },
    { data: invites },
  ] = await Promise.all([
    query,
    supabase.rpc("group_member_cards", { p_group_id: id }),
    supabase.from("saved_materials").select("material_id").eq("user_id", user.id),
    supabase
      .from("group_events")
      .select("id,title,description,starts_at,ends_at,location,meeting_url")
      .eq("group_id", id)
      .order("starts_at"),
    supabase
      .from("group_messages")
      .select("id,content,created_at,author_id,profiles(display_name)")
      .eq("group_id", id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("group_tasks")
      .select("id,title,description,due_at,completed_at,creator_id")
      .eq("group_id", id)
      .order("due_at", { ascending: true, nullsFirst: false }),
    supabase
      .from("user_notifications")
      .select("id,kind,title,body,read_at,created_at")
      .eq("user_id", user.id)
      .eq("group_id", id)
      .order("created_at", { ascending: false })
      .limit(5),
    isAdmin
      ? supabase
          .from("group_invites")
          .select("id,created_at,expires_at,uses,max_uses,revoked")
          .eq("group_id", id)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);
  const savedIds = new Set(saved?.map((x) => x.material_id));
  if (notifications?.length)
    await supabase
      .from("user_notifications")
      .update({ read_at: new Date().toISOString() })
      .in(
        "id",
        notifications.filter((n) => !n.read_at).map((n) => n.id),
      );
  const pageLink = (page: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...filters, page }))
      if (value !== undefined) query.set(key, String(value));
    return `/groups/${id}?${query}`;
  };
  return (
    <div className="grid gap-8">
      <header>
        <p className="mb-2 text-sm text-muted-foreground">
          {locale === "sl" ? preview.subject_sl : preview.subject_en}
        </p>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 className="break-words text-3xl font-bold">{group.name}</h1>
          <Link
            href={`/groups/${id}/materials/new`}
            className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white"
          >
            {m("add")}
          </Link>
        </div>
        <p className="mt-3 whitespace-pre-wrap text-muted-foreground">{group.description}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <span className="rounded-lg bg-secondary px-3 py-2">{p(group.meeting_mode)}</span>
          <span className="rounded-lg bg-secondary px-3 py-2">{p(group.study_style)}</span>
        </div>
      </header>
      <div className="flex flex-wrap gap-3">
        <Link href={`/groups/${id}/discussion?tab=polls`} className="rounded-xl border bg-card px-4 py-2 font-semibold text-primary">{(await getTranslations("Discussion"))("polls")}</Link>
        <Link href={`/groups/${id}/discussion?tab=questions`} className="rounded-xl border bg-card px-4 py-2 font-semibold text-primary">{(await getTranslations("Discussion"))("questions")}</Link>
      </div>
      <CollaborationPanel
        groupId={id}
        events={(events ?? []) as never}
        messages={(messages ?? []) as never}
        tasks={(tasks ?? []) as never}
        myId={user.id}
        canCreateEvents={isAdmin || group.members_can_manage_events}
      />
      {!!notifications?.length && (
        <section aria-label="Obvestila" className="rounded-2xl border p-4">
          <h2 className="font-bold">Obvestila v tej skupini</h2>
          <ul className="mt-2 grid gap-2">
            {notifications.map((n) => (
              <li key={n.id} className="text-sm">
                {!n.read_at && (
                  <span className="mr-2 inline-block size-2 rounded-full bg-primary" />
                )}
                <strong>{n.title}</strong>
                {n.body && `: ${n.body}`}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="min-w-0">
          <h2 className="mb-4 text-xl font-bold">{m("title")}</h2>
          <MaterialFilters filters={filters} />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            {materials?.map((material) => (
              <MaterialCard
                key={material.id}
                material={material}
                saved={savedIds.has(material.id)}
              />
            ))}
          </div>
          {!materials?.length && (
            <p className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
              {m("empty")}
            </p>
          )}
          <nav className="mt-5 flex justify-between gap-3">
            {filters.page > 1 ? (
              <Link
                href={pageLink(filters.page - 1)}
                className="text-sm font-semibold text-primary dark:text-green-300"
              >
                {c("previous")}
              </Link>
            ) : (
              <span />
            )}
            {(count ?? 0) > filters.page * 24 && (
              <Link
                href={pageLink(filters.page + 1)}
                className="text-sm font-semibold text-primary dark:text-green-300"
              >
                {c("next")}
              </Link>
            )}
          </nav>
        </section>
        <aside className="grid min-w-0 gap-5">
          <MemberList
            members={members ?? []}
            groupId={id}
            myId={user.id}
            myRole={preview.my_role}
          />
          {isAdmin && (
            <>
              <InvitePanel groupId={id} invites={invites ?? []} now={new Date().toISOString()} />
              <GroupSettings group={group} />
            </>
          )}
          <LeaveGroup groupId={id} isOwner={preview.my_role === "owner"} />
        </aside>
      </div>
    </div>
  );
}
