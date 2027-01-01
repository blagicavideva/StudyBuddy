"use client";
import { ClientForm } from "@/components/client-form";
import { useState } from "react";
import { useForm, useWatch, type UseFormRegisterReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { textMaterialSchema, materialMetadataSchema } from "@/lib/validation/materials";
import { createTextMaterial } from "./actions";
import { useAsyncAction } from "@/hooks/use-async-action";
import type { ActionResult } from "@/lib/action-result";
import { ActionFeedback } from "@/components/action-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { z } from "zod";
import { Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { MAX_FILE_BYTES } from "@/lib/validation/files";

function MetadataFields({
  prefix,
  titleField,
  topicField,
  year,
  onYearChange,
  invalidTitle,
}: {
  prefix: string;
  titleField: UseFormRegisterReturn;
  topicField: UseFormRegisterReturn;
  year: number | null;
  onYearChange: (year: number | null) => void;
  invalidTitle: boolean;
}) {
  const t = useTranslations("Materials"),
    c = useTranslations("Common"),
    p = useTranslations("Profile"),
    v = useTranslations("Validation");
  return (
    <>
      <div className="field">
        <Label htmlFor={`${prefix}-title`}>{t("name")}</Label>
        <Input
          id={`${prefix}-title`}
          {...titleField}
          maxLength={120}
          aria-invalid={invalidTitle}
          aria-describedby={`${prefix}-error`}
        />
        {invalidTitle && (
          <p id={`${prefix}-error`} className="text-sm text-destructive">
            {v("title")}
          </p>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="field">
          <Label htmlFor={`${prefix}-topic`}>{t("topic")}</Label>
          <Input id={`${prefix}-topic`} {...topicField} maxLength={100} />
        </div>
        <div className="field">
          <Label htmlFor={`${prefix}-year`}>{t("year")}</Label>
          <select
            id={`${prefix}-year`}
            className="select"
            value={year ?? ""}
            onChange={(e) => onYearChange(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">{c("select")}</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((x) => (
              <option key={x} value={x}>
                {p("yearOption", { year: x })}
              </option>
            ))}
          </select>
        </div>
      </div>
    </>
  );
}
export function TextMaterialForm({ groupId }: { groupId: string }) {
  const t = useTranslations("Materials"),
    c = useTranslations("Common"),
    router = useRouter();
  const form = useForm({
    resolver: zodResolver(textMaterialSchema),
    defaultValues: {
      groupId,
      title: "",
      topic: "",
      studyYear: null as number | null,
      kind: "note" as const,
      content: "",
      resourceUrl: "",
    },
  });
  const kind = useWatch({ control: form.control, name: "kind" }),
    year = useWatch({ control: form.control, name: "studyYear" });
  const action = useAsyncAction(createTextMaterial, (data) => {
    if (data) router.push(`/materials/${data.id}`);
  });
  return (
    <ClientForm
      className="grid gap-5 rounded-2xl border bg-card p-6"
      onSubmit={form.handleSubmit(action.run)}
      noValidate
    >
      <h2 className="text-lg font-bold">
        {t("note")} / {t("link")}
      </h2>
      <MetadataFields
        prefix="text-material"
        titleField={form.register("title")}
        topicField={form.register("topic")}
        year={year}
        onYearChange={(x) => form.setValue("studyYear", x)}
        invalidTitle={!!form.formState.errors.title}
      />
      <div className="field">
        <Label htmlFor="text-kind">{t("kind")}</Label>
        <select id="text-kind" className="select" {...form.register("kind")}>
          <option value="note">{t("note")}</option>
          <option value="link">{t("link")}</option>
        </select>
      </div>
      {kind === "note" ? (
        <div className="field">
          <Label htmlFor="material-content">{t("content")}</Label>
          <textarea
            id="material-content"
            className="select min-h-52 font-mono text-sm"
            {...form.register("content")}
          />
          <p className="text-xs text-muted-foreground">{t("markdownHelp")}</p>
        </div>
      ) : (
        <div className="field">
          <Label htmlFor="material-url">{t("url")}</Label>
          <Input
            id="material-url"
            type="url"
            {...form.register("resourceUrl")}
            aria-invalid={!!form.formState.errors.resourceUrl}
          />
        </div>
      )}
      {!!Object.keys(form.formState.errors).length && <ActionFeedback error="invalidInput" />}
      <ActionFeedback error={action.result.error} />
      <Button disabled={action.pending}>{action.pending ? c("saving") : t("add")}</Button>
    </ClientForm>
  );
}
export function UploadMaterialForm({ groupId }: { groupId: string }) {
  const t = useTranslations("Materials"),
    c = useTranslations("Common"),
    router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const form = useForm({
    resolver: zodResolver(materialMetadataSchema),
    defaultValues: { groupId, title: "", topic: "", studyYear: null as number | null },
  });
  const year = useWatch({ control: form.control, name: "studyYear" });
  async function upload(
    values: z.infer<typeof materialMetadataSchema>,
  ): Promise<ActionResult<{ id: string }>> {
    if (!file) return { error: "fileType" };
    if (file.size > MAX_FILE_BYTES) return { error: "fileSize" };
    if (!["application/pdf", "image/png", "image/jpeg", "image/webp"].includes(file.type))
      return { error: "fileType" };
    const issued = await fetch("/api/materials/upload-ticket", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ groupId: values.groupId }),
    });
    if (!issued.ok) return { error: "uploadFailed" };
    const { ticket, path, token } = await issued.json();
    const { error } = await createClient().storage.from("materials")
      .uploadToSignedUrl(path, token, file, { contentType: file.type });
    if (error) return { error: "uploadFailed" };
    const response = await fetch("/api/materials/complete", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket, metadata: values }),
    });
    return response.json();
  }
  const action = useAsyncAction(upload, (data) => {
    if (data) router.push(`/materials/${data.id}`);
  });
  return (
    <ClientForm
      className="grid gap-5 rounded-2xl border bg-card p-6"
      onSubmit={form.handleSubmit(action.run)}
      noValidate
    >
      <h2 className="text-lg font-bold">{t("file")}</h2>
      <MetadataFields
        prefix="file-material"
        titleField={form.register("title")}
        topicField={form.register("topic")}
        year={year}
        onYearChange={(x) => form.setValue("studyYear", x)}
        invalidTitle={!!form.formState.errors.title}
      />
      <div className="field">
        <span>{t("file")}</span>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed bg-secondary/40 p-4">
          <label className="file-picker-button" htmlFor="material-file">
            <Upload className="size-4" aria-hidden />{c("chooseFile")}
            <input id="material-file" aria-label={t("file")} type="file" className="sr-only"
              accept="application/pdf,image/png,image/jpeg,image/webp" disabled={action.pending}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <span className="min-w-0 break-all text-sm font-normal text-muted-foreground" aria-live="polite">
            {file?.name ?? c("noFile")}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">{t("fileHelp")}</p>
      </div>
      {!!Object.keys(form.formState.errors).length && <ActionFeedback error="invalidInput" />}
      <ActionFeedback error={action.result.error} />
      <Button disabled={action.pending}>{action.pending ? c("saving") : t("upload")}</Button>
    </ClientForm>
  );
}
