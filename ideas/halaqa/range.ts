import type { Day, Track } from "./types";
import type { Spot } from "./quran";
import { valid } from "./quran";

/**
 * المدى: من أين إلى أين.
 *
 * وقواعد اقتراحه هي ما يجعل التحضير سريعًا:
 *  · لا يُملأ حقلٌ من تلقائه: تبقى الحقول فارغةً حتى تُكتب.
 *  · ويومُ غدٍ يُقترح عليه ما يلي وقوفه أمس.
 * والمقترَح يُعرض زرًّا بجانب الحقل — فمن وافقه نقره، ومن
 * خالفه كتب ما شاء. وملءٌ تلقائيّ يُسرع من يوافقه ويُعنت من
 * يخالفه.
 */
export type Range = { from: Spot | null; to: Spot | null };

export const EMPTY: Range = { from: null, to: null };

/** هل الموضعان واحد؟ — يُعرف به هل تبدّل ما في الحقل فيُرفع */
export const sameSpot = (a: Spot | null, b: Spot | null) =>
  (a?.s ?? null) === (b?.s ?? null) && (a?.a ?? null) === (b?.a ?? null);

export const sameRange = (a: Range, b: Range) =>
  sameSpot(a.from, b.from) && sameSpot(a.to, b.to);

/** مفتاحٌ يصف ما في المدى — يُركَّب عليه الحقل فيُستأنف إن تبدّل من خارجه */
export const rangeKey = (r: Range) =>
  `${r.from?.s ?? 0}:${r.from?.a ?? 0}-${r.to?.s ?? 0}:${r.to?.a ?? 0}`;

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
  /*
   * السورةُ تُحفظ ولو لم تُكتب آيتها بعد: فهي تُختار أوّلًا ثمّ
   * تُكتب الآية. ولو أُسقطت هنا لمُحيت من الحقل بعد اختيارها.
   * والموضعُ الناقص (a = 0) لا يجوز valid() فلا يُعرض ولا يُعدّ.
   */
  return {
    from: fs ? { s: fs, a: fa ?? 0 } : null,
    to: ts ? { s: ts, a: ta ?? 0 } : null,
  };
}

export function rangeValues(
  track: Track,
  assigned: boolean,
  range: Range,
): Record<string, number | null> {
  const c = cols(track, assigned);
  return {
    [c.fs]: range.from?.s || null,
    [c.fa]: range.from?.a || null,
    [c.ts]: range.to?.s || null,
    [c.ta]: range.to?.a || null,
  };
}

/* ===================== ما سبق ===================== */

/**
 * آخرُ يومٍ دُوّن فيه هذا الجانب قبل هذا اليوم.
 *
 * لا اليومُ السابقُ مباشرةً: فقد يغيب الطالب أيامًا ثمّ يعود،
 * ويبقى آخرُ ما سمّعه هو آخرَ ما سمّع. ومنه يُعرف أين وقف.
 */
export function lastSession(
  days: Day[],
  studentId: string,
  track: Track,
  beforeDay: string,
): Day | null {
  const mine = days
    .filter((d) => d.student_id === studentId && d.day < beforeDay)
    .sort((a, b) => b.day.localeCompare(a.day));

  for (const d of mine) if (valid(readRange(d, track).from)) return d;
  return null;
}
