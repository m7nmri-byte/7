import type { Attendance, Day, Student } from "./types";
import { dateOf } from "./format";

/**
 * تقريرُ اليوم لمجموعة الحلقة.
 *
 * رسالةٌ تُقرأ في واتساب لا شاشةٌ في برنامج: أرقامُها هنديّةٌ
 * وتاريخُها هجريّ، كما يُكتب في مجموعات الحلقات. وهي تذكر من
 * غاب ومن استأذن ومن تأخّر — ولا تذكر الحاضرين، فحضورُهم
 * الأصل.
 */
const nf = new Intl.NumberFormat("ar-SA-u-nu-arab");

const hijri = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura-nu-arab", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** «الأحد، ٤ رجب ١٤٤٨هـ» */
export function hijriDay(iso: string): string {
  const parts = hijri.formatToParts(dateOf(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("weekday")}، ${get("day")} ${get("month")} ${get("year")}هـ`;
}

const GROUPS: { key: Attendance; title: string }[] = [
  { key: "absent", title: "الغائبون" },
  { key: "excused", title: "المستأذنون" },
  { key: "late", title: "المتأخرون" },
];

export function dayReport({
  circle,
  teachers,
  students,
  days,
  day,
}: {
  circle: string;
  teachers: string;
  students: Student[];
  /** قيدُ كلّ طالبٍ في هذا اليوم */
  days: Map<string, Day>;
  day: string;
}): string {
  const head = [`الحلقة: ${circle}`];
  if (teachers) head.push(`المعلم: ${teachers}`);
  head.push(`اليوم: ${hijriDay(day)}`);

  const blocks = GROUPS.map(({ key, title }) => {
    const names = students
      .filter((s) => days.get(s.id)?.attendance === key)
      .map((s) => s.name);

    const body = names.length
      ? names.map((n, i) => `${nf.format(i + 1)}. ${n}`).join("\n")
      : "لا يوجد";

    return `${title} (${nf.format(names.length)}):\n${body}`;
  });

  return [head.join("\n"), ...blocks].join("\n\n");
}
