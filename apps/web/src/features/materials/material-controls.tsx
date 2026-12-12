"use client";
import { Bookmark, BookmarkCheck, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useAsyncAction } from "@/hooks/use-async-action";
import { bookmarkMaterial, deleteMaterial, deletePersonalNote } from "./actions";
import { Button } from "@/components/ui/button";
import { ActionFeedback } from "@/components/action-feedback";
export function BookmarkButton({ id, saved }: { id: string; saved: boolean }) {
  const t = useTranslations("Materials"),
    router = useRouter();
  const action = useAsyncAction(bookmarkMaterial, () => router.refresh());
  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <div>
      <Button
        size="sm"
        variant="outline"
        disabled={action.pending}
        aria-pressed={saved}
        onClick={() => void action.run({ id, save: !saved })}
      >
        <Icon className="size-4" aria-hidden />
        {t(saved ? "unsave" : "save")}
      </Button>
      <ActionFeedback error={action.result.error} />
    </div>
  );
}
export function DeleteMaterialButton({ id, groupId }: { id: string; groupId: string }) {
  const t = useTranslations("Materials"),
    router = useRouter();
  const action = useAsyncAction(deleteMaterial, () => {
    router.push(`/groups/${groupId}`);
    router.refresh();
  });
  return (
    <div>
      <Button
        variant="outline"
        disabled={action.pending}
        onClick={() => {
          if (window.confirm(t("deleteConfirm"))) void action.run(id);
        }}
      >
        <Trash2 className="size-4" aria-hidden />
        {t("delete")}
      </Button>
      <ActionFeedback error={action.result.error} />
    </div>
  );
}
export function DeleteNoteButton({ id }: { id: string }) {
  const t = useTranslations("Library"),
    c = useTranslations("Common"),
    router = useRouter();
  const action = useAsyncAction(deletePersonalNote, () => router.refresh());
  return (
    <div>
      <Button
        size="sm"
        variant="outline"
        disabled={action.pending}
        onClick={() => {
          if (window.confirm(t("deleteConfirm"))) void action.run(id);
        }}
      >
        {c("delete")}
      </Button>
      <ActionFeedback error={action.result.error} />
    </div>
  );
}
