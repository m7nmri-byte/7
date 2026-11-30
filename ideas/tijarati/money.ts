import type { Expense, Item, Sale, SaleLine, Settings, Stock } from "./types";

/* ===================== عرض ===================== */

/**
 * أرقام لاتينية مع لغةٍ عربية.
 *
 * "ar-SA" وحدها تُخرج أرقامًا عربية (٢٬٧٥٠)، والرقم الخام في JSX
 * يبقى لاتينيًّا — فتختلط الصورتان في الشاشة الواحدة. وnu-latn
 * يوحّدهما على اللاتينية ويُبقي أسماء الشهور عربية.
 */
const nf = new Intl.NumberFormat("ar-SA-u-nu-latn", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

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
export const money = (n: number | null | undefined) =>
  `\u2067${nf.format(Number(n) || 0)} ${symbol}\u2069`;

export const qtyText = (n: number | null | undefined) => nf.format(Number(n) || 0);

const dateFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export const fmtDate = (iso: string | null) =>
  iso ? dateFmt.format(new Date(iso + (iso.length === 10 ? "T12:00:00" : ""))) : "—";

export const today = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/* ===================== ربح البيعة ===================== */

export type SaleTotals = {
  /** مجموع البنود قبل الخصم */
  subtotal: number;
  discount: number;
  /** ما يدفعه العميل مقابل التوصيل */
  delivery: number;
  /** ما يدفعه العميل كلّه: البضاعة بعد الخصم زائد التوصيل */
  total: number;
  /** تكلفة البضاعة المباعة — من التكلفة المجمَّدة لا الحالية */
  cost: number;
  /** ما دفعتَه للمندوب */
  deliveryCost: number;
  /** الربح الإجمالي بعد ثمن البضاعة وأجرة المندوب */
  profit: number;
  /** نسبة الربح من البيع */
  margin: number | null;
  /** الضريبة المحتواة في الإجمالي */
  tax: number;
};

/**
 * حساب بيعة واحدة.
 *
 * الخصم يُطرح من الإيراد لا من التكلفة، فهو تنازلٌ من ربحك لا من
 * ثمن ما اشتريت.
 *
 * والضريبة محتواة في السعر كما يُعرض في السعودية، فتُستخرج من
 * الإجمالي ولا تُضاف فوقه — وإضافتها تحسبها مرّتين.
 *
 * والتوصيل: ما يدفعه العميل يزيد ما تقبضه، وما تدفعه للمندوب يُطرح
 * معه. فإن كنت توصّل بنفسك بقي ما تدفعه صفرًا وصار الرسم ربحًا —
 * وهو الصواب. وإن دفعتَ لمندوب فالفرق وحده ربحٌ، لا الرسم كلّه.
 */
export function saleTotals(
  lines: { qty: number; unit_price: number; unit_cost: number }[],
  discount: number,
  taxPercent: number,
  delivery = 0,
  deliveryCost = 0,
): SaleTotals {
  const subtotal = lines.reduce(
    (s, l) => s + (Number(l.qty) || 0) * (Number(l.unit_price) || 0),
    0,
  );
  const cost = lines.reduce(
    (s, l) => s + (Number(l.qty) || 0) * (Number(l.unit_cost) || 0),
    0,
  );
  const cut = Math.max(0, Math.min(Number(discount) || 0, subtotal));
  const fee = Number(delivery) || 0;
  const paidOut = Number(deliveryCost) || 0;
  const total = subtotal - cut + fee;
  const profit = total - cost - paidOut;
  const rate = Number(taxPercent) || 0;

  return {
    subtotal,
    discount: cut,
    delivery: fee,
    total,
    cost,
    deliveryCost: paidOut,
    profit,
    margin: total > 0 ? (profit / total) * 100 : null,
    tax: rate > 0 ? total * (rate / (100 + rate)) : 0,
  };
}

/* ===================== تقرير فترة ===================== */

export type PeriodReport = {
  /** ما قبضتَه كلّه: البضاعة بعد الخصم زائد رسوم التوصيل */
  sales: number;
  cost: number;
  grossProfit: number;
  expenses: number;
  /** الصافي بعد المصروفات */
  net: number;
  orders: number;
  /** متوسّط قيمة البيعة */
  average: number;
  margin: number | null;
};

/**
 * تقرير فترة.
 *
 * الربح الإجمالي والصافي شيئان لا شيء واحد: الأوّل يطرح تكلفة
 * البضاعة وحدها، والثاني يطرح المصروفات بعده. وخلطهما يُخفي أيّ
 * الجانبين يأكل ربحك — غلاء الشراء أم كثرة المصروف.
 */
export function periodReport(
  sales: Sale[],
  lines: SaleLine[],
  expenses: Expense[],
): PeriodReport {
  const ids = new Set(sales.map((s) => s.id));
  const mine = lines.filter((l) => ids.has(l.sale_id));

  const gross = mine.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.unit_price) || 0), 0);
  const cut = sales.reduce((s, x) => s + (Number(x.discount) || 0), 0);
  const fees = sales.reduce((s, x) => s + (Number(x.delivery_fee) || 0), 0);
  const couriers = sales.reduce((s, x) => s + (Number(x.delivery_cost) || 0), 0);

  const revenue = gross - cut + fees;
  /**
   * أجرة المندوب تكلفةُ بيعةٍ بعينها لا مصروفَ شهر، فتدخل في الربح
   * الإجمالي مع ثمن البضاعة. ووضعها في المصروفات يُخفي أنّ رسم
   * التوصيل الذي تأخذه قد لا يغطّي ما تدفعه.
   */
  const cost =
    mine.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.unit_cost) || 0), 0) + couriers;
  const spent = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const grossProfit = revenue - cost;

  return {
    sales: revenue,
    cost,
    grossProfit,
    expenses: spent,
    net: grossProfit - spent,
    orders: sales.length,
    average: sales.length ? revenue / sales.length : 0,
    margin: revenue > 0 ? (grossProfit / revenue) * 100 : null,
  };
}

/* ===================== أرصدة العملاء ===================== */

/**
 * ما على العميل.
 *
 * يُحسب من الفواتير والدفعات، ولا يُخزَّن عمودَ رصيد: العمود يتعفّن
 * عند أوّل فاتورةٍ تُعدَّل أو دفعةٍ تُحذف، ويبقى يكذب بلا أن يُكتشف.
 */
export function customerBalance(
  customerId: string,
  sales: Sale[],
  lines: SaleLine[],
  payments: { customer_id: string; amount: number }[],
): number {
  const mine = sales.filter((s) => s.customer_id === customerId);
  let owed = 0;
  for (const s of mine) {
    const total =
      lines
        .filter((l) => l.sale_id === s.id)
        .reduce((x, l) => x + (Number(l.qty) || 0) * (Number(l.unit_price) || 0), 0) -
      (Number(s.discount) || 0);
    owed += total - (Number(s.paid) || 0);
  }
  const paid = payments
    .filter((p) => p.customer_id === customerId)
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  return Math.round((owed - paid) * 100) / 100;
}

/* ===================== المخزون ===================== */

/** هل الصنف تحت حدّ التنبيه؟ حدّه الخاص إن وُضع، وإلّا الحدّ العام */
export const isLow = (item: Item, qty: number, settings: Settings | null) => {
  const limit = item.min_qty > 0 ? item.min_qty : (settings?.low_stock_at ?? 0);
  return limit > 0 && qty <= limit;
};

/** قيمة المخزون بالتكلفة — لا بسعر البيع، فالبيع لم يقع بعد */
export const stockValue = (stock: Stock[]) =>
  stock.reduce((s, x) => s + Math.max(0, Number(x.qty) || 0) * (Number(x.avg_cost) || 0), 0);

export const byItem = (stock: Stock[]) => {
  const m = new Map<string, Stock>();
  for (const s of stock) m.set(s.item_id, s);
  return m;
};
