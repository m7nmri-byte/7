import type { Attendance, Day } from "./types";
import { RECITES } from "./types";

/** أرقام لاتينية مع لغةٍ عربية — كبقيّة أنظمة الموقع */
const nf = new Intl.NumberFormat("ar-SA-u-nu-latn");
export const num = (n: number) => nf.format(Number(n) || 0);
export const pct = (n: number) => `${Math.round(n)}%`;

/* ===================== أيّام ===================== */

export function today(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** تاريخٌ من نصّ يوم، ظهرًا — فلا يزحزحه فرق التوقيت ليومٍ كامل */
export const dateOf = (iso: string) => new Date(`${iso}T12:00:00`);

export function addDays(iso: string, n: number): string {
  const d = dateOf(iso);
  d.setDate(d.getDate() + n);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function daysBetween(from: string, to: string): number {
  return Math.round((dateOf(to).getTime() - dateOf(from).getTime()) / 86_400_000);
}

const dayFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const shortFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  day: "numeric",
  month: "short",
});

const weekdayFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", { weekday: "long" });

export const fmtDay = (iso: string) => dayFmt.format(dateOf(iso));
export const fmtShort = (iso: string) => shortFmt.format(dateOf(iso));
export const fmtWeekday = (iso: string) => weekdayFmt.format(dateOf(iso));

/** اسمٌ للقرب: اليوم، أمس، غدًا، ثم التاريخ صريحًا */
export function relDay(iso: string): string {
  const d = daysBetween(iso, today());
  if (d === 0) return "اليوم";
  if (d === 1) return "أمس";
  if (d === -1) return "غدًا";
  return fmtDay(iso);
}

export const isFuture = (iso: string) => daysBetween(today(), iso) > 0;

/* ===================== حصاد ===================== */

export type Tally = Record<Attendance, number> & { marked: number; total: number };

export function tally(days: Day[], total: number): Tally {
  const out: Tally = {
    present: 0,
    late: 0,
    excused: 0,
    absent: 0,
    marked: 0,
    total,
  };
  for (const d of days) {
    if (!d.attendance) continue;
    out[d.attendance]++;
    out.marked++;
  }
  return out;
}

/**
 * نسبة الحضور: الحاضر والمتأخّر حضور، والمستأذن لا يُحسب عليه
 * ولا له — فيُرفع من المقام. ولو عُدّ غيابًا لظُلم من استأذن
 * بعذر، ولو عُدّ حضورًا لاستوى من جاء ومن لم يجئ.
 */
export function attendanceRate(days: Day[]): number | null {
  let counted = 0;
  let came = 0;
  for (const d of days) {
    if (!d.attendance || d.attendance === "excused") continue;
    counted++;
    if (RECITES.includes(d.attendance)) came++;
  }
  return counted ? (came / counted) * 100 : null;
}

/** آخر يومٍ سُجّل فيه مدًى — وصلَ فيه الطالب إلى ما وصل */
export function lastRecited(days: Day[]): Day | null {
  const withWork = days
    .filter((d) => d.mem_from_s !== null || d.rev_from_s !== null)
    .sort((a, b) => b.day.localeCompare(a.day));
  return withWork[0] ?? null;
}

/** سلسلة الحضور المتّصلة من آخر يومٍ سُجّل */
export function streak(days: Day[]): number {
  const sorted = [...days]
    .filter((d) => d.attendance)
    .sort((a, b) => b.day.localeCompare(a.day));
  let n = 0;
  for (const d of sorted) {
    if (d.attendance && RECITES.includes(d.attendance)) n++;
    else if (d.attendance === "excused") continue;
    else break;
  }
  return n;
}

export const dayKey = (studentId: string, day: string) => `${studentId}|${day}`;

export function byStudentDay(days: Day[]): Map<string, Day> {
  const out = new Map<string, Day>();
  for (const d of days) out.set(dayKey(d.student_id, d.day), d);
  return out;
}

