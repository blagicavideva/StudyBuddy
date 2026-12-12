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
      <Input name="q" aria-label={t("search")} placeholder={t("search")} defaultValue={filters.q} />
      <select name="kind" aria-label={t("kind")} className="select" defaultValue={filters.kind}>
        <option value="all">{t("allKinds")}</option>
        {["note", "pdf", "image", "link"].map((x) => (
          <option key={x} value={x}>
            {t(x)}
          </option>
        ))}
      </select>
      <Input
        name="topic"
        aria-label={t("topic")}
        placeholder={t("topic")}
        defaultValue={filters.topic}
      />
      <select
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
      </select>
      <label className="grid gap-1 text-xs text-muted-foreground">
        {t("from")}
        <Input type="date" name="from" defaultValue={filters.from} />
      </label>
      <label className="grid gap-1 text-xs text-muted-foreground">
        {t("to")}
        <Input type="date" name="to" defaultValue={filters.to} />
      </label>
      <select name="sort" aria-label={t("sort")} className="select" defaultValue={filters.sort}>
        {["newest", "oldest", "alphabetical"].map((x) => (
          <option key={x} value={x}>
            {t(x)}
          </option>
        ))}
      </select>
      <Button>{t("filter")}</Button>
    </form>
  );
}
