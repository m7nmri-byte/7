"use client";

import { useMemo, useState } from "react";
import type { Customer, Item, Settings, Stock } from "../types";
import { insertMany, save } from "../db";
import { byItem, money, qtyText, saleTotals, today } from "../money";
import { Empty, tField, tGhost, tOption, tPrimary } from "../ui";
import { Modal } from "../Modal";

type Line = {
  item_id: string;
  name: string;
  qty: number;
  unit_price: number;
  /** التكلفة لحظة الإضافة — تُحفظ كما هي ولا تُقرأ من الصنف بعدها */
  unit_cost: number;
  /** الرصيد المتاح وقت الإضافة، للتنبيه لا للمنع */
  available: number;
};

export function NewSale({
  items,
  stock,
  customers,
  settings,
  onChanged,
}: {
  items: Item[];
  stock: Stock[];
  customers: Customer[];
  settings: Settings | null;
  onChanged: () => void;
}) {
  const [lines, setLines] = useState<Line[]>([]);
  const [q, setQ] = useState("");
  const [discount, setDiscount] = useState(0);
  /** ما يدفعه العميل للتوصيل، وما تدفعه للمندوب إن كنت تدفع */
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [deliveryCost, setDeliveryCost] = useState(0);
  const [customerId, setCustomerId] = useState("");
  const [payment, setPayment] = useState<"cash" | "credit">("cash");
  const [paid, setPaid] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<number | null>(null);

  const levels = useMemo(() => byItem(stock), [stock]);
  const customer = customers.find((c) => c.id === customerId) ?? null;

  const found = useMemo(() => {
    const t = q.trim();
    if (!t) return [];
    return items
      .filter((i) => i.is_active && (i.name.includes(t) || (i.sku ?? "").includes(t)))
      .slice(0, 8);
  }, [items, q]);

  const totals = useMemo(
    () =>
      saleTotals(lines, discount, Number(settings?.tax_percent ?? 0), deliveryFee, deliveryCost),
    [lines, discount, settings, deliveryFee, deliveryCost],
  );

  const add = (item: Item) => {
    const level = levels.get(item.id);
    setQ("");
    setLines((cur) => {
      const at = cur.findIndex((l) => l.item_id === item.id);
      if (at >= 0) {
        const next = [...cur];
        next[at] = { ...next[at], qty: next[at].qty + 1 };
        return next;
      }
      return [
        ...cur,
        {
          item_id: item.id,
          name: item.name,
          qty: 1,
          unit_price: Number(item.price) || 0,
          unit_cost: Number(level?.avg_cost ?? 0),
          available: Number(level?.qty ?? 0),
        },
      ];
    });
  };

  const setLine = (id: string, p: Partial<Line>) =>
    setLines((cur) => cur.map((l) => (l.item_id === id ? { ...l, ...p } : l)));

  const drop = (id: string) => setLines((cur) => cur.filter((l) => l.item_id !== id));

  const reset = () => {
    setLines([]);
    setDiscount(0);
    setDeliveryFee(0);
    setDeliveryCost(0);
    setCustomerId("");
    setPayment("cash");
    setPaid("");
    setNotes("");
  };

  const short = lines.filter((l) => l.qty > l.available);
  const noCost = lines.filter((l) => l.unit_cost <= 0);

  const submit = async () => {
    if (!lines.length) return;
    setError(null);

    /**
     * الآجل إذنٌ لا خيار: البيع بالآجل لمن لم يُؤذن له يُنشئ دَينًا
     * لا يعرفه صاحبه، فيُمنع هنا لا بعد الحفظ.
     */
    if (payment === "credit") {
      if (!customer) {
        setError("البيع بالآجل يحتاج عميلًا مسجَّلًا");
        return;
      }
      if (!customer.credit_allowed) {
        setError(`${customer.name} غير مأذونٍ له بالآجل — غيّره من شاشة العملاء`);
        return;
      }
    }

    setBusy(true);
    try {
      const paidNow =
        payment === "cash" ? totals.total : Math.max(0, Math.min(Number(paid) || 0, totals.total));

      const sale = (await save("tij_sales", {
        customer_id: customerId || null,
        sold_on: today(),
        discount: totals.discount,
        delivery_fee: totals.delivery,
        delivery_cost: totals.deliveryCost,
        payment,
        paid: paidNow,
        notes: notes.trim() || null,
      })) as { id: string; number: number };

      await insertMany(
        "tij_sale_lines",
        lines.map((l) => ({
          sale_id: sale.id,
          item_id: l.item_id,
          qty: l.qty,
          unit_price: l.unit_price,
          /** المجمَّدة — لا تُقرأ من الصنف بعد اليوم */
          unit_cost: l.unit_cost,
        })),
      );

      /** الخصم من المخزون سطرٌ في الدفتر لا تعديلُ عمود */
      await insertMany(
        "tij_moves",
        lines.map((l) => ({
          item_id: l.item_id,
          qty: -l.qty,
          unit_cost: l.unit_cost,
          reason: "sale",
          ref_id: sale.id,
          moved_on: today(),
        })),
      );

      setDone(sale.number);
      reset();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر حفظ البيعة");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="relative">
          <input
            className={tField}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث عن صنف بالاسم أو الرمز"
          />
          {found.length > 0 && (
            <div className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-t-line bg-t-surface shadow-t-md">
              {found.map((i) => {
                const n = Number(levels.get(i.id)?.qty ?? 0);
                return (
                  <button
                    key={i.id}
                    onClick={() => add(i)}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-start text-xs hover:bg-t-raised"
                  >
                    <span className="min-w-0 flex-1 truncate">{i.name}</span>
                    <span
                      className="mark shrink-0 text-[10px]"
                      style={{ color: n > 0 ? "var(--t-dim)" : "var(--t-danger)" }}
                    >
                      {qtyText(n)} {i.unit}
                    </span>
                    <span className="mark shrink-0 font-semibold">{money(i.price)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {lines.length === 0 ? (
          <Empty title="السلّة فارغة" hint="ابحث عن صنفٍ أعلاه لتضيفه" />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-t-line bg-t-surface shadow-t-sm">
            {lines.map((l, i) => (
              <div
                key={l.item_id}
                className={
                  "flex flex-wrap items-center gap-2 px-3 py-2.5 " +
                  (i > 0 ? "border-t border-t-line/60" : "")
                }
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium">{l.name}</span>
                  <span className="mark block text-[10px] text-t-faint">
                    التكلفة {money(l.unit_cost)} · المتاح {qtyText(l.available)}
                  </span>
                </span>

                <input
                  type="number"
                  className={tField + " mark w-16 py-1.5 text-center text-xs"}
                  value={l.qty}
                  onChange={(e) => setLine(l.item_id, { qty: Number(e.target.value) || 0 })}
                />
                <input
                  type="number"
                  className={tField + " mark w-24 py-1.5 text-center text-xs"}
                  value={l.unit_price}
                  onChange={(e) => setLine(l.item_id, { unit_price: Number(e.target.value) || 0 })}
                />
                <span className="mark w-24 shrink-0 text-end text-xs font-semibold">
                  {money(l.qty * l.unit_price)}
                </span>
                <button onClick={() => drop(l.item_id)} className="shrink-0 px-1 text-t-danger">
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <aside className="flex w-full shrink-0 flex-col gap-3 lg:w-80">
        {error && (
          <p className="rounded-lg bg-t-danger/10 px-3 py-2 text-xs text-t-danger">{error}</p>
        )}

        {/* نقصُ المخزون يُقال ولا يُمنع: قد تبيع ما في الطريق، والدفتر يُصحَّح بالجرد */}
        {short.length > 0 && (
          <p className="rounded-lg bg-t-warn/10 px-3 py-2 text-xs leading-relaxed text-t-warn">
            {short.map((l) => l.name).join("، ")} — الكمّية أكبر من الرصيد. سيصير الرصيد سالبًا.
          </p>
        )}

        {noCost.length > 0 && (
          <p className="rounded-lg bg-t-warn/10 px-3 py-2 text-xs leading-relaxed text-t-warn">
            {noCost.map((l) => l.name).join("، ")} — بلا تكلفة مسجَّلة، فسيُحسب ربحُها كاملًا.
            سجّل رصيدها الافتتاحي بتكلفته من شاشة المخزون.
          </p>
        )}

        <div className="flex flex-col gap-3 rounded-2xl border border-t-line bg-t-surface p-4 shadow-t-sm">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-t-dim">العميل</span>
            <select
              className={tField}
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                const c = customers.find((x) => x.id === e.target.value);
                if (!c?.credit_allowed) setPayment("cash");
              }}
            >
              <option value="">— عميل عابر —</option>
              {customers
                .filter((c) => c.is_active)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.credit_allowed ? " (آجل مسموح)" : ""}
                  </option>
                ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setPayment("cash")}
              className={tOption(payment === "cash") + " py-2 text-xs"}
            >
              نقدًا
            </button>
            <button
              onClick={() => setPayment("credit")}
              disabled={!customer?.credit_allowed}
              className={tOption(payment === "credit") + " py-2 text-xs disabled:opacity-40"}
              title={customer?.credit_allowed ? "" : "اختر عميلًا مأذونًا له بالآجل"}
            >
              آجل
            </button>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-t-dim">الخصم</span>
            <input
              type="number"
              className={tField + " mark"}
              value={discount}
              onChange={(e) => setDiscount(Number(e.target.value) || 0)}
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-t-dim">توصيل على العميل</span>
              <input
                type="number"
                className={tField + " mark"}
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(Number(e.target.value) || 0)}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-t-dim">أجرة المندوب</span>
              <input
                type="number"
                className={tField + " mark"}
                value={deliveryCost}
                onChange={(e) => setDeliveryCost(Number(e.target.value) || 0)}
                placeholder="0"
              />
            </label>
          </div>
          {deliveryFee > 0 && (
            <p className="text-[10px] leading-relaxed text-t-faint">
              {deliveryCost > 0
                ? "ربح التوصيل " + (deliveryFee - deliveryCost).toFixed(2)
                : "توصّله بنفسك، فالرسم كلّه ربح. واتركه صفرًا إن لم تدفع لأحد."}
            </p>
          )}

          {payment === "credit" && (
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-t-dim">المدفوع الآن</span>
              <input
                type="number"
                className={tField + " mark"}
                value={paid}
                onChange={(e) => setPaid(e.target.value)}
                placeholder="0"
              />
            </label>
          )}

          <input
            className={tField}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="ملاحظة"
          />
        </div>

        <div className="flex flex-col gap-2 rounded-2xl border border-t-line bg-t-surface p-4 shadow-t-sm text-xs">
          <Row label="المجموع" value={money(totals.subtotal)} />
          {totals.discount > 0 && <Row label="الخصم" value={"− " + money(totals.discount)} />}
          {totals.delivery > 0 && <Row label="التوصيل" value={money(totals.delivery)} />}
          <div className="flex items-baseline justify-between border-t border-t-line pt-2 text-sm font-bold">
            <span>الإجمالي</span>
            <span className="mark text-t-brand">{money(totals.total)}</span>
          </div>
          {totals.tax > 0 && (
            <Row label={`منها ض.ق.م ${settings?.tax_percent}٪`} value={money(totals.tax)} faint />
          )}
          <Row label="تكلفة البضاعة" value={money(totals.cost)} faint />
          {totals.deliveryCost > 0 && (
            <Row label="أجرة المندوب" value={money(totals.deliveryCost)} faint />
          )}
          <div className="flex items-baseline justify-between">
            <span className="text-t-dim">الربح</span>
            <span
              className="mark font-semibold"
              style={{ color: totals.profit >= 0 ? "var(--t-ok)" : "var(--t-danger)" }}
            >
              {money(totals.profit)}
              {totals.margin !== null && (
                <span className="ms-1 text-[10px] font-normal">
                  ({Math.round(totals.margin)}٪)
                </span>
              )}
            </span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => void submit()}
            disabled={busy || lines.length === 0}
            className={tPrimary + " flex-1"}
          >
            {busy ? "جارٍ الحفظ…" : "احفظ البيعة"}
          </button>
          {lines.length > 0 && (
            <button onClick={reset} className={tGhost}>
              إلغاء
            </button>
          )}
        </div>
      </aside>

      <Modal
        open={done !== null}
        onClose={() => setDone(null)}
        title="تمّت البيعة"
        footer={
          <button onClick={() => setDone(null)} className={tPrimary + " w-full"}>
            بيعة جديدة
          </button>
        }
      >
        <p className="py-4 text-center text-sm">
          حُفظت الفاتورة رقم <span className="mark font-bold text-t-brand">{done}</span>، وخُصم
          المخزون.
        </p>
      </Modal>
    </div>
  );
}

function Row({ label, value, faint }: { label: string; value: string; faint?: boolean }) {
  return (
    <div className="flex items-baseline justify-between">
      <span className={faint ? "text-t-faint" : "text-t-dim"}>{label}</span>
      <span className={"mark " + (faint ? "text-t-faint" : "")}>{value}</span>
    </div>
  );
}
