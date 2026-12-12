"use client";
import { ClientForm } from "@/components/client-form";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { createInvite, manageMember, revokeInvite, updateGroup } from "./actions";
import { groupSettingsSchema } from "@/lib/validation/groups";
import type { StudyGroup, MemberCard } from "@/lib/domain";
import { useAsyncAction } from "@/hooks/use-async-action";
import { ActionFeedback } from "@/components/action-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type InviteSummary = {
  id: string;
  created_at: string;
  expires_at: string;
  uses: number;
  max_uses: number;
  revoked: boolean;
};

export function InvitePanel({
  groupId,
  invites,
  now,
}: {
  groupId: string;
  invites: InviteSummary[];
  now: string;
}) {
  const t = useTranslations("Groups"),
    locale = useLocale(),
    format = useFormatter();
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [revoked, setRevoked] = useState(false);
  const action = useAsyncAction(createInvite, () => {
    setCopied(false);
    setRevoked(false);
    router.refresh();
  });
  const revokeAction = useAsyncAction(revokeInvite, () => {
    setRevoked(true);
    router.refresh();
  });
  const invitation = action.result.data;
  return (
    <section className="grid gap-3 rounded-2xl border bg-card p-5">
      <h2 className="font-bold">{t("invite")}</h2>
      <p className="text-sm text-muted-foreground">{t("inviteHelp")}</p>
      <Button
        variant="outline"
        disabled={action.pending}
        onClick={() => {
          setCopied(false);
          void action.run(groupId);
        }}
      >
        {t("createInvite")}
      </Button>
      {!!invites.length && (
        <div className="grid gap-2 border-t pt-3">
          <h3 className="text-sm font-semibold">{t("inviteStatus")}</h3>
          {invites.map((invite) => {
            const expired = new Date(invite.expires_at).getTime() <= new Date(now).getTime();
            const usedUp = invite.uses >= invite.max_uses;
            const status = invite.revoked
              ? "inviteRevoked"
              : expired
                ? "inviteExpired"
                : usedUp
                  ? "inviteUsedUp"
                  : "inviteActive";
            return (
              <div
                key={invite.id}
                className="flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <span>
                  {t(status)} ·{" "}
                  {format.dateTime(new Date(invite.expires_at), { dateStyle: "medium" })}
                  <span className="block text-xs text-muted-foreground">
                    {t("inviteUses", { uses: invite.uses, maxUses: invite.max_uses })}
                  </span>
                </span>
                {!invite.revoked && !expired && !usedUp && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={revokeAction.pending}
                    onClick={() => {
                      if (window.confirm(t("revokeInviteConfirm"))) {
                        void revokeAction.run(invite.id);
                      }
                    }}
                  >
                    {t(revokeAction.pending ? "revokingInvite" : "revokeInvite")}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {invitation && (
        <>
          <Label htmlFor="generated-code">{t("joinCode")}</Label>
          <Input
            id="generated-code"
            readOnly
            value={invitation.code}
            onFocus={(e) => e.target.select()}
          />
          <p className="text-sm text-muted-foreground">
            {format.dateTime(new Date(invitation.expiresAt), {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
          <Button
            variant="outline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  `${window.location.origin}/${locale}/join?code=${invitation.code}`,
                );
                setCopied(true);
              } catch {
                setCopied(false);
              }
            }}
          >
            {t(copied ? "copied" : "copy")}
          </Button>
        </>
      )}
      {revoked && (
        <p role="status" className="text-sm text-primary">
          {t("inviteRevoked")}
        </p>
      )}
      <ActionFeedback error={action.result.error} />
      <ActionFeedback error={revokeAction.result.error} />
    </section>
  );
}
export function MemberList({
  members,
  groupId,
  myId,
  myRole,
}: {
  members: MemberCard[];
  groupId: string;
  myId: string;
  myRole: string;
}) {
  const t = useTranslations("Groups"),
    router = useRouter();
  const action = useAsyncAction(manageMember, () => router.refresh());
  const isAdmin = ["owner", "admin"].includes(myRole);
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="mb-4 font-bold">{t("members")}</h2>
      <ul className="grid gap-4">
        {members.map((m) => (
          <li key={m.user_id} className="grid gap-2 border-b pb-3 last:border-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{m.display_name}</span>
              <span className="rounded-lg bg-secondary px-2 py-1 text-xs">{t(m.role)}</span>
            </div>
            {isAdmin && m.user_id !== myId && m.role !== "owner" && (
              <div className="flex flex-wrap gap-2">
                {myRole === "owner" && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={action.pending}
                      onClick={() =>
                        void action.run({
                          groupId,
                          userId: m.user_id,
                          action: m.role === "admin" ? "member" : "admin",
                        })
                      }
                    >
                      {t(m.role === "admin" ? "demote" : "promote")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={action.pending}
                      onClick={() => {
                        if (window.confirm(t("transferConfirm")))
                          void action.run({ groupId, userId: m.user_id, action: "transfer" });
                      }}
                    >
                      {t("transfer")}
                    </Button>
                  </>
                )}
                {(myRole === "owner" || m.role === "member") && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={action.pending}
                    onClick={() =>
                      void action.run({ groupId, userId: m.user_id, action: "remove" })
                    }
                  >
                    {t("removeMember")}
                  </Button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <ActionFeedback error={action.result.error} />
    </section>
  );
}
export function GroupSettings({ group }: { group: StudyGroup }) {
  const t = useTranslations("Groups"),
    c = useTranslations("Common"),
    p = useTranslations("Profile"),
    router = useRouter();
  const action = useAsyncAction(updateGroup, () => router.refresh());
  const form = useForm({
    resolver: zodResolver(groupSettingsSchema),
    defaultValues: groupSettingsSchema.parse({
      groupId: group.id,
      name: group.name,
      description: group.description,
      membersCanManageEvents: group.members_can_manage_events,
      meetingMode: group.meeting_mode,
      studyStyle: group.study_style,
    }),
  });
  return (
    <details className="rounded-2xl border bg-card p-5">
      <summary className="cursor-pointer font-bold">{t("settings")}</summary>
      <ClientForm onSubmit={form.handleSubmit(action.run)} className="mt-5 grid gap-4">
        <div className="field">
          <Label htmlFor="edit-group-name">{t("name")}</Label>
          <Input id="edit-group-name" {...form.register("name")} />
        </div>
        <div className="field">
          <Label htmlFor="edit-group-description">{t("about")}</Label>
          <textarea
            id="edit-group-description"
            className="select min-h-24"
            {...form.register("description")}
          />
        </div>
        <label className="flex items-start gap-3 text-sm">
          <input
            className="mt-1 size-4 accent-primary"
            type="checkbox"
            {...form.register("membersCanManageEvents")}
          />
          {t("allowEvents")}
        </label>
        <div className="field">
          <Label htmlFor="edit-mode">{p("meetingMode")}</Label>
          <select id="edit-mode" className="select" {...form.register("meetingMode")}>
            {["either", "in_person", "remote"].map((x) => (
              <option key={x} value={x}>
                {p(x)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <Label htmlFor="edit-style">{p("studyStyle")}</Label>
          <select id="edit-style" className="select" {...form.register("studyStyle")}>
            {["either", "quiet", "discussion"].map((x) => (
              <option key={x} value={x}>
                {p(x)}
              </option>
            ))}
          </select>
        </div>
        {!!Object.keys(form.formState.errors).length && <ActionFeedback error="invalidInput" />}
        <ActionFeedback {...action.result} />
        <Button disabled={action.pending}>{c(action.pending ? "saving" : "save")}</Button>
      </ClientForm>
    </details>
  );
}
