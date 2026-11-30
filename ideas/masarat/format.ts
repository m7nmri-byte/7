/** أرقام لاتينية مع لغةٍ عربية — كبقيّة أنظمة الموقع */
const nf = new Intl.NumberFormat("ar-SA-u-nu-latn");
export const num = (n: number) => nf.format(Number(n) || 0);

export function today(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** تاريخٌ من نصّ يوم، ظهرًا — فلا يزحزحه فرق التوقيت ليومٍ كامل */
export const dateOf = (iso: string) => new Date(`${iso}T12:00:00`);

const dayFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const stampFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

export const fmtDate = (iso: string | null) => (iso ? dayFmt.format(dateOf(iso)) : "—");
export const fmtStamp = (ts: string) => stampFmt.format(new Date(ts));

export function daysBetween(from: string, to: string): number {
  return Math.round((dateOf(to).getTime() - dateOf(from).getTime()) / 86_400_000);
}

/** منذ متى — للموضوع الذي لم يُكتب فيه منذ حين */
export function since(ts: string): string {
  const d = daysBetween(ts.slice(0, 10), today());
  if (d <= 0) return "اليوم";
  if (d === 1) return "أمس";
  if (d < 7) return `قبل ${num(d)} أيام`;
  if (d < 30) return `قبل ${num(Math.round(d / 7))} أسابيع`;
  if (d < 365) return `قبل ${num(Math.round(d / 30))} أشهر`;
  return `قبل ${num(Math.round(d / 365))} سنة`;
}

export function words(text: string): number {
  const t = (text ?? "").trim();
  return t ? t.split(/\s+/).length : 0;
}

export function excerpt(body: string, max = 150): string {
  const flat = (body ?? "").replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return (sp > max * 0.6 ? cut.slice(0, sp) : cut) + "…";
}

/**
 * تطبيعٌ للبحث العربيّ — من كتب (احمد) يريد (أحمد).
 */
export function normalize(text: string): string {
  return (text ?? "")
    .replace(/[ً-ْـ]/g, "")
    .replace(/[آأإٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .toLowerCase();
}

export const isOverdue = (due: string | null, done: boolean) =>
  !done && Boolean(due) && due! < today();
