"use client";

/**
 * قفل الكرّاس.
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
 * الفتح في الذاكرة وحدها — لا في تخزين الجلسة ولا الدائم.
 *
 * كان في تخزين الجلسة، وهو يبقى ما بقي اللسان مفتوحًا، فيعبر
 * تحديثَ الصفحة والتنقّلَ إلى أداةٍ أخرى والعودة. والمقصود أن
 * يُسأل عند كل دخول، فجُعل في متغيّرٍ يموت بموت الصفحة:
 *
 *  · تحديثُ الصفحة  → سياق جديد → مقفل
 *  · إغلاق اللسان   → مقفل
 *  · الخروج إلى أداةٍ أخرى → يُختم عند التفكيك، فالعودة مقفلة
 *  · السكون المدّة المحدّدة → مقفل
 */
let openUntil = 0;

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** لقطةٌ ثابتة: رقمٌ واحد يوازنه React بـObject.is بلا دوران */
export const openSnapshot = (): string => String(openUntil);

/** الخادم لا يفتح شيئًا — ويبدأ الكرّاس مقفلًا دائمًا */
export const openServerSnapshot = (): string => "0";

export function subscribeOpen(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/** يفتح إلى حين: الوقت بالدقائق، وصفرٌ يعني ما دامت الصفحة قائمة */
export function openFor(minutes: number) {
  openUntil = minutes > 0 ? Date.now() + minutes * 60_000 : Number.MAX_SAFE_INTEGER;
  notify();
}

export function shut() {
  openUntil = 0;
  notify();
}

/**
 * خَتمٌ بلا إعلام — يُنادى عند تفكيك الكرّاس.
 * المكوّن في طريقه إلى الزوال، فإعلامه بتغيّرٍ لا طائل تحته.
 */
export function seal() {
  openUntil = 0;
}

/**
 * مدّ المهلة عند الحركة — بلا إعلامٍ للمشتركين.
 * الحركة تقع عشرات المرّات في الدقيقة، ولو أُعلن كلٌّ منها
 * لأُعيد تصيير الكرّاس كلّه بلا فائدة.
 */
export function extend(minutes: number): "ok" | "expired" {
  if (minutes <= 0) return openUntil > 0 ? "ok" : "expired";
  if (openUntil <= Date.now()) return "expired";
  openUntil = Date.now() + minutes * 60_000;
  return "ok";
}

export const isOpen = (stamp: string) => stamp !== "0" && Number(stamp) > Date.now();

/* ===================== مُدد الإقفال ===================== */

export const LOCK_SPANS = [
  { v: 1, label: "دقيقة" },
  { v: 5, label: "5 دقائق" },
  { v: 15, label: "ربع ساعة" },
  { v: 30, label: "نصف ساعة" },
  { v: 60, label: "ساعة" },
  { v: 0, label: "لا يُقفل إلّا بالخروج منه" },
];
