"use client";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { respondTutoringRequest, submitTutoringRequest, type TutorActionState } from "./actions";
import { FormDialog } from "@/components/form-dialog";

export function TutorRequestForm({tutorId,offers}:{tutorId:string;offers:{id:string;name:string;year:number;code:string|null}[]}){
 const [state,action,pending]=useActionState(submitTutoringRequest,{} as TutorActionState),t=useTranslations("Tutors");
 return <FormDialog title={t("requestTitle")} trigger={t("sendRequest")}><form action={action} className="grid gap-4"><input type="hidden" name="tutorId" value={tutorId}/><div className="field"><Label htmlFor={`course-${tutorId}`}>{t("subject")}</Label><select id={`course-${tutorId}`} name="programSubjectId" className="select" required><option value="">{t("chooseSubject")}</option>{offers.map(o=><option key={o.id} value={o.id}>{o.name} · {t("year",{year:o.year})}</option>)}</select></div><div className="field"><Label htmlFor={`date-${tutorId}`}>{t("proposedAt")}</Label><Input id={`date-${tutorId}`} type="datetime-local" name="proposedAt" required/></div><div className="field"><Label htmlFor={`message-${tutorId}`}>{t("message")}</Label><textarea id={`message-${tutorId}`} name="message" className="select min-h-20" minLength={5} maxLength={1500} required/></div>{state.error&&<p role="alert" className="text-sm text-destructive">{t(state.error)}</p>}{state.success&&<p role="status" className="text-sm text-primary">{t(state.success)}</p>}<Button disabled={pending}>{t(pending?"sending":"sendRequest")}</Button></form></FormDialog>
}
export function RequestDecisionForm({requestId}:{requestId:string}){
 const [state,action,pending]=useActionState(respondTutoringRequest,{} as TutorActionState),t=useTranslations("Tutors");
 return <div className="grid gap-2">{state.success==="accepted"&&state.groupId?<p className="text-sm"><Link className="font-semibold text-primary underline" href={`/groups/${state.groupId}`}>{t("openGroup")}</Link></p>:state.success&&<p role="status" className="text-sm">{t(state.success)}</p>}{state.error&&<p role="alert" className="text-sm text-destructive">{t(state.error)}</p>}<div className="flex gap-2"><form action={action}><input type="hidden" name="requestId" value={requestId}/><input type="hidden" name="decision" value="accept"/><Button disabled={pending}>{t("accept")}</Button></form><form action={action}><input type="hidden" name="requestId" value={requestId}/><input type="hidden" name="decision" value="reject"/><Button variant="outline" disabled={pending}>{t("reject")}</Button></form></div></div>
}
