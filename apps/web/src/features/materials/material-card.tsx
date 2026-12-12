import { getTranslations, getFormatter } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { BookmarkButton } from "./material-controls";
import type { Material } from "@/lib/domain";
export async function MaterialCard({ material, saved }: { material: Material; saved: boolean }) {
  const t = await getTranslations("Materials"),
    format = await getFormatter();
  return (
    <article className="grid content-start gap-3 rounded-2xl border bg-card p-5">
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-lg bg-secondary px-2 py-1">{t(material.kind)}</span>
        {material.topic && (
          <span className="rounded-lg bg-secondary px-2 py-1">{material.topic}</span>
        )}
      </div>
      <h3 className="break-words text-lg font-bold">
        <Link href={`/materials/${material.id}`}>{material.title}</Link>
      </h3>
      {material.content && (
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {material.content.slice(0, 160)}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {t("posted", {
          date: format.dateTime(new Date(material.created_at), { dateStyle: "medium" }),
        })}
      </p>
      <BookmarkButton id={material.id} saved={saved} />
    </article>
  );
}
