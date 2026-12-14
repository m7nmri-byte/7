export type Settings = {
  owner_name: string;
  /** بوّابة الطالب: يدخل برقم جواله فيرى تقدّمه */
  portal_open: boolean;
};

export type Circle = {
  id: string;
  name: string;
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
export type Rating = "excellent" | "good" | "fair" | "repeat";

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
  rating: Rating | null;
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

export const KIND_ORDER: Kind[] = ["both", "memorize", "review"];

/**
 * نوعُ الدرس مُركَّبٌ من جانبين، فيُقرأ ويُكتب بهما.
 * والزرّان في الشاشة هما الاختيار نفسه، لا وصفٌ لاختيارٍ سابق.
 */
export const hasTrack = (kind: Kind | null, track: Track): boolean =>
  kind === "both" || kind === (track === "mem" ? "memorize" : "review");

export function toggleTrack(kind: Kind | null, track: Track): Kind | null {
  const mem = hasTrack(kind, "mem");
  const rev = hasTrack(kind, "rev");
  const next = track === "mem" ? { mem: !mem, rev } : { mem, rev: !rev };
  if (next.mem && next.rev) return "both";
  if (next.mem) return "memorize";
  if (next.rev) return "review";
  return null;
}

export const RATING: Record<Rating, string> = {
  excellent: "ممتاز",
  good: "جيّد",
  fair: "لا بأس",
  repeat: "يُعيد",
};

export const RATING_TONE: Record<Rating, string> = {
  excellent: "var(--q-ok)",
  good: "var(--q-brand)",
  fair: "var(--q-warn)",
  repeat: "var(--q-danger)",
};

export const RATING_ORDER: Rating[] = ["excellent", "good", "fair", "repeat"];

/** الحضورُ الذي يُتلى فيه: الغائب والمستأذن لا تُسجَّل لهما تلاوة */
export const RECITES: Attendance[] = ["present", "late"];

/** جانبُ الدرس — الحفظ أو المراجعة. تُسمّى به أعمدةُ اليوم */
export type Track = "mem" | "rev";

export const TRACK_LABEL: Record<Track, string> = {
  mem: "الحفظ",
  rev: "المراجعة",
};
