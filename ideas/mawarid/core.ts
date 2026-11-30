import type { Income, Skill, Source, SourceSkill, SourceStatus, Step } from "./types";
import { STATUS_ORDER } from "./types";
import { daysBetween, monthKey, today } from "./money";

/* ===================== الدخل ===================== */

/** مجموع ما أدخله كل مورد */
export function earnedBySource(income: Income[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const i of income) {
    out.set(i.source_id, (out.get(i.source_id) ?? 0) + Number(i.amount));
  }
  return out;
}

export const sumIncome = (income: Income[]) =>
  income.reduce((s, i) => s + Number(i.amount), 0);

/** الدخل بالشهور — مفتاحٌ YYYY-MM */
export function byMonth(income: Income[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const i of income) {
    const k = monthKey(i.earned_on);
    out.set(k, (out.get(k) ?? 0) + Number(i.amount));
  }
  return out;
}

/**
 * أوّل دخلٍ لكل مورد.
 * يُعرف منه كم استغرق المورد حتى أثمر — وهو أصدق من تاريخ البدء
 * وحده، لأنّ البدء نيّة والإثمار واقع.
 */
export function firstIncomeOf(income: Income[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const i of income) {
    const cur = out.get(i.source_id);
    if (!cur || i.earned_on < cur) out.set(i.source_id, i.earned_on);
  }
  return out;
}

export function lastIncomeOf(income: Income[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const i of income) {
    const cur = out.get(i.source_id);
    if (!cur || i.earned_on > cur) out.set(i.source_id, i.earned_on);
  }
  return out;
}

/* ===================== المهارات ===================== */

/**
 * عائد المهارة.
 *
 * المورد الواحد قد يقوم على عدّة مهارات، فلا يُنسب دخله كاملًا
 * لكلٍّ منها وإلّا صار المجموع أضعاف الحقيقة. يُقسَم عليها
 * بالسويّة: نسبةٌ عادلة ما دمنا لا نعرف وزن كلٍّ منها.
 */
export function earnedBySkill(
  income: Income[],
  links: SourceSkill[],
): Map<string, number> {
  const skillsOf = new Map<string, string[]>();
  for (const l of links) {
    const list = skillsOf.get(l.source_id);
    if (list) list.push(l.skill_id);
    else skillsOf.set(l.source_id, [l.skill_id]);
  }

  const earned = earnedBySource(income);
  const out = new Map<string, number>();
  for (const [sourceId, total] of earned) {
    const skills = skillsOf.get(sourceId);
    if (!skills?.length) continue;
    const share = total / skills.length;
    for (const s of skills) out.set(s, (out.get(s) ?? 0) + share);
  }
  return out;
}

export function sourcesOfSkill(skillId: string, links: SourceSkill[]): Set<string> {
  return new Set(links.filter((l) => l.skill_id === skillId).map((l) => l.source_id));
}

export function skillsOfSource(sourceId: string, links: SourceSkill[]): Set<string> {
  return new Set(links.filter((l) => l.source_id === sourceId).map((l) => l.skill_id));
}

/** مهارةٌ لا يقوم عليها مورد — طاقةٌ معطّلة */
export function idleSkills(skills: Skill[], links: SourceSkill[]): Skill[] {
  const used = new Set(links.map((l) => l.skill_id));
  return skills.filter((s) => !used.has(s.id));
}

/* ===================== الخطوات ===================== */

export function stepsOf(sourceId: string, steps: Step[]): Step[] {
  return steps
    .filter((s) => s.source_id === sourceId)
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      return a.created_at.localeCompare(b.created_at);
    });
}

/** الخطوة التالية: أوّل ما لم يُنجز، والأقرب موعدًا أسبقُ */
export function nextStep(sourceId: string, steps: Step[]): Step | null {
  const open = steps.filter((s) => s.source_id === sourceId && !s.done);
  if (!open.length) return null;
  const dated = open.filter((s) => s.due_date).sort((a, b) => a.due_date!.localeCompare(b.due_date!));
  if (dated.length) return dated[0];
  return open.sort((a, b) => a.sort_order - b.sort_order)[0];
}

export const isOverdue = (s: Step) =>
  !s.done && Boolean(s.due_date) && s.due_date! < today();

export function stepProgress(sourceId: string, steps: Step[]) {
  const mine = steps.filter((s) => s.source_id === sourceId);
  const done = mine.filter((s) => s.done).length;
  return { done, total: mine.length, pct: mine.length ? (done / mine.length) * 100 : 0 };
}

/* ===================== الموارد ===================== */

/** الترتيب المعروض: بالحال، ثم بالدخل، ثم بالاسم */
export function sortSources(sources: Source[], earned: Map<string, number>): Source[] {
  const rank = (s: SourceStatus) => STATUS_ORDER.indexOf(s);
  return [...sources].sort((a, b) => {
    const r = rank(a.status) - rank(b.status);
    if (r !== 0) return r;
    const e = (earned.get(b.id) ?? 0) - (earned.get(a.id) ?? 0);
    if (e !== 0) return e;
    return a.name.localeCompare(b.name, "ar");
  });
}

/**
 * مواردُ تحتاج التفاتًا.
 *
 * أربعة أنواع، وكلٌّ منها سؤالٌ لا لوم:
 *  · خطوةٌ فات موعدها — أتُنجز أم يُزاح موعدها؟
 *  · موردٌ كان يدرّ ثم سكت — أعرَضَ له عارض؟
 *  · متحرّكٌ بلا خطوةٍ تالية — ما الذي بعده؟
 *  · فكرةٌ قديمة لم تُمسّ — أتُبدأ أم يُصرف عنها؟
 */
export type Nudge = {
  kind: "no-step" | "overdue" | "stale" | "quiet";
  source: Source;
  step?: Step;
  days?: number;
};

export function nudges(
  sources: Source[],
  steps: Step[],
  income: Income[] = [],
  staleAfter = 45,
  quietAfter = 60,
): Nudge[] {
  const out: Nudge[] = [];
  const now = today();
  const last = lastIncomeOf(income);

  for (const s of sources) {
    if (s.status === "dropped") continue;

    const open = steps.filter((x) => x.source_id === s.id && !x.done);
    const late = open
      .filter((x) => x.due_date && x.due_date < now)
      .sort((a, b) => a.due_date!.localeCompare(b.due_date!));

    if (late.length) {
      out.push({
        kind: "overdue",
        source: s,
        step: late[0],
        days: daysBetween(late[0].due_date!, now),
      });
      continue;
    }

    /**
     * موردٌ حالُه «يدرّ» ولم يدخل منه شيءٌ منذ شهرين.
     *
     * الحال وصفٌ كتبه صاحبه مرّةً وبقي، والدخل واقعٌ يُسجَّل. فإذا
     * افترقا فالسؤال عن الواقع لا عن الوصف — ولذلك يُقدَّم هذا
     * على ما بعده، إذ موردٌ أثمر ثمّ سكت أولى بالالتفات من فكرةٍ
     * لم تبدأ.
     */
    if (s.status === "earning") {
      const seen = last.get(s.id);
      const quiet = seen ? daysBetween(seen, now) : null;
      if (quiet !== null && quiet >= quietAfter) {
        out.push({ kind: "quiet", source: s, days: quiet });
        continue;
      }
    }

    /**
     * الفكرة تُسأل عن ركودها لا عن خلوّها من خطوة.
     *
     * فكرةٌ كُتبت اليوم بلا خطوات أمرٌ طبيعيّ لا يُنبَّه عليه؛ وإنّما
     * السؤال يأتي حين تطول بها الأيام ولم تُمسّ. ولو قُدّم فحص
     * (لا خطوة تالية) لابتلع كل فكرةٍ جديدة وضجّت الشاشة بما
     * لا يحتاج تصرّفًا.
     */
    if (s.status === "idea") {
      const age = daysBetween(s.updated_at.slice(0, 10), now);
      if (age >= staleAfter) out.push({ kind: "stale", source: s, days: age });
      continue;
    }

    /**
     * السؤال عن الخطوة التالية إنّما يُوجَّه لما هو في الطريق.
     *
     * موردٌ يدرّ ولا خطوة عليه ليس متعثّرًا بل قائمٌ بنفسه — وبعض
     * الموارد لا خطوات لها أصلًا كعائد استثمار. ولو نُبِّه عليه
     * كل يوم لصارت قائمة «ما يحتاج التفاتًا» سجلًّا لكل شيء،
     * فلا يُلتفت إليها. وما سكت منها بعد إدرار فله تنبيهه فوق.
     */
    if (s.status === "preparing" && open.length === 0) {
      out.push({ kind: "no-step", source: s });
    }
  }

  /** الأشدّ إلحاحًا أوّلًا: الفائت، فالساكت، فما لا خطوة له، فالراكد */
  const weight = { overdue: 0, quiet: 1, "no-step": 2, stale: 3 } as const;
  return out.sort(
    (a, b) => weight[a.kind] - weight[b.kind] || (b.days ?? 0) - (a.days ?? 0),
  );
}

/**
 * الفجوة بين المقدَّر والواقع.
 *
 * potential_monthly تقديرٌ كتبه صاحبه، والدخل الشهريّ الفعليّ
 * يُقاس على الأشهر التي مرّت منذ أوّل دخل — لا على عمر الفكرة،
 * وإلّا ظهر كل موردٍ جديد فاشلًا.
 */
export function actualMonthly(sourceId: string, income: Income[]): number {
  const mine = income.filter((i) => i.source_id === sourceId);
  if (!mine.length) return 0;
  const first = mine.reduce((a, i) => (i.earned_on < a ? i.earned_on : a), mine[0].earned_on);
  const months = Math.max(1, daysBetween(first, today()) / 30.44);
  return mine.reduce((s, i) => s + Number(i.amount), 0) / months;
}

/** مجموع ما قد تدرّه الموارد الحيّة شهريًّا بحسب التقدير */
export const potentialTotal = (sources: Source[]) =>
  sources
    .filter((s) => s.status !== "dropped")
    .reduce((s, x) => s + Number(x.potential_monthly), 0);
