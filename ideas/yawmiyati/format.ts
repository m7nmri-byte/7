import type { Entry } from "./types";

/* ===================== تواريخ ===================== */

/**
 * أرقام لاتينية مع لغةٍ عربية — كبقيّة أنظمة الموقع، فلا تختلط
 * صورتان للرقم في شاشةٍ واحدة.
 */
const nf = new Intl.NumberFormat("ar-SA-u-nu-latn");
export const num = (n: number) => nf.format(Number(n) || 0);

/**
 * يوم اليوم بالتوقيت المحليّ.
 *
 * toISOString يحوّل إلى UTC، فيصير ما كُتب ليلةَ الثلاثاء في
 * الرياض مؤرَّخًا بالاثنين. والدفتر يؤرَّخ بيوم صاحبه لا بخطّ
 * غرينتش.
 */
export function today(): string {
  return dayOf(new Date());
}

export function dayOf(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** تاريخٌ من نصّ يوم، ظهرًا — فلا يزحزحه فرق التوقيت ليومٍ كامل */
export const dateOf = (iso: string) => new Date(`${iso}T12:00:00`);

const dayFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const shortFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  day: "numeric",
  month: "short",
});

const weekdayFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  weekday: "long",
});

const monthFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  month: "long",
  year: "numeric",
});

const timeFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  hour: "numeric",
  minute: "2-digit",
});

export const fmtDay = (iso: string) => dayFmt.format(dateOf(iso));
export const fmtShort = (iso: string) => shortFmt.format(dateOf(iso));
export const fmtWeekday = (iso: string) => weekdayFmt.format(dateOf(iso));
export const fmtMonth = (y: number, m: number) => monthFmt.format(new Date(y, m, 15));
export const fmtTime = (ts: string) => timeFmt.format(new Date(ts));

/** فرق الأيام بين يومين — موجبٌ إن كان الأول أقدم */
export function daysBetween(from: string, to: string): number {
  const ms = dateOf(to).getTime() - dateOf(from).getTime();
  return Math.round(ms / 86_400_000);
}

/** اسمٌ للقرب: اليوم، أمس، ثم التاريخ صريحًا */
export function relDay(iso: string): string {
  const d = daysBetween(iso, today());
  if (d === 0) return "اليوم";
  if (d === 1) return "أمس";
  if (d === 2) return "أوّل أمس";
  if (d > 2 && d < 7) return `قبل ${num(d)} أيام`;
  if (d === -1) return "غدًا";
  return fmtDay(iso);
}

export const addDays = (iso: string, n: number) => {
  const d = dateOf(iso);
  d.setDate(d.getDate() + n);
  return dayOf(d);
};

/* ===================== نصّ ===================== */

/** عدد الكلمات — ما فصلته مسافةٌ أو سطر */
export function words(text: string): number {
  const t = (text ?? "").trim();
  return t ? t.split(/\s+/).length : 0;
}

/** دقائق القراءة — مئتا كلمة في الدقيقة، وأدناه دقيقة */
export const readMinutes = (w: number) => Math.max(1, Math.round(w / 200));

/**
 * الوسوم تُستخرج من النصّ لا تُخزَّن.
 * الوسم كلمةٌ بعد # تقبل العربية والأرقام والشرطة السفليّة،
 * وتقف عند أوّل مسافةٍ أو علامة. ولا يُعدّ وسمًا ما لصق بكلمةٍ
 * قبله، فلا تصير روابط العناوين وسومًا.
 */
const TAG_RE = /(?:^|[\s(\[،,.!؟?؛:"'])#([\p{L}\p{N}_]{1,40})/gu;

export function tagsOf(body: string): string[] {
  const out: string[] = [];
  for (const m of (body ?? "").matchAll(TAG_RE)) {
    if (!out.includes(m[1])) out.push(m[1]);
  }
  return out;
}

/** مقتطفٌ من أوّل الكلام، بلا كسرٍ في منتصف كلمة */
export function excerpt(body: string, max = 150): string {
  const flat = (body ?? "").replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return (sp > max * 0.6 ? cut.slice(0, sp) : cut) + "…";
}

/**
 * تطبيعٌ للبحث العربيّ.
 *
 * من كتب (احمد) يريد (أحمد)، ومن كتب (مدرسه) يريد (مدرسة). والبحث
 * الحرفيّ يخذله في دفترٍ كُتب على عجل. فتُوحَّد صور الألف والياء
 * والتاء المربوطة، وتُسقط الحركات والتطويل.
 */
export function normalize(text: string): string {
  return (text ?? "")
    .replace(/[ً-ْـ]/g, "")
    .replace(/[آأإٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .toLowerCase();
}

/** عنوانٌ للسطر: ما كتبه صاحبه، وإلّا أوّل سطرٍ من المتن */
export function headline(e: Entry): string {
  const t = (e.title ?? "").trim();
  if (t) return t;
  const first = (e.body ?? "").split(/\r?\n/).find((l) => l.trim());
  return first ? excerpt(first, 60) : "بلا عنوان";
}

/* ===================== المزاج ===================== */

export const MOODS: { v: number; label: string; face: string; tone: string }[] = [
  { v: 1, label: "ضيّق", face: "😖", tone: "#d4716e" },
  { v: 2, label: "فاتر", face: "😕", tone: "#b08a5a" },
  { v: 3, label: "عاديّ", face: "😐", tone: "#9b9aa6" },
  { v: 4, label: "طيّب", face: "🙂", tone: "#8fb98f" },
  { v: 5, label: "منشرح", face: "😄", tone: "#58b08a" },
];

export const moodOf = (v: number | null) => MOODS.find((m) => m.v === v) ?? null;

/* ===================== تجميع ===================== */

/** الكتابات بيومها — مفتاحٌ لكل يومٍ فيه كتابة */
export function byDay(entries: Entry[]): Map<string, Entry[]> {
  const map = new Map<string, Entry[]>();
  for (const e of entries) {
    const list = map.get(e.entry_date);
    if (list) list.push(e);
    else map.set(e.entry_date, [e]);
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.created_at.localeCompare(b.created_at));
  }
  return map;
}

export const wordsOn = (list: Entry[] | undefined) =>
  (list ?? []).reduce((s, e) => s + words(e.body), 0);

/**
 * شدّة اليوم في التقويم: خمس درجات من لا شيء إلى يومٍ طويل.
 * العتبات ثابتة لا نسبيّة — فلا يتبدّل لون يومٍ ماضٍ لأنّ يومًا
 * جديدًا كان أطول منه.
 */
export function heat(w: number): 0 | 1 | 2 | 3 | 4 {
  if (w === 0) return 0;
  if (w < 40) return 1;
  if (w < 120) return 2;
  if (w < 300) return 3;
  return 4;
}

/* ===================== التقويم ===================== */

/**
 * شبكة الشهر: ستّة أسابيع تبدأ من الأحد كأسبوع السعودية،
 * محشوّةً بأيام الشهرين المجاورين فلا تتقافز الخانات.
 */
export function monthGrid(year: number, month: number): { iso: string; inMonth: boolean }[] {
  const first = new Date(year, month, 1);
  const start = new Date(first);
  start.setDate(1 - first.getDay());

  const out: { iso: string; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    out.push({ iso: dayOf(d), inMonth: d.getMonth() === month });
  }
  return out;
}

export const WEEKDAYS = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];

/* ===================== المواظبة ===================== */

/**
 * سلسلة الكتابة.
 *
 * السلسلة الجارية لا تنكسر بيومٍ لم ينتهِ بعد: من كتب أمس ولم
 * يكتب اليوم بعدُ فسلسلته قائمة حتى ينقضي يومه. ولولا ذلك
 * لأظهر الدفتر صفرًا كل صباح.
 */
export function streaks(dates: Set<string>): { current: number; longest: number; total: number } {
  const sorted = [...dates].sort();
  if (sorted.length === 0) return { current: 0, longest: 0, total: 0 };

  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    run = daysBetween(sorted[i - 1], sorted[i]) === 1 ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  const last = sorted[sorted.length - 1];
  const gap = daysBetween(last, today());
  let current = 0;
  if (gap === 0 || gap === 1) {
    current = 1;
    for (let i = sorted.length - 1; i > 0; i--) {
      if (daysBetween(sorted[i - 1], sorted[i]) === 1) current++;
      else break;
    }
  }

  return { current, longest, total: sorted.length };
}

/**
 * «في مثل هذا اليوم»: ما كُتب في اليوم نفسه من شهورٍ أو سنين
 * مضت. الدفتر يصير ذا قيمةٍ حين يُعيد عليك ما نسيته.
 */
export function onThisDay(entries: Entry[], iso: string): Entry[] {
  const ref = dateOf(iso);
  const d = ref.getDate();
  const m = ref.getMonth();
  const y = ref.getFullYear();

  return entries
    .filter((e) => {
      if (e.entry_date === iso) return false;
      const t = dateOf(e.entry_date);
      if (t.getDate() !== d) return false;
      return t.getFullYear() < y || (t.getFullYear() === y && t.getMonth() < m);
    })
    .sort((a, b) => b.entry_date.localeCompare(a.entry_date));
}
