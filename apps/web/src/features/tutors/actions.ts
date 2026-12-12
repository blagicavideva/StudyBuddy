"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type TutorActionState={error?:string;success?:string;groupId?:string};
export async function submitTutoringRequest(_state:TutorActionState,formData:FormData):Promise<TutorActionState>{
 const parsed=z.object({tutorId:z.uuid(),programSubjectId:z.uuid(),proposedAt:z.string().min(1),message:z.string().trim().min(5).max(1500)}).safeParse(Object.fromEntries(formData));
 if(!parsed.success)return {error:"invalid"};const proposedAt=new Date(parsed.data.proposedAt);if(Number.isNaN(proposedAt.getTime())||proposedAt<=new Date())return {error:"pastDate"};
 const supabase=await createClient();const {error}=await supabase.rpc("submit_tutoring_request",{p_tutor_id:parsed.data.tutorId,p_program_subject_id:parsed.data.programSubjectId,p_proposed_at:proposedAt.toISOString(),p_message:parsed.data.message});
 if(error)return {error:error.message.includes("not_allowed")?"notAvailable":"failed"};revalidatePath("/[locale]/tutors/requests","page");return {success:"requestSent"};
}
export async function respondTutoringRequest(_state:TutorActionState,formData:FormData):Promise<TutorActionState>{
 const parsed=z.object({requestId:z.uuid(),decision:z.enum(["accept","reject"])}).safeParse(Object.fromEntries(formData));if(!parsed.success)return {error:"invalid"};
 const supabase=await createClient();const {data,error}=await supabase.rpc("respond_tutoring_request",{p_request_id:parsed.data.requestId,p_accept:parsed.data.decision==="accept"});
 if(error)return {error:error.message.includes("not_allowed")?"forbidden":"failed"};revalidatePath("/[locale]/tutors/requests","page");revalidatePath("/[locale]/dashboard","page");return {success:parsed.data.decision==="accept"?"accepted":"rejected",groupId:data??undefined};
}
