const nf = new Intl.NumberFormat("ar-SA-u-nu-latn", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/**
 * رمز العملة من إعدادات المطعم.
 * يُضبط مرّة حين تُحمَّل الإعدادات، بدل تمريره إلى أربعين موضعًا
 * يستعمل money — فالمطعم واحد وعملته واحدة.
 */
/**
 * رمز الريال السعوديّ ‎U+20C1‎ — الرمز الرسميّ الذي حلّ محلّ
 * كتابته حروفًا (ر.س). يُكتب هروبًا لا محرفًا خامًا، فهو حديثٌ
 * قد لا ترسمه خطوط المحرّرات فيظهر في المصدر مربّعًا مبهمًا.
 */
const SAR = "\u20C1";

let symbol = SAR;

export function setCurrency(next: string | null | undefined) {
  const clean = (next ?? "").trim();
  if (clean) symbol = clean;
}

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
export const money = (n: number) =>
  `\u2067${nf.format(Number(n) || 0)} ${symbol}\u2069`;

/**
 * ضريبة القيمة المضافة المحتواة في مبلغ.
 * الأسعار في السعودية تُعرض شاملةً للضريبة، فالضريبة تُستخرج من
 * الإجمالي لا تُضاف فوقه — وإلّا حُسبت مرّتين.
 */
export const taxIn = (total: number, percent: number) => {
  const rate = Number(percent) || 0;
  if (rate <= 0) return 0;
  return (Number(total) || 0) * (rate / (100 + rate));
};

const timeFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  hour: "numeric",
  minute: "2-digit",
});

const dateFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  day: "numeric",
  month: "short",
});

export const timeOf = (iso: string) => timeFmt.format(new Date(iso));
export const dateOf = (iso: string) => dateFmt.format(new Date(iso));

/** «قبل ٣ دقائق» — يكفي المطبخ لمعرفة عمر الطلب بلمحة */
export function sinceText(iso: string, now = Date.now()) {
  const min = Math.max(0, Math.round((now - +new Date(iso)) / 60000));
  if (min < 1) return "الآن";
  if (min === 1) return "قبل دقيقة";
  if (min === 2) return "قبل دقيقتين";
  if (min < 60) return `قبل ${min} دقيقة`;
  const h = Math.round(min / 60);
  if (h === 1) return "قبل ساعة";
  if (h === 2) return "قبل ساعتين";
  if (h < 24) return `قبل ${h} ساعات`;
  const d = Math.round(h / 24);
  return d === 1 ? "أمس" : `قبل ${d} أيام`;
}

/** دقائق مرّت — للعدّاد الحيّ في المطبخ */
export const minutesSince = (iso: string, now = Date.now()) =>
  Math.max(0, Math.floor((now - +new Date(iso)) / 60000));

export const DAY_NAMES = [
  "الأحد",
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];
