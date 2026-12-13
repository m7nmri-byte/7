import type { Day, Track } from "./types";
import type { Spot } from "./quran";
import { ayahCount, before, endOf, next, valid } from "./quran";

/**
 * المدى: من أين إلى أين.
 *
 * وقواعد اقتراحه هي ما يجعل التحضير سريعًا:
 *  · اختيارُ سورةٍ وحدها يعني السورة كاملة — أو من حيث وقف أمس
 *    إلى آخرها إن كان وقوفه في السورة نفسها.
 *  · تثبيتُ «من» يجعل «إلى» يبدأ منه، فلا يُختار ما قبله.
 *  · ويومُ غدٍ يبدأ حيث انتهى يومُ أمس.
 * وكلُّ ذلك اقتراحٌ يُكتب في الحقول، لا قيدٌ يمنع — فللمعلّم أن
 * يضع ما شاء متى شاء.
 */
export type Range = { from: Spot | null; to: Spot | null };

export const EMPTY: Range = { from: null, to: null };

/* ===================== قراءةٌ من صفّ اليوم وكتابةٌ فيه ===================== */

const cols = (track: Track, assigned: boolean) => {
  const p = assigned ? `asg_${track}` : track;
  return {
    fs: `${p}_from_s`,
    fa: `${p}_from_a`,
    ts: `${p}_to_s`,
    ta: `${p}_to_a`,
  } as const;
};

export function readRange(day: Day | null, track: Track, assigned = false): Range {
  if (!day) return EMPTY;
  const c = cols(track, assigned);
  const row = day as unknown as Record<string, number | null>;
  const fs = row[c.fs];
  const fa = row[c.fa];
  const ts = row[c.ts];
  const ta = row[c.ta];
  return {
    from: fs && fa ? { s: fs, a: fa } : null,
    to: ts && ta ? { s: ts, a: ta } : null,
  };
}

export function rangeValues(
  track: Track,
  assigned: boolean,
  range: Range,
): Record<string, number | null> {
  const c = cols(track, assigned);
  return {
    [c.fs]: range.from?.s ?? null,
    [c.fa]: range.from?.a ?? null,
    [c.ts]: range.to?.s ?? null,
    [c.ta]: range.to?.a ?? null,
  };
}

/* ===================== الاقتراح ===================== */

/**
 * آخرُ موضعٍ بلغه الطالب في هذا الجانب قبل هذا اليوم.
 * يُؤخذ من آخر يومٍ سُجّل فيه مدًى، لا من اليوم السابق مباشرةً —
 * فقد يغيب الطالب أيامًا ثم يعود، ويبقى وقوفُه حيث وقف.
 */
export function lastStop(
  days: Day[],
  studentId: string,
  track: Track,
  beforeDay: string,
  /**
   * أين وصل حفظُه قبل أن يدخل النظام.
   *
   * مَن التحق وقد حفظ نصف المصحف لا يُقترح عليه أن يبدأ من
   * الفاتحة. فإذا خلا سجلّه رُجع إلى ما كتبه المعلّم في بياناته،
   * ثمّ لا يُرجع إليه بعد أوّل يومٍ يُسجَّل — فالسجلّ أصدق.
   */
  fallback: Spot | null = null,
): Spot | null {
  const mine = days
    .filter((d) => d.student_id === studentId && d.day < beforeDay)
    .sort((a, b) => b.day.localeCompare(a.day));

  for (const d of mine) {
    const r = readRange(d, track);
    if (valid(r.to)) return r.to;
    if (valid(r.from)) return r.from;
  }
  return valid(fallback) ? fallback : null;
}

/** البداية المقترحة: ما بعد آخر وقوف، وإلّا أوّل المصحف */
export function suggestFrom(stop: Spot | null): Spot {
  if (valid(stop)) return next(stop) ?? stop;
  return { s: 1, a: 1 };
}

/**
 * حين تُختار سورةٌ في «من»: إن كان وقوفُه في هذه السورة نفسها
 * فمن حيث وقف، وإلّا فمن أوّلها. والنهاية آخرُ السورة — وهو
 * معنى «وضعتُ اسم السورة وحدها».
 */
export function onPickFromSurah(s: number, stop: Spot | null): Range {
  const after = valid(stop) ? next(stop) : null;
  const from: Spot = after && after.s === s ? after : { s, a: 1 };
  return { from, to: endOf(s) };
}

/** حين تتبدّل آية البداية: النهاية لا تسبقها، وتُردّ إلى آخر السورة */
export function onPickFromAyah(range: Range, a: number): Range {
  const from: Spot = { s: range.from?.s ?? 1, a };
  const to = range.to && !before(range.to, from) ? range.to : endOf(from.s);
  return { from, to };
}

/** سورة النهاية لا تسبق سورة البداية، والآية تُردّ إلى آخرها */
export function onPickToSurah(range: Range, s: number): Range {
  const from = range.from;
  const to: Spot = { s, a: ayahCount(s) };
  if (from && from.s === s && from.a > to.a) return { from, to: endOf(s) };
  return { from, to };
}

export function onPickToAyah(range: Range, a: number): Range {
  const to: Spot = { s: range.to?.s ?? range.from?.s ?? 1, a };
  return { from: range.from, to };
}

/** السور التي تصلح للنهاية: ما لا يسبق سورة البداية */
export const toSurahFloor = (range: Range) => range.from?.s ?? 1;

/** الآيات التي تصلح للنهاية: ما لا يسبق آية البداية في سورتها */
export function toAyahFloor(range: Range): number {
  if (range.from && range.to && range.from.s === range.to.s) return range.from.a;
  return 1;
}
