import { supabase } from "@/lib/supabase";
import { reportWrite } from "@/lib/failures";
import type { Entry, Settings } from "./types";

/** عطب كتابةٍ يُبلَّغ سجلّ النظام ثم يُرفع — فلا يمضي بصمت */
function fail(message: string) {
  reportWrite("yawmiyati", message);
  return new Error(message);
}

export async function fetchEntries(): Promise<Entry[]> {
  const { data, error } = await supabase
    .from("yom_entries")
    .select("*")
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw fail(error.message);
  return (data ?? []) as Entry[];
}

export async function fetchSettings(): Promise<Settings | null> {
  const { data, error } = await supabase.from("yom_settings").select("*").maybeSingle();
  if (error) throw fail(error.message);
  return (data as Settings) ?? null;
}

export async function saveSettings(patch: Partial<Settings>) {
  const { error } = await supabase.from("yom_settings").update(patch).eq("id", true);
  if (error) throw fail(error.message);
}

export async function addEntry(row: Partial<Entry>): Promise<Entry> {
  const { data, error } = await supabase.from("yom_entries").insert(row).select().single();
  if (error) throw fail(error.message);
  return data as Entry;
}

export async function patchEntry(id: string, values: Partial<Entry>) {
  const { error } = await supabase.from("yom_entries").update(values).eq("id", id);
  if (error) throw fail(error.message);
}

export async function removeEntry(id: string) {
  const { error } = await supabase.from("yom_entries").delete().eq("id", id);
  if (error) throw fail(error.message);
}
