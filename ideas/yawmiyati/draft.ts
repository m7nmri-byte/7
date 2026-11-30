"use client";

/**
 * المسوّدة في المتصفّح.
 *
 * الكتابة الحرّة تُفقد بإغلاق لسانٍ أو تحديث صفحة، ولا يُحتمل في
 * دفترٍ أن يضيع خاطرٌ لأنّ صاحبه لم يضغط «احفظ». فما في سطح
 * الكتابة محفوظٌ محليًّا لحظةً بلحظة، ويُمسح حين يستقرّ في الدفتر.
 *
 * وهي مخزنٌ خارجيّ لا حالةُ تأثير: الخادم لا يرى localStorage،
 * فلو زُرعت في حالةٍ ابتدائية لاختلف ما صُيّر عمّا رُطّب. ومع
 * useSyncExternalStore يُعطى الخادمُ لا شيء، ثم يُقرأ المحفوظ
 * بعد الترطيب في تصييرٍ واحد.
 */
export type Draft = {
  date: string;
  title: string;
  body: string;
  mood: number | null;
};

const KEY = "yom:draft";

const listeners = new Set<() => void>();

/**
 * اللقطة مُخبّأة بنصّها الخام.
 *
 * useSyncExternalStore يوازن اللقطات بـObject.is، فلو أعادت هذه
 * الدالّة كائنًا جديدًا في كل نداء لدار التصيير بلا توقّف.
 */
let cachedRaw: string | null = null;
let cached: Draft | null = null;

function parse(raw: string | null): Draft | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Partial<Draft>;
    if (typeof d?.body !== "string" || typeof d?.date !== "string") return null;
    return {
      date: d.date,
      title: typeof d.title === "string" ? d.title : "",
      body: d.body,
      mood: typeof d.mood === "number" ? d.mood : null,
    };
  } catch {
    return null;
  }
}

function read(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function draftSnapshot(): Draft | null {
  if (typeof window === "undefined") return null;
  const raw = read();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parse(raw);
  }
  return cached;
}

/** على الخادم لا مسوّدة — ولا يُقرأ التخزين أصلًا */
export const serverDraft = (): Draft | null => null;

export function subscribeDraft(onChange: () => void): () => void {
  listeners.add(onChange);
  /** لسانٌ آخر مفتوحٌ على الدفتر نفسه قد يمسح المسوّدة أو يكتبها */
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

const notify = () => listeners.forEach((l) => l());

/**
 * الكتابة لا تُنبّه المشتركين عمدًا.
 * الكاتب يملك نصّه في حالته، فلو أُعلن كلُّ حرفٍ لعاد إليه من
 * المخزن وأعاد التصيير بلا فائدة.
 */
export function writeDraft(d: Draft) {
  if (typeof window === "undefined") return;
  try {
    if (!d.body.trim() && !d.title.trim() && d.mood === null) {
      window.localStorage.removeItem(KEY);
      return;
    }
    window.localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    /* ممتلئ أو محظور — المسوّدة رفاهية لا تُعطّل الكتابة */
  }
}

export function clearDraft() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* لا شيء */
  }
  notify();
}
