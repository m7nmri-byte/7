import { supabase } from "@/lib/supabase";
import { reportWrite } from "@/lib/failures";
import type { Income, Settings, Skill, Source, SourceSkill, Step } from "./types";

/** عطب كتابةٍ يُبلَّغ سجلّ النظام ثم يُرفع — فلا يمضي بصمت */
function fail(message: string) {
  reportWrite("mawarid", message);
  return new Error(message);
}

async function all<T>(table: string, order: string, asc = true): Promise<T[]> {
  const { data, error } = await supabase.from(table).select("*").order(order, { ascending: asc });
  if (error) throw fail(error.message);
  return (data ?? []) as T[];
}

export const fetchSkills = () => all<Skill>("mor_skills", "name");
export const fetchSources = () => all<Source>("mor_sources", "sort_order");
export const fetchSteps = () => all<Step>("mor_steps", "sort_order");
export const fetchIncome = () => all<Income>("mor_income", "earned_on", false);

export async function fetchLinks(): Promise<SourceSkill[]> {
  const { data, error } = await supabase.from("mor_source_skills").select("*");
  if (error) throw fail(error.message);
  return (data ?? []) as SourceSkill[];
}

export async function fetchSettings(): Promise<Settings | null> {
  const { data, error } = await supabase.from("mor_settings").select("*").maybeSingle();
  if (error) throw fail(error.message);
  return (data as Settings) ?? null;
}

export async function saveSettings(patch: Partial<Settings>) {
  const { error } = await supabase.from("mor_settings").update(patch).eq("id", true);
  if (error) throw fail(error.message);
}

export async function save(table: string, row: Record<string, unknown>) {
  const { data, error } = await supabase.from(table).upsert(row).select().single();
  if (error) throw fail(error.message);
  return data;
}

export async function patch(table: string, id: string, values: Record<string, unknown>) {
  const { error } = await supabase.from(table).update(values).eq("id", id);
  if (error) throw fail(error.message);
}

export async function remove(table: string, id: string) {
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) throw fail(error.message);
}

/**
 * ربط المورد بمهاراته: يُكتب الطقم كاملًا لا فرقًا.
 * الجدول بلا مفتاحٍ مستقلّ، فالحذف ثم الإدراج أصدق من محاولة
 * مطابقة ما تغيّر — والطقم صغير.
 */
export async function setSourceSkills(sourceId: string, skillIds: string[]) {
  const del = await supabase.from("mor_source_skills").delete().eq("source_id", sourceId);
  if (del.error) throw fail(del.error.message);
  if (!skillIds.length) return;
  const ins = await supabase
    .from("mor_source_skills")
    .insert(skillIds.map((skill_id) => ({ source_id: sourceId, skill_id })));
  if (ins.error) throw fail(ins.error.message);
}
