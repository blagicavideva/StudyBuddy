"use client";
import { ClientForm } from "@/components/client-form";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { personalNoteSchema } from "@/lib/validation/materials";
import { savePersonalNote } from "./actions";
import { useAsyncAction } from "@/hooks/use-async-action";
import { ActionFeedback } from "@/components/action-feedback";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PersonalNote } from "@/lib/domain";
import type { CatalogItem } from "@/features/profile/profile-form";
export function PersonalNoteForm({
  note,
  subjects,
}: {
  note?: PersonalNote;
  subjects: CatalogItem[];
}) {
  const t = useTranslations("Materials"),
    l = useTranslations("Library"),
    g = useTranslations("Groups"),
    c = useTranslations("Common"),
    locale = useLocale(),
    router = useRouter();
  const form = useForm({
    resolver: zodResolver(personalNoteSchema),
    defaultValues: {
      id: note?.id,
      title: note?.title ?? "",
      content: note?.content ?? "",
      subjectId: note?.subject_id ?? null,
    },
  });
  const content = useWatch({ control: form.control, name: "content" }),
    subject = useWatch({ control: form.control, name: "subjectId" });
  const action = useAsyncAction(savePersonalNote, () => {
    router.push("/library");
    router.refresh();
  });
  return (
    <ClientForm
      className="grid max-w-3xl gap-5 rounded-2xl border bg-card p-6"
      onSubmit={form.handleSubmit(action.run)}
      noValidate
    >
      <p className="text-sm text-primary dark:text-green-300">{l("private")}</p>
      <div className="field">
        <Label htmlFor="note-title">{t("name")}</Label>
        <Input
          id="note-title"
          {...form.register("title")}
          maxLength={120}
          aria-invalid={!!form.formState.errors.title}
        />
      </div>
      <div className="field">
        <Label htmlFor="note-subject">{g("subject")}</Label>
        <select
          id="note-subject"
          className="select"
          value={subject ?? ""}
          onChange={(e) => form.setValue("subjectId", e.target.value || null)}
        >
          <option value="">{l("noSubject")}</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {locale === "sl" ? s.name_sl : s.name_en}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <Label htmlFor="note-content">{t("content")}</Label>
        <textarea
          id="note-content"
          className="select min-h-64 font-mono text-sm"
          {...form.register("content")}
        />
        <p className="text-xs text-muted-foreground">{t("markdownHelp")}</p>
      </div>
      <details className="rounded-xl bg-secondary p-4">
        <summary className="cursor-pointer text-sm font-medium">{t("preview")}</summary>
        <Markdown>{content}</Markdown>
      </details>
      {!!Object.keys(form.formState.errors).length && <ActionFeedback error="invalidInput" />}
      <ActionFeedback error={action.result.error} />
      <Button disabled={action.pending}>{c(action.pending ? "saving" : "save")}</Button>
    </ClientForm>
  );
}
