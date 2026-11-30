"use client";

/**
 * قفل الدفتر.
 *
 * ما يحميه: عينًا عابرة على جهازٍ مفتوح — من أخذ جوالك لحظة، أو
 * مرّ خلف كتفك وأنت في مكتب. وهذا هو المقصود.
 *
 * وما لا يحميه: من يملك حسابك في الموقع أصلًا. النصوص مخزّنةٌ
 * كما هي في قاعدة البيانات، فمن دخل بحسابك وصل إليها من غير
 * هذه الشاشة. وهذا قفلُ بابٍ لا خزنةُ حديد، ولو قيل غير ذلك
 * لاطمأنّ صاحبه إلى ما لا يستحقّ الاطمئنان.
 *
 * ولذلك لا تُخزَّن الكلمة نفسها بحال: يُخزَّن اشتقاقٌ بطيء منها
 * ‎(PBKDF2)‎ مع ملحٍ عشوائيّ، فلا تُقرأ من الجدول ولو اطّلع عليه
 * مطّلع.
 */

const KEY = "yom:open-until";
const ITERATIONS = 150_000;

/* ===================== الاشتقاق ===================== */

const hex = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

const unhex = (s: string) =>
  new Uint8Array((s.match(/.{1,2}/g) ?? []).map((b) => parseInt(b, 16)));

export function newSalt(): string {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  return hex(salt.buffer);
}

export async function derive(pass: string, saltHex: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pass),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: unhex(saltHex), iterations: ITERATIONS, hash: "SHA-256" },
    key,
    256,
  );
  return hex(bits);
}

export async function matches(pass: string, saltHex: string, hashHex: string) {
  if (!saltHex || !hashHex) return false;
  return (await derive(pass, saltHex)) === hashHex;
}

/* ===================== حالة الفتح ===================== */

/**
 * الفتح يُسجَّل في تخزين الجلسة لا في التخزين الدائم: لسانٌ جديد
 * أو نافذةٌ جديدة تبدأ مقفلة، وهو معنى «عند كل دخول».
 */
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

const read = (): string => {
  if (typeof window === "undefined") return "";
  try {
    return window.sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};

export const openSnapshot = (): string => read();

/** الخادم لا يرى تخزين الجلسة — ويبدأ الدفتر مقفلًا دائمًا */
export const openServerSnapshot = (): string => "";

export function subscribeOpen(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/** يفتح إلى حين: الوقت بالدقائق، وصفرٌ يعني إلى آخر الجلسة */
export function openFor(minutes: number) {
  if (typeof window === "undefined") return;
  const until = minutes > 0 ? Date.now() + minutes * 60_000 : Number.MAX_SAFE_INTEGER;
  try {
    window.sessionStorage.setItem(KEY, String(until));
  } catch {
    /* محظور — يبقى مقفلًا، وهو الأسلم */
  }
  notify();
}

export function shut() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* لا شيء */
  }
  notify();
}

/**
 * مدّ المهلة عند الحركة — بلا إعلامٍ للمشتركين.
 * الحركة تقع عشرات المرّات في الدقيقة، ولو أُعلن كلٌّ منها
 * لأُعيد تصيير الدفتر كلّه بلا فائدة.
 */
export function extend(minutes: number): "ok" | "expired" {
  if (typeof window === "undefined" || minutes <= 0) return "ok";
  const raw = read();
  if (!raw) return "expired";
  if (Number(raw) <= Date.now()) return "expired";
  try {
    window.sessionStorage.setItem(KEY, String(Date.now() + minutes * 60_000));
  } catch {
    /* لا شيء */
  }
  return "ok";
}

export const isOpen = (stamp: string) => stamp !== "" && Number(stamp) > Date.now();

/* ===================== مُدد الإقفال ===================== */

export const LOCK_SPANS = [
  { v: 1, label: "دقيقة" },
  { v: 5, label: "5 دقائق" },
  { v: 15, label: "ربع ساعة" },
  { v: 30, label: "نصف ساعة" },
  { v: 60, label: "ساعة" },
  { v: 0, label: "لا يُقفل إلّا بإغلاق اللسان" },
];
