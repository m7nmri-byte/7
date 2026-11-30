"use client";

import { useMemo, useState } from "react";
import type { Customer, Item, Sale, SaleLine, Settings } from "../types";
import { PAYMENT_LABEL } from "../types";
import { insertMany, remove } from "../db";
import { fmtDate, money, qtyText, saleTotals } from "../money";
import { Empty, Stat, Tag, tField, tGhost } from "../ui";
import { Modal } from "../Modal";

export function Sales({
  sales,
  lines,
  items,
  customers,
  settings,
  onChanged,
}: {
  sales: Sale[];
  lines: SaleLine[];
  items: Item[];
  customers: Customer[];
  settings: Settings | null;
  onChanged: () => void;
}) {
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [open, setOpen] = useState<Sale | null>(null);
  const [error, setError] = useState<string | null>(null);

  const itemName = (id: string) => items.find((i) => i.id === id)?.name ?? "صنف محذوف";
  const custName = (id: string | null) =>
    id ? (customers.find((c) => c.id === id)?.name ?? "—") : "عميل عابر";

  const linesOf = (saleId: string) => lines.filter((l) => l.sale_id === saleId);

  const totalsOf = (s: Sale) =>
    saleTotals(
      linesOf(s.id),
      s.discount,
      Number(settings?.tax_percent ?? 0),
      Number(s.delivery_fee),
      Number(s.delivery_cost),
    );

  const shown = useMemo(() => {
    const t = q.trim();
    return sales.filter((s) => {
      if (from && s.sold_on < from) return false;
      if (to && s.sold_on > to) return false;
      if (!t) return true;
      return (
        String(s.number).includes(t) ||
        custName(s.customer_id).includes(t) ||
        linesOf(s.id).some((l) => itemName(l.item_id).includes(t))
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sales, lines, items, customers, q, from, to]);

  const sum = useMemo(() => {
    let revenue = 0;
    let profit = 0;
    for (const s of shown) {
      const t = totalsOf(s);
      revenue += t.total;
      profit += t.profit;
    }
    return { revenue, profit, count: shown.length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, lines, settings]);

  /**
   * حذف البيعة يردّ بضاعتها إلى المخزون.
   *
   * وحركة الردّ سطرٌ جديد لا حذفٌ للسطر القديم: الدفتر سجلّ ما جرى،
   * ومحوُ الماضي منه يُضيع أثر الخطأ ومن صحّحه.
   */
  const drop = async (s: Sale) => {
    setError(null);
    try {
      const mine = linesOf(s.id);
      await insertMany(
        "tij_moves",
        mine.map((l) => ({
          item_id: l.item_id,
          qty: l.qty,
          unit_cost: l.unit_cost,
          reason: "return_in",
          ref_id: s.id,
          moved_on: s.sold_on,
          note: "إلغاء الفاتورة " + s.number,
        })),
      );
      await remove("tij_sales", s.id);
      setOpen(null);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر الحذف");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {error && <p className="rounded-lg bg-t-danger/10 px-3 py-2 text-xs text-t-danger">{error}</p>}

      <div className="grid grid-cols-3 gap-3">
        <Stat label="عدد الفواتير" value={sum.count} />
        <Stat label="المبيعات" value={money(sum.revenue)} tone="var(--t-brand)" />
        <Stat
          label="الربح الإجمالي"
          value={money(sum.profit)}
          tone={sum.profit >= 0 ? "var(--t-ok)" : "var(--t-danger)"}
        />
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <input
          className={tField + " min-w-44 flex-1"}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="رقم الفاتورة، أو عميل، أو صنف"
        />
        <label className="flex flex-col gap-1">
          <span className="text-[10px] text-t-faint">من</span>
          <input type="date" className={tField + " w-auto"} value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[10px] text-t-faint">إلى</span>
          <input type="date" className={tField + " w-auto"} value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>

      {shown.length === 0 ? (
        <Empty title="لا فواتير" hint="ستظهر هنا كل بيعة تُسجّلها" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-t-line bg-t-surface shadow-t-sm">
          {shown.map((s, i) => {
            const t = totalsOf(s);
            const due = t.total - Number(s.paid);
            return (
              <button
                key={s.id}
                onClick={() => setOpen(s)}
                className={
                  "flex w-full items-center gap-3 px-4 py-3 text-start hover:bg-t-raised " +
                  (i > 0 ? "border-t border-t-line" : "")
                }
              >
                <span className="mark w-10 shrink-0 text-center text-xs font-bold text-t-brand">
                  {s.number}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium">
                    {custName(s.customer_id)}
                  </span>
                  <span className="mark block text-[10px] text-t-faint">
                    {fmtDate(s.sold_on)} · {linesOf(s.id).length} صنفًا
                  </span>
                </span>

                {s.payment === "credit" && due > 0 && (
                  <Tag tone="var(--t-warn)">باقٍ {money(due)}</Tag>
                )}

                <span
                  className="mark hidden w-20 shrink-0 text-end text-[11px] sm:block"
                  style={{ color: t.profit >= 0 ? "var(--t-ok)" : "var(--t-danger)" }}
                >
                  {money(t.profit)}
                </span>
                <span className="mark w-24 shrink-0 text-end text-sm font-semibold">
                  {money(t.total)}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(open)}
        wide
        onClose={() => setOpen(null)}
        title={open ? "فاتورة " + open.number : ""}
        footer={
          open && (
            <button onClick={() => void drop(open)} className={tGhost + " w-full text-t-danger"}>
              احذف الفاتورة وأعد بضاعتها للمخزون
            </button>
          )
        }
      >
        {open && (
          <>
            <div className="flex flex-wrap gap-2">
              <Tag>{fmtDate(open.sold_on)}</Tag>
              <Tag>{custName(open.customer_id)}</Tag>
              <Tag tone={open.payment === "credit" ? "var(--t-warn)" : "var(--t-ok)"}>
                {PAYMENT_LABEL[open.payment] ?? open.payment}
              </Tag>
            </div>

            <div className="overflow-hidden rounded-xl border border-t-line">
              {linesOf(open.id).map((l, i) => (
                <div
                  key={l.id}
                  className={
                    "flex items-center gap-3 px-3 py-2 text-xs " +
                    (i > 0 ? "border-t border-t-line/60" : "")
                  }
                >
                  <span className="min-w-0 flex-1 truncate">{itemName(l.item_id)}</span>
                  <span className="mark shrink-0 text-[10px] text-t-faint">
                    تكلفة {money(l.unit_cost)}
                  </span>
                  <span className="mark w-20 shrink-0 text-center text-t-dim">
                    {qtyText(l.qty)} × {money(l.unit_price)}
                  </span>
                  <span className="mark w-20 shrink-0 text-end font-semibold">
                    {money(l.qty * l.unit_price)}
                  </span>
                </div>
              ))}
            </div>

            {(() => {
              const t = totalsOf(open);
              const due = t.total - Number(open.paid);
              return (
                <dl className="flex flex-col gap-1.5 rounded-xl bg-t-raised px-4 py-3 text-xs">
                  <Row label="المجموع" value={money(t.subtotal)} />
                  {t.discount > 0 && <Row label="الخصم" value={"− " + money(t.discount)} />}
                  {t.delivery > 0 && <Row label="التوصيل" value={money(t.delivery)} />}
                  <div className="flex justify-between border-t border-t-line pt-1.5 text-sm font-bold">
                    <dt>الإجمالي</dt>
                    <dd className="mark">{money(t.total)}</dd>
                  </div>
                  {t.tax > 0 && (
                    <Row label={`منها ض.ق.م ${settings?.tax_percent}٪`} value={money(t.tax)} />
                  )}
                  <Row label="تكلفة البضاعة" value={money(t.cost)} />
                  {t.deliveryCost > 0 && (
                    <Row label="أجرة المندوب" value={money(t.deliveryCost)} />
                  )}
                  <div className="flex justify-between">
                    <dt className="text-t-dim">الربح</dt>
                    <dd
                      className="mark font-semibold"
                      style={{ color: t.profit >= 0 ? "var(--t-ok)" : "var(--t-danger)" }}
                    >
                      {money(t.profit)}
                    </dd>
                  </div>
                  <Row label="المدفوع" value={money(open.paid)} />
                  {due > 0 && <Row label="الباقي" value={money(due)} />}
                </dl>
              );
            })()}

            {open.notes && <p className="text-xs leading-relaxed text-t-dim">{open.notes}</p>}
          </>
        )}
      </Modal>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-t-dim">{label}</dt>
      <dd className="mark">{value}</dd>
    </div>
  );
}
