export type Settings = {
  owner_name: string;
  currency: string;
};

export type Skill = {
  id: string;
  name: string;
  /** ١ مبتدئ .. ٥ متقن */
  level: number;
  years: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type SourceStatus = "idea" | "preparing" | "earning" | "paused" | "dropped";

export type Source = {
  id: string;
  name: string;
  kind: string;
  status: SourceStatus;
  summary: string | null;
  /** تقديرٌ لما قد يدرّه في الشهر لو قام — لا وعد */
  potential_monthly: number;
  /** ١ خفيف .. ٥ ثقيل */
  effort: number;
  started_on: string | null;
  notes: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type SourceSkill = { source_id: string; skill_id: string };

export type Income = {
  id: string;
  source_id: string;
  amount: number;
  earned_on: string;
  note: string | null;
  created_at: string;
};

export type Step = {
  id: string;
  source_id: string;
  title: string;
  done: boolean;
  done_on: string | null;
  due_date: string | null;
  sort_order: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export const STATUS: Record<SourceStatus, string> = {
  idea: "فكرة",
  preparing: "قيد التجهيز",
  earning: "يدرّ دخلًا",
  paused: "متوقّف",
  dropped: "مصروفٌ عنه",
};

export const STATUS_TONE: Record<SourceStatus, string> = {
  idea: "var(--r-faint)",
  preparing: "var(--r-warn)",
  earning: "var(--r-ok)",
  paused: "var(--r-info)",
  dropped: "var(--r-danger)",
};

/** ترتيب الأحوال كما تُقرأ: ما يدرّ أوّلًا، وما صُرف عنه آخرًا */
export const STATUS_ORDER: SourceStatus[] = [
  "earning",
  "preparing",
  "idea",
  "paused",
  "dropped",
];

export const KINDS: Record<string, string> = {
  service: "خدمة",
  product: "منتج",
  content: "محتوى",
  invest: "استثمار",
  job: "وظيفة",
  other: "أخرى",
};

export const LEVELS = ["", "مبتدئ", "متمرّس", "جيّد", "متمكّن", "متقن"];
export const EFFORTS = ["", "خفيف", "يسير", "وسط", "ثقيل", "شاقّ"];
