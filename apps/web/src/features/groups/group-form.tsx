"use client";
import { ClientForm } from "@/components/client-form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { groupSchema } from "@/lib/validation/groups";
import { createGroup } from "./actions";
import { useAsyncAction } from "@/hooks/use-async-action";
import { ActionFeedback } from "@/components/action-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CatalogItem } from "@/features/profile/profile-form";
export function GroupForm({ subjects }: { subjects: CatalogItem[] }) {
  const t = useTranslations("Groups"),
    c = useTranslations("Common"),
    p = useTranslations("Profile"),
    locale = useLocale();
  const router = useRouter();
  const action = useAsyncAction(createGroup, (data) => {
    if (data) router.push(`/groups/${data.id}`);
  });
  const form = useForm({
    resolver: zodResolver(groupSchema),
    defaultValues: {
      name: "",
      subjectId: "",
      description: "",
      meetingMode: "either" as const,
      studyStyle: "either" as const,
    },
  });
  return (
    <ClientForm
      className="grid max-w-2xl gap-5 rounded-2xl border bg-card p-6"
      onSubmit={form.handleSubmit(action.run)}
      noValidate
    >
      <div className="field">
        <Label htmlFor="group-name">{t("name")}</Label>
        <Input
          id="group-name"
          {...form.register("name")}
          aria-invalid={!!form.formState.errors.name}
        />
      </div>
      <div className="field">
        <Label htmlFor="group-subject">{t("subject")}</Label>
        <select
          id="group-subject"
          className="select"
          {...form.register("subjectId")}
          aria-invalid={!!form.formState.errors.subjectId}
        >
          <option value="">{c("select")}</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {locale === "sl" ? s.name_sl : s.name_en}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <Label htmlFor="group-about">{t("about")}</Label>
        <textarea id="group-about" className="select min-h-28" {...form.register("description")} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="field">
          <Label htmlFor="group-mode">{p("meetingMode")}</Label>
          <select id="group-mode" className="select" {...form.register("meetingMode")}>
            {["either", "in_person", "remote"].map((x) => (
              <option key={x} value={x}>
                {p(x)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <Label htmlFor="group-style">{p("studyStyle")}</Label>
          <select id="group-style" className="select" {...form.register("studyStyle")}>
            {["either", "quiet", "discussion"].map((x) => (
              <option key={x} value={x}>
                {p(x)}
              </option>
            ))}
          </select>
        </div>
      </div>
      {!!Object.keys(form.formState.errors).length && <ActionFeedback error="invalidInput" />}
      <ActionFeedback {...action.result} />
      <Button disabled={action.pending}>{action.pending ? c("saving") : t("create")}</Button>
    </ClientForm>
  );
}
