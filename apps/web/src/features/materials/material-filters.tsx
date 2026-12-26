import { getTranslations } from "next-intl/server";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { z } from "zod";
import type { materialFiltersSchema } from "@/lib/validation/material-filters";
export async function MaterialFilters({
  filters,
}: {
  filters: z.infer<typeof materialFiltersSchema>;
}) {
  const t = await getTranslations("Materials"),
    p = await getTranslations("Profile");
  return (
    <form method="get" className="mb-6 grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-2">
      <label className="field">{t("search")}<Input name="q" placeholder={t("search")} defaultValue={filters.q} /></label>
      <label className="field">{t("kind")}<select name="kind" aria-label={t("kind")} className="select" defaultValue={filters.kind}>
        <option value="all">{t("allKinds")}</option>
        {["note", "pdf", "image", "link"].map((x) => (
          <option key={x} value={x}>
            {t(x)}
          </option>
        ))}
      </select></label>
      <label className="field">{t("topic")}<Input
        name="topic"
        aria-label={t("topic")}
        placeholder={t("topic")}
        defaultValue={filters.topic}
      /></label>
      <label className="field">{t("year")}<select
        name="year"
        aria-label={t("year")}
        className="select"
        defaultValue={filters.year ?? ""}
      >
        <option value="">{t("allYears")}</option>
        {[1, 2, 3, 4, 5, 6, 7, 8].map((x) => (
          <option key={x} value={x}>
            {p("yearOption", { year: x })}
          </option>
        ))}
      </select></label>
      <label className="field">
        {t("from")}
        <Input type="date" name="from" defaultValue={filters.from} />
      </label>
      <label className="field">
        {t("to")}
        <Input type="date" name="to" defaultValue={filters.to} />
      </label>
      <label className="field">{t("sort")}<select name="sort" aria-label={t("sort")} className="select" defaultValue={filters.sort}>
        {["newest", "oldest", "alphabetical"].map((x) => (
          <option key={x} value={x}>
            {t(x)}
          </option>
        ))}
      </select></label>
      <Button className="self-end">{t("filter")}</Button>
    </form>
  );
}
