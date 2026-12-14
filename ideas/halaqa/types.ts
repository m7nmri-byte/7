/** العمودُ owner_name باقٍ في القاعدة لا يُقرأ: صار المعلّمون جدولًا */
export type Settings = {
  /** بوّابة الطالب: يدخل برقم جواله فيرى تقدّمه */
  portal_open: boolean;
};

export type Circle = {
  id: string;
  name: string;
  /** رابطُ مجموعتها في واتساب — يُفتح بعد تجهيز رسالة اليوم */
  group_link: string | null;
  notes: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type Teacher = {
  id: string;
  name: string;
  phone: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type CircleTeacher = { circle_id: string; teacher_id: string };

export type Student = {
  id: string;
  /** رقمٌ متسلسلٌ يُقرأ ويُنادى به — والسجلُّ معلَّقٌ بـid لا به */
  code: number | null;
  circle_id: string;
  name: string;
  phone: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  notes: string | null;
  /** أين وصل حفظه قبل أن يُسجَّل له يوم — عليه يُبنى أوّل اقتراح */
  reached_s: number | null;
  reached_a: number | null;
  /** كم الحفظ المتقن السابق — وصفٌ بخطّ المعلّم */
  mastered: string | null;
  last_test: string | null;
  last_test_on: string | null;
  is_active: boolean;
  joined_on: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type Attendance = "present" | "late" | "excused" | "absent";
export type Kind = "both" | "memorize" | "review";

export type Day = {
  id: string;
  student_id: string;
  day: string;
  attendance: Attendance | null;
  /** null يعني لم يُختر بعد */
  kind: Kind | null;
  /** ما أنجزه اليوم — موضعان في المصحف لكل جانب */
  mem_from_s: number | null;
  mem_from_a: number | null;
  mem_to_s: number | null;
  mem_to_a: number | null;
  rev_from_s: number | null;
  rev_from_a: number | null;
  rev_to_s: number | null;
  rev_to_a: number | null;
  /** نجومٌ من خمس — والعمودُ القديم rating يبقى في القاعدة بسجلّ ما مضى */
  stars: number | null;
  notes: string | null;
  /** المطلوب في هذا اليوم — كُتب أمس أو اليوم */
  asg_mem_from_s: number | null;
  asg_mem_from_a: number | null;
  asg_mem_to_s: number | null;
  asg_mem_to_a: number | null;
  asg_rev_from_s: number | null;
  asg_rev_from_a: number | null;
  asg_rev_to_s: number | null;
  asg_rev_to_a: number | null;
  created_at: string;
  updated_at: string;
};

/** الخطّة سجلٌّ لا حالة: كلّ حفظٍ صفٌّ جديد */
export type Plan = {
  id: string;
  student_id: string;
  body: string;
  created_at: string;
};

export const ATTENDANCE: Record<Attendance, string> = {
  present: "حاضر",
  late: "متأخّر",
  excused: "مستأذن",
  absent: "غائب",
};

export const ATTENDANCE_TONE: Record<Attendance, string> = {
  present: "var(--q-ok)",
  late: "var(--q-warn)",
  excused: "var(--q-info)",
  absent: "var(--q-danger)",
};

export const ATTENDANCE_ORDER: Attendance[] = ["present", "late", "excused", "absent"];

export const KIND: Record<Kind, string> = {
  both: "حفظ ومراجعة",
  memorize: "حفظ",
  review: "مراجعة",
};

/**
 * نوعُ الدرس مُركَّبٌ من جانبين، فيُقرأ ويُكتب بهما.
 * والزرّان في الشاشة هما الاختيار نفسه، لا وصفٌ لاختيارٍ سابق.
 */
export const hasTrack = (kind: Kind | null, track: Track): boolean =>
  kind === "both" || kind === (track === "mem" ? "memorize" : "review");

/**
 * نوعُ الدرس يتبع ما دُوّن لا ما فُتح.
 *
 * فمن فتح «الحفظ» ولم يكتب شيئًا لم يُسجَّل له حفظ — وفتحُ
 * الخانة نظرٌ لا تسجيل.
 */
export function withTrack(kind: Kind | null, track: Track, on: boolean): Kind | null {
  const mem = track === "mem" ? on : hasTrack(kind, "mem");
  const rev = track === "rev" ? on : hasTrack(kind, "rev");
  if (mem && rev) return "both";
  if (mem) return "memorize";
  if (rev) return "review";
  return null;
}

export const RECITES: Attendance[] = ["present", "late"];

/** جانبُ الدرس — الحفظ أو المراجعة. تُسمّى به أعمدةُ اليوم */
export type Track = "mem" | "rev";

export const TRACK_LABEL: Record<Track, string> = {
  mem: "الحفظ",
  rev: "المراجعة",
};
