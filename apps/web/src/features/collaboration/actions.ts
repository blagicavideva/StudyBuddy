"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { databaseError, type ActionResult } from "@/lib/action-result";

const eventSchema=z.object({groupId:z.uuid(),title:z.string().trim().min(3).max(120),description:z.string().max(2000).default(""),startsAt:z.iso.datetime(),endsAt:z.iso.datetime().optional().or(z.literal("")),location:z.string().max(200).default(""),meetingUrl:z.union([z.literal(""),z.url().refine(v=>/^https?:\/\//.test(v))]).default("")});
const messageSchema=z.object({groupId:z.uuid(),content:z.string().trim().min(1).max(4000)});
const taskSchema=z.object({groupId:z.uuid(),title:z.string().trim().min(3).max(160),description:z.string().max(2000).default(""),dueAt:z.iso.datetime().optional().or(z.literal(""))});
async function notify(supabase: Awaited<ReturnType<typeof createClient>>,groupId:string,kind:"event"|"message"|"task",title:string,body:string){
  await supabase.rpc("notify_group",{p_group_id:groupId,p_kind:kind,p_title:title,p_body:body,p_href:`/groups/${groupId}`});
}
export async function createEvent(input:unknown):Promise<ActionResult>{
 const p=eventSchema.safeParse(input);if(!p.success)return {error:"invalidInput"};const s=await createClient();const v=p.data;
 const {error}=await s.from("group_events").insert({group_id:v.groupId,title:v.title,description:v.description,starts_at:v.startsAt,ends_at:v.endsAt||null,location:v.location,meeting_url:v.meetingUrl||null});if(error)return databaseError(error);
 await notify(s,v.groupId,"event",v.title,v.location);revalidatePath(`/groups/${v.groupId}`);revalidatePath("/[locale]/dashboard","page");return {success:true};
}
export async function sendMessage(input:unknown):Promise<ActionResult>{
 const p=messageSchema.safeParse(input);if(!p.success)return {error:"invalidInput"};const s=await createClient();const {error}=await s.from("group_messages").insert({group_id:p.data.groupId,content:p.data.content});if(error)return databaseError(error);
 await notify(s,p.data.groupId,"message","Novo sporočilo",p.data.content.slice(0,120));revalidatePath(`/groups/${p.data.groupId}`);revalidatePath("/[locale]/dashboard","page");return {success:true};
}
export async function createTask(input:unknown):Promise<ActionResult>{
 const p=taskSchema.safeParse(input);if(!p.success)return {error:"invalidInput"};const s=await createClient();const v=p.data;const {error}=await s.from("group_tasks").insert({group_id:v.groupId,title:v.title,description:v.description,due_at:v.dueAt||null});if(error)return databaseError(error);
 await notify(s,v.groupId,"task",v.title,v.description);revalidatePath(`/groups/${v.groupId}`);revalidatePath("/[locale]/dashboard","page");return {success:true};
}
export async function completeTask(input:unknown):Promise<ActionResult>{
 const p=z.object({id:z.uuid(),groupId:z.uuid(),completed:z.boolean()}).safeParse(input);if(!p.success)return {error:"invalidInput"};const s=await createClient();const {error}=await s.rpc("set_group_task_completion",{p_task_id:p.data.id,p_completed:p.data.completed});if(error)return databaseError(error);revalidatePath(`/groups/${p.data.groupId}`);return {success:true};
}
