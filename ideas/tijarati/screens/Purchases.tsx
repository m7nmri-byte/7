"use client";

import { useMemo, useState } from "react";
import type { Item, Purchase } from "../types";
import { insertMany, save } from "../db";
import { fmtDate, money, qtyText, today } from "../money";
import { Empty, tField, tGhost, tPrimary } from "../ui";
import { Modal } from "../Modal";

type Line = { item_id: string; name: string; qty: number; unit_cost: number };

export function Purchases({
  purchases,
  items,
  onChanged,
}: {
  purchases: Purchase[];
  items: Item[];
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [supplier, setSupplier] = useState("");
  const [boughtOn, setBoughtOn] = useState(today());
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const found = useMemo(() => {
    const t = q.trim();
    if (!t) return [];
    return items.filter((i) => i.name.includes(t) || (i.sku ?? "").includes(t)).slice(0, 8);
  }, [items, q]);

  const goods = lines.reduce((s, l) => s + l.qty * l.unit_cost, 0);

  const add = (item: Item) => {
    setQ("");
    setLines((cur) =>
      cur.some((l) => l.item_id === item.id)
        ? cur
        : [...cur, { item_id: item.id, name: item.name, qty: 1, unit_cost: 0 }],
    );
  };

  const setLine = (id: string, p: Partial<Line>) =>
    setLines((cur) => cur.map((l) => (l.item_id === id ? { ...l, ...p } : l)));

  const reset = () => {
    setLines([]);
    setSupplier("");
    setNotes("");
    setBoughtOn(today());
  };

  const submit = async () => {
    if (!lines.length) return;
    setError(null);
    setBusy(true);
    try {
      const purchase = (await save("tij_purchases", {
        supplier: supplier.trim() || null,
        bought_on: boughtOn,
        notes: notes.trim() || null,
      })) as { id: string; number: number };

      await insertMany(
        "tij_purchase_lines",
        lines.map((l) => ({
          purchase_id: purchase.id,
          item_id: l.item_id,
          qty: l.qty,
          unit_cost: l.unit_cost,
        })),
      );

      /** حركة الدخول بتكلفة الشراء، فيُعاد حساب المتوسّط المرجّح */
      await insertMany(
        "tij_moves",
        lines.map((l) => ({
          item_id: l.item_id,
          qty: l.qty,
          unit_cost: l.unit_cost,
          reason: "purchase",
          ref_id: purchase.id,
          moved_on: boughtOn,
        })),
      );

      reset();
      setOpen(false);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر حفظ الفاتورة");
    } finally {
      setBusy(false);
    }
  };


  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs leading-relaxed text-t-dim">
          كل شحنةٍ تدخل ترفع الرصيد وتُعيد حساب متوسّط التكلفة المرجّح.
        </p>
        <button onClick={() => setOpen(true)} className={tPrimary}>
          + فاتورة شراء
        </button>
      </div>

      {purchases.length === 0 ? (
        <Empty title="لا مشتريات" hint="سجّل هنا ما تشتريه من بضاعة ليدخل المخزون" />
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-t-line bg-t-surface shadow-t-sm">
            {purchases.map((p, i) => (
              <div
                key={p.id}
                className={
                  "flex items-center gap-3 px-4 py-3 " + (i > 0 ? "border-t border-t-line" : "")
                }
              >
                <span className="mark w-10 shrink-0 text-center text-xs font-bold text-t-brand">
                  {p.number}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium">
                    {p.supplier ?? "بلا مورّد"}
                  </span>
                  <span className="mark block text-[10px] text-t-faint">
                    {fmtDate(p.bought_on)}
                    {p.notes ? " · " + p.notes : ""}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      <Modal
        open={open}
        wide
        onClose={() => setOpen(false)}
        title="فاتورة شراء"
        footer={
          <div className="flex gap-2">
            <button
              onClick={() => void submit()}
              disabled={busy || lines.length === 0}
              className={tPrimary + " flex-1"}
            >
              {busy ? "جارٍ الحفظ…" : "احفظ وأدخِل للمخزون"}
            </button>
            <button onClick={() => setOpen(false)} className={tGhost}>
              إلغاء
            </button>
          </div>
        }
      >
        {error && <p className="rounded-lg bg-t-danger/10 px-3 py-2 text-xs text-t-danger">{error}</p>}

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-t-dim">المورّد</span>
            <input className={tField} value={supplier} onChange={(e) => setSupplier(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-t-dim">التاريخ</span>
            <input
              type="date"
              className={tField}
              value={boughtOn}
              onChange={(e) => setBoughtOn(e.target.value)}
            />
          </label>
        </div>

        <div className="relative">
          <input
            className={tField}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="أضف صنفًا"
          />
          {found.length > 0 && (
            <div className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-t-line bg-t-surface shadow-t-md">
              {found.map((i) => (
                <button
                  key={i.id}
                  onClick={() => add(i)}
                  className="block w-full truncate px-3 py-2 text-start text-xs hover:bg-t-raised"
                >
                  {i.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {lines.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-t-line">
            {lines.map((l, i) => (
              <div
                key={l.item_id}
                className={
                  "flex flex-wrap items-center gap-2 px-3 py-2.5 " +
                  (i > 0 ? "border-t border-t-line/60" : "")
                }
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs">{l.name}</span>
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
                  value={l.unit_cost}
                  onChange={(e) => setLine(l.item_id, { unit_cost: Number(e.target.value) || 0 })}
                  placeholder="التكلفة"
                />
                <span className="mark w-24 shrink-0 text-end text-xs font-semibold">
                  {money(l.qty * l.unit_cost)}
                </span>
                <button
                  onClick={() => setLines((c) => c.filter((x) => x.item_id !== l.item_id))}
                  className="shrink-0 px-1 text-t-danger"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <input
          className={tField}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="ملاحظة"
        />

        {lines.length > 0 && (
          <dl className="flex flex-col gap-1.5 rounded-xl bg-t-raised px-4 py-3 text-xs">
            <div className="flex justify-between font-bold">
              <dt>إجمالي الفاتورة</dt>
              <dd className="mark">{money(goods)}</dd>
            </div>
            <p className="text-[10px] text-t-faint">
              {qtyText(lines.reduce((s, l) => s + l.qty, 0))} وحدة تدخل المخزون
            </p>
          </dl>
        )}
      </Modal>
    </div>
  );
}
