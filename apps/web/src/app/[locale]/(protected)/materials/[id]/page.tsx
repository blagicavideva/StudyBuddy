import Image from "next/image";
import { z } from "zod";
import { notFound } from "next/navigation";
import { getTranslations, getFormatter } from "next-intl/server";
import { requireUser } from "@/features/auth/require-user";
import { Link } from "@/i18n/navigation";
import { Markdown } from "@/components/markdown";
import { BookmarkButton, DeleteMaterialButton } from "@/features/materials/material-controls";
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { user, supabase } = await requireUser(locale);
  const { data: m } = await supabase.from("materials").select("*").eq("id", id).single();
  if (!m) notFound();
  const [{ data: membership }, { data: saved }] = await Promise.all([
    supabase
      .from("group_members")
      .select("role")
      .eq("group_id", m.group_id)
      .eq("user_id", user.id)
      .single(),
    supabase
      .from("saved_materials")
      .select("material_id")
      .eq("user_id", user.id)
      .eq("material_id", id)
      .maybeSingle(),
  ]);
  const t = await getTranslations("Materials"),
    format = await getFormatter();
  const fileUrl = `/api/materials/${id}/file`;
  return (
    <article className="mx-auto grid max-w-4xl gap-6">
      <Link
        href={`/groups/${m.group_id}`}
        className="text-sm font-semibold text-primary dark:text-green-300"
      >
        {t("back")}
      </Link>
      <header>
        <p className="mb-3 text-sm text-muted-foreground">
          {t(m.kind)}
          {m.topic ? ` · ${m.topic}` : ""}
        </p>
        <h1 className="break-words text-3xl font-bold">{m.title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {t("posted", { date: format.dateTime(new Date(m.created_at), { dateStyle: "long" }) })}
        </p>
      </header>
      <div className="flex flex-wrap gap-3">
        <BookmarkButton id={id} saved={!!saved} />
        {(m.author_id === user.id || ["owner", "admin"].includes(membership?.role ?? "")) && (
          <DeleteMaterialButton id={id} groupId={m.group_id} />
        )}
      </div>
      <section className="min-w-0 rounded-2xl border bg-card p-6">
        {m.kind === "note" && <Markdown>{m.content}</Markdown>}
        {m.kind === "link" && m.resource_url && (
          <a
            href={m.resource_url}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all font-semibold text-primary underline dark:text-green-300"
          >
            {t("openLink")}: {m.resource_url}
          </a>
        )}
        {m.kind === "image" && (
          <Image
            unoptimized
            src={fileUrl}
            width={1200}
            height={900}
            alt={m.title}
            className="max-h-[70vh] w-full rounded-xl object-contain"
          />
        )}
        {m.kind === "pdf" && (
          <iframe
            src={fileUrl}
            title={`${t("preview")}: ${m.title}`}
            className="h-[65vh] w-full rounded-xl border"
          />
        )}
        {m.storage_path && (
          <a
            href={`${fileUrl}?download=1`}
            className="mt-5 inline-block font-semibold text-primary underline dark:text-green-300"
          >
            {t("download")}
          </a>
        )}
      </section>
    </article>
  );
}
