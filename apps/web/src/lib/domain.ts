import type { Database } from "./supabase/database.types";
export type Material = Database["public"]["Tables"]["materials"]["Row"];
export type StudyGroup = Database["public"]["Tables"]["groups"]["Row"];
export type PersonalNote = Database["public"]["Tables"]["personal_notes"]["Row"];
export type MemberCard = Database["public"]["Functions"]["group_member_cards"]["Returns"][number];
