/**
 * أرقام لاتينية مع لغةٍ عربية — كبقيّة أنظمة الموقع، فلا تختلط
 * صورتان للرقم في شاشةٍ واحدة.
 */
const nf = new Intl.NumberFormat("ar-SA-u-nu-latn", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

let symbol = "ر.س";

export function setCurrency(next: string | null | undefined) {
  const clean = (next ?? "").trim();
  if (clean) symbol = clean;
}

/**
 * المبلغ ثمّ الرمز — «2,750 ر.س» تُقرأ من اليمين فالرقم أوّلًا.
 *
 * المبالغ تُعرض داخل عنصرٍ صنفه mark، وmark يفرض direction:ltr
 * لتبقى الأرقام والتواريخ على صورتها. لكنّ ذلك يقلب القراءة:
 * النصّ في جريانٍ لاتينيّ يضع الرقم يسارًا والرمز يمينًا، فتقع
 * العين على الرمز قبل الرقم. فيُعزَل المبلغ كلّه في جريانٍ عربيّ
 * صريح ‎(RLI…PDI)‎ فيعود الرقم يمينًا والرمز بعده — وتصحّ الصورة
 * داخل mark وخارجه على السواء.
 */
export const money = (n: number | null | undefined) =>
  `⁧${nf.format(Number(n) || 0)} ${symbol}⁩`;

export const num = (n: number | null | undefined) => nf.format(Number(n) || 0);

/** مبلغٌ مختصر للبطاقات الضيّقة: 12.4ألف بدل 12,400 */
export function shortMoney(n: number | null | undefined): string {
  const v = Number(n) || 0;
  if (Math.abs(v) >= 1000) {
    const k = v / 1000;
    const text = (Math.round(k * 10) / 10).toString();
    return `⁧${text}ألف ${symbol}⁩`;
  }
  return money(v);
}

/* ===================== تواريخ ===================== */

export function today(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** تاريخٌ من نصّ يوم، ظهرًا — فلا يزحزحه فرق التوقيت ليومٍ كامل */
export const dateOf = (iso: string) => new Date(`${iso}T12:00:00`);

const dateFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const monthFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  month: "long",
  year: "numeric",
});

export const fmtDate = (iso: string | null) => (iso ? dateFmt.format(dateOf(iso)) : "—");

export const fmtMonthKey = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return monthFmt.format(new Date(y, m - 1, 15));
};

export function daysBetween(from: string, to: string): number {
  return Math.round((dateOf(to).getTime() - dateOf(from).getTime()) / 86_400_000);
}

/** مفتاح الشهر من يوم: YYYY-MM */
export const monthKey = (iso: string) => iso.slice(0, 7);

/** مفاتيح آخر n شهرًا منتهيةً بالشهر الجاري */
export function lastMonths(n: number): string[] {
  const now = dateOf(today());
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 15);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}
