"use client";
import { ClientForm } from "@/components/client-form";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { joinGroup, leaveGroup } from "./actions";
import { useAsyncAction } from "@/hooks/use-async-action";
import { ActionFeedback } from "@/components/action-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export function JoinGroup({
  initialCode,
  showCode = false,
}: {
  initialCode?: string;
  showCode?: boolean;
}) {
  const t = useTranslations("Groups"),
    c = useTranslations("Common"),
    router = useRouter();
  const [code, setCode] = useState(initialCode ?? "");
  const action = useAsyncAction(joinGroup, (data) => {
    if (data) {
      router.push(`/groups/${data.id}`);
      router.refresh();
    }
  });
  return (
    <ClientForm
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        void action.run({ code });
      }}
    >
      {(showCode || initialCode) && (
        <div className="field">
          <Label htmlFor="invite-code">{t("joinCode")}</Label>
          <Input
            id="invite-code"
            required
            minLength={24}
            maxLength={24}
            pattern="[A-Fa-f0-9]{24}"
            value={code}
            onChange={(e) => setCode(e.target.value.trim())}
            autoComplete="off"
          />
        </div>
      )}
      <Button disabled={action.pending}>{action.pending ? c("loading") : t("join")}</Button>
      <ActionFeedback error={action.result.error} />
    </ClientForm>
  );
}
export function LeaveGroup({ groupId, isOwner }: { groupId: string; isOwner: boolean }) {
  const t = useTranslations("Groups"),
    e = useTranslations("Errors"),
    router = useRouter();
  const action = useAsyncAction(leaveGroup, () => {
    router.push("/groups");
    router.refresh();
  });
  return (
    <div>
      <Button
        variant="outline"
        disabled={action.pending || isOwner}
        onClick={() => {
          if (window.confirm(t("leaveConfirm"))) void action.run(groupId);
        }}
      >
        {t("leave")}
      </Button>
      {isOwner && <p className="mt-2 text-sm text-muted-foreground">{e("transferFirst")}</p>}
      <ActionFeedback error={action.result.error} />
    </div>
  );
}
