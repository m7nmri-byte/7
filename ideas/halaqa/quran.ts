/**
 * السور بأسمائها وعدد آياتها على ترتيب المصحف وعدّ حفص.
 *
 * العدد ليس زينة: عليه يقوم «السورة كاملة» و«أين وقف أمس»
 * و«ما بعد هذه الآية». ومجموع الآيات ‎6236‎، وهو ما يُفحص به
 * الجدول عند أي تعديل.
 */
export const SURAHS: { name: string; ayahs: number }[] = [
  { name: "الفاتحة", ayahs: 7 },
  { name: "البقرة", ayahs: 286 },
  { name: "آل عمران", ayahs: 200 },
  { name: "النساء", ayahs: 176 },
  { name: "المائدة", ayahs: 120 },
  { name: "الأنعام", ayahs: 165 },
  { name: "الأعراف", ayahs: 206 },
  { name: "الأنفال", ayahs: 75 },
  { name: "التوبة", ayahs: 129 },
  { name: "يونس", ayahs: 109 },
  { name: "هود", ayahs: 123 },
  { name: "يوسف", ayahs: 111 },
  { name: "الرعد", ayahs: 43 },
  { name: "إبراهيم", ayahs: 52 },
  { name: "الحجر", ayahs: 99 },
  { name: "النحل", ayahs: 128 },
  { name: "الإسراء", ayahs: 111 },
  { name: "الكهف", ayahs: 110 },
  { name: "مريم", ayahs: 98 },
  { name: "طه", ayahs: 135 },
  { name: "الأنبياء", ayahs: 112 },
  { name: "الحج", ayahs: 78 },
  { name: "المؤمنون", ayahs: 118 },
  { name: "النور", ayahs: 64 },
  { name: "الفرقان", ayahs: 77 },
  { name: "الشعراء", ayahs: 227 },
  { name: "النمل", ayahs: 93 },
  { name: "القصص", ayahs: 88 },
  { name: "العنكبوت", ayahs: 69 },
  { name: "الروم", ayahs: 60 },
  { name: "لقمان", ayahs: 34 },
  { name: "السجدة", ayahs: 30 },
  { name: "الأحزاب", ayahs: 73 },
  { name: "سبأ", ayahs: 54 },
  { name: "فاطر", ayahs: 45 },
  { name: "يس", ayahs: 83 },
  { name: "الصافات", ayahs: 182 },
  { name: "ص", ayahs: 88 },
  { name: "الزمر", ayahs: 75 },
  { name: "غافر", ayahs: 85 },
  { name: "فصلت", ayahs: 54 },
  { name: "الشورى", ayahs: 53 },
  { name: "الزخرف", ayahs: 89 },
  { name: "الدخان", ayahs: 59 },
  { name: "الجاثية", ayahs: 37 },
  { name: "الأحقاف", ayahs: 35 },
  { name: "محمد", ayahs: 38 },
  { name: "الفتح", ayahs: 29 },
  { name: "الحجرات", ayahs: 18 },
  { name: "ق", ayahs: 45 },
  { name: "الذاريات", ayahs: 60 },
  { name: "الطور", ayahs: 49 },
  { name: "النجم", ayahs: 62 },
  { name: "القمر", ayahs: 55 },
  { name: "الرحمن", ayahs: 78 },
  { name: "الواقعة", ayahs: 96 },
  { name: "الحديد", ayahs: 29 },
  { name: "المجادلة", ayahs: 22 },
  { name: "الحشر", ayahs: 24 },
  { name: "الممتحنة", ayahs: 13 },
  { name: "الصف", ayahs: 14 },
  { name: "الجمعة", ayahs: 11 },
  { name: "المنافقون", ayahs: 11 },
  { name: "التغابن", ayahs: 18 },
  { name: "الطلاق", ayahs: 12 },
  { name: "التحريم", ayahs: 12 },
  { name: "الملك", ayahs: 30 },
  { name: "القلم", ayahs: 52 },
  { name: "الحاقة", ayahs: 52 },
  { name: "المعارج", ayahs: 44 },
  { name: "نوح", ayahs: 28 },
  { name: "الجن", ayahs: 28 },
  { name: "المزمل", ayahs: 20 },
  { name: "المدثر", ayahs: 56 },
  { name: "القيامة", ayahs: 40 },
  { name: "الإنسان", ayahs: 31 },
  { name: "المرسلات", ayahs: 50 },
  { name: "النبأ", ayahs: 40 },
  { name: "النازعات", ayahs: 46 },
  { name: "عبس", ayahs: 42 },
  { name: "التكوير", ayahs: 29 },
  { name: "الانفطار", ayahs: 19 },
  { name: "المطففين", ayahs: 36 },
  { name: "الانشقاق", ayahs: 25 },
  { name: "البروج", ayahs: 22 },
  { name: "الطارق", ayahs: 17 },
  { name: "الأعلى", ayahs: 19 },
  { name: "الغاشية", ayahs: 26 },
  { name: "الفجر", ayahs: 30 },
  { name: "البلد", ayahs: 20 },
  { name: "الشمس", ayahs: 15 },
  { name: "الليل", ayahs: 21 },
  { name: "الضحى", ayahs: 11 },
  { name: "الشرح", ayahs: 8 },
  { name: "التين", ayahs: 8 },
  { name: "العلق", ayahs: 19 },
  { name: "القدر", ayahs: 5 },
  { name: "البينة", ayahs: 8 },
  { name: "الزلزلة", ayahs: 8 },
  { name: "العاديات", ayahs: 11 },
  { name: "القارعة", ayahs: 11 },
  { name: "التكاثر", ayahs: 8 },
  { name: "العصر", ayahs: 3 },
  { name: "الهمزة", ayahs: 9 },
  { name: "الفيل", ayahs: 5 },
  { name: "قريش", ayahs: 4 },
  { name: "الماعون", ayahs: 7 },
  { name: "الكوثر", ayahs: 3 },
  { name: "الكافرون", ayahs: 6 },
  { name: "النصر", ayahs: 3 },
  { name: "المسد", ayahs: 5 },
  { name: "الإخلاص", ayahs: 4 },
  { name: "الفلق", ayahs: 5 },
  { name: "الناس", ayahs: 6 },
];

export const LAST_SURAH = SURAHS.length;

/** موضعٌ في المصحف: رقم السورة ورقم الآية، كلاهما يبدأ من واحد */
export type Spot = { s: number; a: number };

export const surahName = (s: number) => SURAHS[s - 1]?.name ?? "";
export const ayahCount = (s: number) => SURAHS[s - 1]?.ayahs ?? 0;

export const valid = (p: Spot | null): p is Spot =>
  Boolean(p) && p!.s >= 1 && p!.s <= LAST_SURAH && p!.a >= 1 && p!.a <= ayahCount(p!.s);

/** ترتيبٌ خطّيّ للموازنة: أيّ الموضعين أسبق في المصحف */
export const ordinal = (p: Spot) => p.s * 1000 + p.a;
export const before = (a: Spot, b: Spot) => ordinal(a) < ordinal(b);


/**
 * ما بعد هذا الموضع.
 * آخرُ آيةٍ في سورةٍ يتبعها أوّلُ التي بعدها، وآخرُ المصحف لا
 * شيء بعده — فمن ختم لا يُقترح له موضعٌ جديد.
 */
export function next(p: Spot): Spot | null {
  if (!valid(p)) return null;
  if (p.a < ayahCount(p.s)) return { s: p.s, a: p.a + 1 };
  if (p.s < LAST_SURAH) return { s: p.s + 1, a: 1 };
  return null;
}

const nf = new Intl.NumberFormat("ar-SA-u-nu-latn");

export const fmtSpot = (p: Spot) => `${surahName(p.s)} ${nf.format(p.a)}`;

/**
 * مدًى يُقرأ كما يُقال.
 * ما كان في سورةٍ واحدة يُختصر: «البقرة ١–٢٠»، والسورةُ كاملةً
 * تُسمّى كاملةً ولا تُعدّ آياتها.
 */
export function fmtRange(from: Spot | null, to: Spot | null): string {
  if (!valid(from)) return "";
  if (!valid(to)) return fmtSpot(from);

  if (from.s === to.s) {
    if (from.a === 1 && to.a === ayahCount(from.s)) return `${surahName(from.s)} كاملة`;
    if (from.a === to.a) return fmtSpot(from);
    return `${surahName(from.s)} ${nf.format(from.a)}–${nf.format(to.a)}`;
  }
  return `من ${fmtSpot(from)} إلى ${fmtSpot(to)}`;
}

/** عدد الآيات بين موضعين — قدرُ ما أُنجز */
export function countAyahs(from: Spot | null, to: Spot | null): number {
  if (!valid(from) || !valid(to) || before(to, from)) return 0;
  if (from.s === to.s) return to.a - from.a + 1;
  let n = ayahCount(from.s) - from.a + 1;
  for (let s = from.s + 1; s < to.s; s++) n += ayahCount(s);
  return n + to.a;
}

/**
 * تطبيعٌ للمطابقة: من كتب «ال عمران» أو «الاعراف» يريد «آل
 * عمران» و«الأعراف». فتُوحَّد صور الألف والياء والتاء المربوطة،
 * وتُسقط الحركات والتطويل و«سورة» إن سبقت.
 */
function fold(text: string): string {
  return (text ?? "")
    .replace(/[ً-ْـ]/g, "")
    .replace(/[آأإٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/^\s*سور[هة]\s+/u, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const FOLDED = SURAHS.map((s) => fold(s.name));

/** الأسماءُ مجرّدةً من «ال»: فمن كتب «ف» أراد الفاتحة والفرقان */
const bare = (n: string) => (n.startsWith("ال") ? n.slice(2).trim() : n);
const BARE = FOLDED.map(bare);

/**
 * رقمُ السورة من اسمٍ مكتوب بخطّ اليد.
 *
 * يُطابَق المطابقةَ التامّة أوّلًا، فإن لم تكن فما يبدأ به الاسم
 * وحدَه — فلو احتمل الحرفُ سورتين لم يُخمَّن، إذ تخمينٌ خاطئ في
 * موضعِ حفظٍ أسوأ من لا شيء.
 */
/**
 * ما بدأ بما كُتب — باسمه أو بمجرَّده من «ال».
 *
 * ولا تُعرض قائمةٌ قبل أن يُكتب حرف: مئةٌ وأربع عشرة سورةً
 * تُمرَّر عنتٌ، وأوّلُ حرفٍ يكفي لِما يُراد.
 */
export function matchSurahs(text: string): number[] {
  const typed = fold(text);
  const f = bare(typed);
  /** «ال» وحدها ليست حرفًا من اسمٍ، فلا تفتح قائمةً بخمسٍ وثمانين */
  if (!f) return [];

  const out: number[] = [];
  FOLDED.forEach((n, i) => {
    if (n.startsWith(typed) || BARE[i].startsWith(f)) out.push(i + 1);
  });
  return out;
}

export function findSurah(text: string): number | null {
  const typed = fold(text);
  const f = bare(typed);
  if (!f) return null;

  const exact = FOLDED.indexOf(typed);
  if (exact >= 0) return exact + 1;

  /** «فاتحة» كـ«الفاتحة»: التعريفُ لا يُفرَّق به بين اسمين */
  const exactBare = BARE.indexOf(f);
  if (exactBare >= 0) return exactBare + 1;

  const starts = FOLDED.map((n, i) =>
    n.startsWith(typed) || BARE[i].startsWith(f) ? i + 1 : 0,
  ).filter(Boolean);
  return starts.length === 1 ? starts[0] : null;
}
