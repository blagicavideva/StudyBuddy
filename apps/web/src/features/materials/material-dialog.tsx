"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { TextMaterialForm, UploadMaterialForm } from "./material-forms";

function MaterialChoices({ groupId }: { groupId: string }) {
  const t = useTranslations("Materials");
  const [kind, setKind] = useState<"text" | "file">("text");
  return <div className="grid gap-4">
    <div className="flex flex-wrap gap-2 rounded-xl bg-secondary p-2">
      <Button type="button" variant={kind === "text" ? "default" : "ghost"} aria-pressed={kind === "text"} onClick={() => setKind("text")}>{t("note")} / {t("link")}</Button>
      <Button type="button" variant={kind === "file" ? "default" : "ghost"} aria-pressed={kind === "file"} onClick={() => setKind("file")}>{t("file")}</Button>
    </div>
    {kind === "text" ? <TextMaterialForm groupId={groupId} /> : <UploadMaterialForm groupId={groupId} />}
  </div>;
}
export function MaterialDialog({ groupId, title }: { groupId: string; title: string }) {
  return <FormDialog title={title} primary><MaterialChoices groupId={groupId} /></FormDialog>;
}
