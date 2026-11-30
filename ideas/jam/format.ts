/**
 * رمز الريال السعوديّ ‎U+20C1‎ — الرمز الرسميّ الذي حلّ محلّ
 * كتابته حروفًا (ر.س). يُكتب هروبًا لا محرفًا خامًا، فهو حديثٌ
 * قد لا ترسمه خطوط المحرّرات فيظهر في المصدر مربّعًا مبهمًا.
 */
const SAR = "\u20C1";

const nf = new Intl.NumberFormat("ar-SA-u-nu-latn", { maximumFractionDigits: 2 });

/**
 * المبلغ ثمّ الرمز — «2,750 ⃁» تُقرأ من اليمين فالرقم أوّلًا.
 *
 * المبالغ تُعرض داخل عنصرٍ صنفه mark، وmark يفرض direction:ltr
 * لتبقى الأرقام والتواريخ على صورتها. لكنّ ذلك يقلب القراءة:
 * النصّ في جريانٍ لاتينيّ يضع الرقم يسارًا والرمز يمينًا، فتقع
 * العين على الرمز قبل الرقم. فيُعزَل المبلغ كلّه في جريانٍ عربيّ
 * صريح \u200e(RLI…PDI)\u200e فيعود الرقم يمينًا والرمز بعده — وتصحّ الصورة
 * داخل mark وخارجه على السواء.
 */
export const money = (n: number | null | undefined) =>
  `\u2067${nf.format(Number(n) || 0)} ${SAR}\u2069`;

/**
 * مبلغٌ بإشارته. الإشارة من المُنسِّق لا من تجميع نصوص، فتخرج
 * ملتصقةً بالرقم داخل عزله؛ ولو كُتبت خارجه لانفصلت عنه إلى
 * الطرف الآخر من السطر.
 */
const nfSigned = new Intl.NumberFormat("ar-SA-u-nu-latn", {
  maximumFractionDigits: 2,
  signDisplay: "always",
});

export const signedMoney = (n: number | null | undefined) =>
  `\u2067${nfSigned.format(Number(n) || 0)} ${SAR}\u2069`;

export const num = (n: number | null | undefined) => nf.format(Number(n) || 0);

const dateFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const timeFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  hour: "numeric",
  minute: "2-digit",
});

export const fmtDate = (iso: string | null) => (iso ? dateFmt.format(new Date(iso)) : "—");
export const fmtTime = (iso: string | null) => (iso ? timeFmt.format(new Date(iso)) : "—");

export function sinceText(iso: string, now = Date.now()) {
  const min = Math.max(0, Math.round((now - +new Date(iso)) / 60000));
  if (min < 1) return "الآن";
  if (min < 60) return `قبل ${min} دقيقة`;
  const h = Math.round(min / 60);
  if (h < 24) return h === 1 ? "قبل ساعة" : h === 2 ? "قبل ساعتين" : `قبل ${h} ساعات`;
  const d = Math.round(h / 24);
  if (d < 30) return d === 1 ? "أمس" : `قبل ${d} أيام`;
  return fmtDate(iso);
}

/** الفرق بالأيام — موجب يعني في المستقبل */
export const daysUntil = (date: string) =>
  Math.ceil((+new Date(date) - Date.now()) / 86_400_000);

export const DAY_NAMES = [
  "الأحد",
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];
