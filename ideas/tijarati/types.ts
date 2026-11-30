export type Settings = {
  business_name: string;
  currency: string;
  tax_percent: number;
  low_stock_at: number;
};

export type Category = { id: string; name: string; sort_order: number };

export type Item = {
  id: string;
  name: string;
  sku: string | null;
  category_id: string | null;
  unit: string;
  price: number;
  /** حدّ التنبيه لهذا الصنف؛ صفرٌ يعني الحدّ العام من الإعدادات */
  min_qty: number;
  image_url: string | null;
  notes: string | null;
  is_active: boolean;
};

/** صفّ من منظر المخزون — يُحسب ولا يُخزَّن */
export type Stock = {
  item_id: string;
  qty: number;
  qty_in: number;
  cost_in: number;
  /** المتوسّط المرجّح للداخل وحده */
  avg_cost: number;
};

export type Customer = {
  id: string;
  name: string;
  phone: string | null;
  notes: string | null;
  credit_allowed: boolean;
  credit_limit: number;
  is_active: boolean;
};

export type Purchase = {
  id: string;
  number: number;
  supplier: string | null;
  bought_on: string;
  notes: string | null;
};

export type PurchaseLine = {
  id: string;
  purchase_id: string;
  item_id: string;
  qty: number;
  unit_cost: number;
};

export type Sale = {
  id: string;
  number: number;
  customer_id: string | null;
  sold_on: string;
  discount: number;
  /** ما يدفعه العميل مقابل التوصيل — يزيد ما تقبضه */
  delivery_fee: number;
  /** ما تدفعه للمندوب. صفرٌ إن كنت توصّل بنفسك، فيصير الرسم ربحًا */
  delivery_cost: number;
  /** cash | credit */
  payment: string;
  paid: number;
  notes: string | null;
  created_at: string;
};

export type SaleLine = {
  id: string;
  sale_id: string;
  item_id: string;
  qty: number;
  unit_price: number;
  /** التكلفة المجمَّدة لحظة البيع — لا تُقرأ من الصنف بعدها */
  unit_cost: number;
};

export type Payment = {
  id: string;
  customer_id: string;
  amount: number;
  paid_on: string;
  method: string;
  note: string | null;
};

export type Expense = {
  id: string;
  category: string;
  amount: number;
  spent_on: string;
  note: string | null;
  attachment_url: string | null;
};

export type MoveReason =
  | "opening"
  | "purchase"
  | "sale"
  | "adjust"
  | "return_in"
  | "return_out";

export type Move = {
  id: string;
  item_id: string;
  qty: number;
  unit_cost: number;
  reason: MoveReason;
  ref_id: string | null;
  moved_on: string;
  note: string | null;
  created_at: string;
};

export const REASON_LABEL: Record<MoveReason, string> = {
  opening: "رصيد افتتاحي",
  purchase: "شراء",
  sale: "بيع",
  adjust: "تسوية جرد",
  return_in: "مرتجع من عميل",
  return_out: "مرتجع لمورّد",
};

export const PAYMENT_LABEL: Record<string, string> = {
  cash: "نقدًا",
  credit: "آجل",
};

export const EXPENSE_CATEGORIES = [
  "إيجار",
  "رواتب",
  "شحن ونقل",
  "تسويق",
  "رسوم ومنصّات",
  "تغليف",
  "كهرباء واتصالات",
  "صيانة",
  "عام",
];
