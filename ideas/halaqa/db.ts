import { supabase } from "@/lib/supabase";
import { reportWrite } from "@/lib/failures";
import type { Circle, CircleTeacher, Day, Plan, Settings, Student, Teacher } from "./types";

/** عطب كتابةٍ يُبلَّغ سجلّ النظام ثم يُرفع — فلا يمضي بصمت */
function fail(message: string) {
  reportWrite("halaqa", message);
  return new Error(message);
}

async function all<T>(table: string, order: string, asc = true): Promise<T[]> {
  const { data, error } = await supabase.from(table).select("*").order(order, { ascending: asc });
  if (error) throw fail(error.message);
  return (data ?? []) as T[];
}

export const fetchCircles = () => all<Circle>("hal_circles", "sort_order");
export const fetchTeachers = () => all<Teacher>("hal_teachers", "name");
export const fetchStudents = () => all<Student>("hal_students", "sort_order");
export const fetchPlans = () => all<Plan>("hal_plans", "created_at", false);

export async function fetchLinks(): Promise<CircleTeacher[]> {
  const { data, error } = await supabase.from("hal_circle_teachers").select("*");
  if (error) throw fail(error.message);
  return (data ?? []) as CircleTeacher[];
}

/**
 * أيّامٌ محدودة لا كلّها.
 *
 * السجلّ يطول بالسنين، وشاشة التحضير لا تحتاج إلّا ما قَرُب.
 * فتُجلب نافذةٌ حول اليوم المعروض، وما وراءها يُطلب حين يُطلب.
 */
export async function fetchDays(from: string, to: string): Promise<Day[]> {
  const { data, error } = await supabase
    .from("hal_days")
    .select("*")
    .gte("day", from)
    .lte("day", to)
    .order("day", { ascending: false });
  if (error) throw fail(error.message);
  return (data ?? []) as Day[];
}

export async function fetchStudentDays(studentId: string): Promise<Day[]> {
  const { data, error } = await supabase
    .from("hal_days")
    .select("*")
    .eq("student_id", studentId)
    .order("day", { ascending: false });
  if (error) throw fail(error.message);
  return (data ?? []) as Day[];
}

export async function fetchSettings(): Promise<Settings | null> {
  const { data, error } = await supabase.from("hal_settings").select("*").maybeSingle();
  if (error) throw fail(error.message);
  return (data as Settings) ?? null;
}

export async function saveSettings(patch: Partial<Settings>) {
  const { error } = await supabase.from("hal_settings").update(patch).eq("id", true);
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
 * قيدُ اليوم: يُنشأ إن لم يكن، ويُعدَّل إن كان.
 *
 * المفتاح (الطالب، اليوم) فريدٌ في الجدول، فالإدراج مع
 * onConflict يكفي — ولا يُقرأ أوّلًا ثمّ يُكتب، إذ قد يسبق
 * نقرٌ آخر بينهما فيضيع أحدهما.
 */
export async function putDay(studentId: string, day: string, values: Record<string, unknown>) {
  const { error } = await supabase
    .from("hal_days")
    .upsert({ student_id: studentId, day, ...values }, { onConflict: "student_id,day" });
  if (error) throw fail(error.message);
}

/**
 * مسحٌ بالجملة — لـ«مسح سجلّ الحلقة» في الإعدادات.
 *
 * تُفرَّغ أعمدةٌ من أيّام طلّابٍ بأعيانهم، أو تُحذف صفوفُهم.
 * ولا يُنادى بقائمةٍ فارغة: `in()` على لا شيءٍ يمسّ كلَّ شيء.
 */
export async function clearDays(studentIds: string[], values: Record<string, unknown>) {
  if (!studentIds.length) return;
  const { error } = await supabase.from("hal_days").update(values).in("student_id", studentIds);
  if (error) throw fail(error.message);
}

export async function dropRows(table: string, column: string, ids: string[]) {
  if (!ids.length) return;
  const { error } = await supabase.from(table).delete().in(column, ids);
  if (error) throw fail(error.message);
}

/** الخطّة تُضاف ولا تُعدَّل — فيبقى ما قبلها سجلًّا */
export async function addPlan(studentId: string, body: string) {
  const { error } = await supabase.from("hal_plans").insert({ student_id: studentId, body });
  if (error) throw fail(error.message);
}

export async function setCircleTeachers(circleId: string, teacherIds: string[]) {
  const del = await supabase.from("hal_circle_teachers").delete().eq("circle_id", circleId);
  if (del.error) throw fail(del.error.message);
  if (!teacherIds.length) return;
  const ins = await supabase
    .from("hal_circle_teachers")
    .insert(teacherIds.map((teacher_id) => ({ circle_id: circleId, teacher_id })));
  if (ins.error) throw fail(ins.error.message);
}
