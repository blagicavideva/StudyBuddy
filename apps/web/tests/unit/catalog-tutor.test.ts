import { describe, expect, it } from "vitest";
import { profileSchema } from "../../src/lib/validation/auth";

const base={displayName:"Test Student",facultyId:"10000000-0000-4000-8000-000000000001",programId:"20000000-0000-4000-8000-000000000001",studyYear:1,studyTrack:null,subjectIds:["30000000-0000-4000-8000-000000000006","30000000-0000-4000-8000-000000000026"],subjectPurposes:[{id:"30000000-0000-4000-8000-000000000006",purpose:"studying" as const},{id:"30000000-0000-4000-8000-000000000026",purpose:"help" as const}],meetingMode:"either" as const,studyStyle:"either" as const};
describe("FERI catalogue profile and tutor selection",()=>{
 it("keeps subjects from different programme years available at once",()=>{expect(profileSchema.safeParse(base).success).toBe(true);});
 it("allows an optional IPT specialisation without restricting selected subjects",()=>{expect(profileSchema.safeParse({...base,studyTrack:"BU82"}).success).toBe(true);});
 it("requires a programme and at least one catalogue offer for an active tutor",()=>{expect(profileSchema.safeParse({...base,tutorEnabled:true,tutorOfferIds:[]}).success).toBe(false);expect(profileSchema.safeParse({...base,programId:null,tutorEnabled:true,tutorOfferIds:["11111111-1111-4111-8111-111111111111"]}).success).toBe(false);});
 it("requires tutor details and accepts a complete cross-year offer",()=>{const complete={...base,tutorEnabled:true,tutorOfferIds:["11111111-1111-4111-8111-111111111111"],tutorBio:"Help with programming exercises",tutorExperience:"Completed this course",tutorAvailability:"Weekday evenings"};expect(profileSchema.safeParse(complete).success).toBe(true);expect(profileSchema.safeParse({...complete,tutorBio:"short"}).success).toBe(false);});
});
