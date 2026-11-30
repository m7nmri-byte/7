import { supabase } from "@/lib/supabase";
import { reportWrite } from "@/lib/failures";
import type { Note, Settings, Task, Topic } from "./types";

/** عطب كتابةٍ يُبلَّغ سجلّ النظام ثم يُرفع — فلا يمضي بصمت */
function fail(message: string) {
  reportWrite("masarat", message);
  return new Error(message);
}

export async function fetchTopics(): Promise<Topic[]> {
  const { data, error } = await supabase
    .from("msr_topics")
    .select("*")
    .order("is_pinned", { ascending: false })
    .order("sort_order", { ascending: true })
    .order("updated_at", { ascending: false });
  if (error) throw fail(error.message);
  return (data ?? []) as Topic[];
}

export async function fetchNotes(): Promise<Note[]> {
  const { data, error } = await supabase
    .from("msr_notes")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw fail(error.message);
  return (data ?? []) as Note[];
}

export async function fetchTasks(): Promise<Task[]> {
  const { data, error } = await supabase
    .from("msr_tasks")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw fail(error.message);
  return (data ?? []) as Task[];
}

export async function fetchSettings(): Promise<Settings | null> {
  const { data, error } = await supabase.from("msr_settings").select("*").maybeSingle();
  if (error) throw fail(error.message);
  return (data as Settings) ?? null;
}

export async function saveSettings(patch: Partial<Settings>) {
  const { error } = await supabase.from("msr_settings").update(patch).eq("id", true);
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
