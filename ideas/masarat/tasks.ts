import type { Task } from "./types";

/**
 * المهامّ شجرةٌ لا طبقتين.
 *
 * كان البناء يفترض رئيسةً وفرعًا وكفى، والواقع أنّ الفرع يتفرّع:
 * «أنهِ الفصل» تحته «اقرأ»، وتحت «اقرأ» «لخّص». فالعمق مفتوح،
 * والجدول يحتمله أصلًا (parent_id يشير إلى الجدول نفسه) — وإنّما
 * كان الضيق في العرض لا في الحفظ.
 */

/** ترتيب العرض: ما لم يُنجَز أوّلًا، ثم بترتيبه، ثم بأقدميّته */
const order = (a: Task, b: Task) => {
  if (a.done !== b.done) return a.done ? 1 : -1;
  if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
  return a.created_at.localeCompare(b.created_at);
};

export const childrenOf = (tasks: Task[], parent: string | null): Task[] =>
  tasks.filter((t) => (t.parent_id ?? null) === parent).sort(order);

/**
 * كلّ ما تحت المهمّة من فروعٍ وفروعِ فروع.
 *
 * ويُحرس من الدوران: صفٌّ أبوه نفسُه أو حلقةٌ في السلسلة يوقف
 * المرور، فلا تدور الدالّة إلى ما لا نهاية إن اختلّ الحفظ يومًا.
 */
export function descendants(tasks: Task[], id: string): Task[] {
  const out: Task[] = [];
  const seen = new Set<string>([id]);
  const stack = [id];

  while (stack.length) {
    const cur = stack.pop()!;
    for (const t of tasks) {
      if (t.parent_id !== cur || seen.has(t.id)) continue;
      seen.add(t.id);
      out.push(t);
      stack.push(t.id);
    }
  }
  return out;
}

/** تقدّمُ مهمّةٍ: من فروعها كلّها لا من أبنائها المباشرين */
export function progressOf(tasks: Task[], id: string): { done: number; total: number } {
  const kids = descendants(tasks, id);
  return { done: kids.filter((t) => t.done).length, total: kids.length };
}

export function treeProgress(tasks: Task[]): { done: number; total: number } {
  return { done: tasks.filter((t) => t.done).length, total: tasks.length };
}

/** عمقُ المهمّة من جذرها — يُستعمل لحدّ الإزاحة في العرض */
export function depthOf(tasks: Task[], t: Task): number {
  let d = 0;
  let cur = t.parent_id;
  const seen = new Set<string>([t.id]);
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    d++;
    cur = tasks.find((x) => x.id === cur)?.parent_id ?? null;
  }
  return d;
}
