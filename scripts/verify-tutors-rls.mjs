import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const env=Object.fromEntries(readFileSync("apps/web/.env.local","utf8").split(/\r?\n/).filter(x=>x&&!x.startsWith("#")).map(x=>{const i=x.indexOf("=");return [x.slice(0,i),x.slice(i+1)];}));
if(!env.NEXT_PUBLIC_SUPABASE_URL?.startsWith("http://127.0.0.1:"))throw new Error("RLS tests require local Supabase.");
const admin=createClient(env.NEXT_PUBLIC_SUPABASE_URL,env.SUPABASE_SECRET_KEY,{auth:{persistSession:false}});
const programId="20000000-0000-4000-8000-000000000001",emails=[`tutor-${randomUUID()}@rls.test`,`student-${randomUUID()}@rls.test`,`outsider-${randomUUID()}@rls.test`],ids=[];
const ok=(r)=>{if(r.error)throw r.error;return r.data;};
async function newUser(email){const user=ok(await admin.auth.admin.createUser({email,password:"StrongTest123!",email_confirm:true})).user;ids.push(user.id);return user;}
async function client(email){const c=createClient(env.NEXT_PUBLIC_SUPABASE_URL,env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false}});ok(await c.auth.signInWithPassword({email,password:"StrongTest123!"}));return c;}
try{
 const [tutor,student,outsider]=await Promise.all(emails.map(newUser));
 for(const user of [tutor,student,outsider])ok(await admin.from("profiles").update({faculty_id:"10000000-0000-4000-8000-000000000001",program_id:programId,study_year:1}).eq("id",user.id));
 const catalog=ok(await admin.from("program_subjects").select("id,subject_id,study_year").eq("program_id",programId).eq("academic_year","2026/2027"));
 assert.deepEqual(new Set(catalog.map(x=>x.study_year)),new Set([1,2,3]),"all programme years exist in the source catalogue");
 const offering=catalog.find(x=>x.study_year===1),olderOrLaterOffer=catalog.find(x=>x.study_year===3);
 assert.ok(offering&&olderOrLaterOffer);
 const [tc,sc,oc]=await Promise.all(emails.map(client));
 const visibleYears=ok(await sc.from("program_subjects").select("study_year").eq("program_id",programId).eq("academic_year","2026/2027"));assert.deepEqual(new Set(visibleYears.map(x=>x.study_year)),new Set([1,2,3]),"current year does not filter catalogue access");
 ok(await sc.rpc("update_student_profile_v2",{p_display_name:"Student Test",p_faculty_id:"10000000-0000-4000-8000-000000000001",p_program_id:programId,p_study_year:1,p_study_track:null,p_subjects:[{id:offering.subject_id,purpose:"studying"},{id:olderOrLaterOffer.subject_id,purpose:"help"}]}));
 const chosen=ok(await sc.from("user_subjects").select("subject_id,purpose").eq("user_id",student.id));assert.equal(chosen.length,2,"student can select courses across different programme years");
 ok(await tc.rpc("save_tutor_profile",{p_program_id:programId,p_is_active:true,p_bio:"Tutor test",p_experience:"Test knowledge",p_availability:"Weekends",p_meeting_mode:"either",p_offer_ids:[offering.id,olderOrLaterOffer.id]}));
 const requestId=ok(await sc.rpc("submit_tutoring_request",{p_tutor_id:tutor.id,p_program_subject_id:offering.id,p_proposed_at:new Date(Date.now()+86400000).toISOString(),p_message:"Please help me prepare for this subject."}));
 const inbox=ok(await tc.rpc("my_tutoring_requests"));assert.equal(inbox.length,1);assert.equal(inbox[0].id,requestId);
 const hidden=ok(await oc.from("tutoring_requests").select("id"));assert.equal(hidden.length,0,"unrelated users cannot read requests");
 const refused=await oc.rpc("respond_tutoring_request",{p_request_id:requestId,p_accept:true});assert.ok(refused.error,"unrelated user cannot accept a request");
 const groupId=ok(await tc.rpc("respond_tutoring_request",{p_request_id:requestId,p_accept:true}));
 const repeated=ok(await tc.rpc("respond_tutoring_request",{p_request_id:requestId,p_accept:true}));assert.equal(repeated,groupId,"repeated acceptance returns the same group");
 const members=ok(await admin.from("group_members").select("user_id,role").eq("group_id",groupId));assert.deepEqual(new Set(members.map(x=>x.user_id)),new Set([tutor.id,student.id]));
 const group=ok(await admin.from("groups").select("visibility,subject_id").eq("id",groupId).single());assert.equal(group.visibility,"private");assert.equal(group.subject_id,offering.subject_id);
 const rejectedRequest=ok(await sc.rpc("submit_tutoring_request",{p_tutor_id:tutor.id,p_program_subject_id:olderOrLaterOffer.id,p_proposed_at:new Date(Date.now()+172800000).toISOString(),p_message:"I would like to study this course together."}));
 ok(await tc.rpc("respond_tutoring_request",{p_request_id:rejectedRequest,p_accept:false}));
 const rejected=ok(await sc.rpc("my_tutoring_requests"));assert.equal(rejected.find(x=>x.id===rejectedRequest)?.status,"rejected");assert.equal(rejected.find(x=>x.id===rejectedRequest)?.group_id,null,"declining a request does not create a group");
 console.log("PASS: tutor offers are catalogue-bound; requests are private; only the selected tutor can accept; acceptance creates one private group with tutor and student.");
}finally{for(const id of ids)await admin.auth.admin.deleteUser(id);}
