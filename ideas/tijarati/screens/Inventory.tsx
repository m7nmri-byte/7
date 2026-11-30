"use client";

import { useMemo, useState } from "react";
import type { Category, Item, Settings, Stock } from "../types";
import { remove, save } from "../db";
import { byItem, isLow, money, qtyText, stockValue } from "../money";
import { Empty, Stat, tField, tGhost, tOption, tPrimary } from "../ui";
import { Modal } from "../Modal";
import { ItemSheet } from "./ItemSheet";

type Filter = "all" | "low" | "out" | "off";

const FILTERS: [Filter, string][] = [
  ["all", "الكل"],
  ["low", "تحت الحدّ"],
  ["out", "نفد"],
  ["off", "موقوف"],
];

export function Inventory({
  items,
  stock,
  categories,
  settings,
  onChanged,
}: {
  items: Item[];
  stock: Stock[];
  categories: Category[];
  settings: Settings | null;
  onChanged: () => void;
}) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [catId, setCatId] = useState("");
  const [open, setOpen] = useState<Item | null>(null);
  const [draft, setDraft] = useState<Partial<Item> | null>(null);
  const [catDraft, setCatDraft] = useState<Partial<Category> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const levels = useMemo(() => byItem(stock), [stock]);
  const qtyOf = (id: string) => Number(levels.get(id)?.qty ?? 0);
  const costOf = (id: string) => Number(levels.get(id)?.avg_cost ?? 0);

  const shown = useMemo(() => {
    const t = q.trim();
    return items.filter((i) => {
      const n = qtyOf(i.id);
      if (filter === "off" && i.is_active) return false;
      if (filter !== "off" && !i.is_active) return false;
      if (filter === "low" && !(isLow(i, n, settings) && n > 0)) return false;
      if (filter === "out" && n > 0) return false;
      if (catId && i.category_id !== catId) return false;
      return !t || i.name.includes(t) || (i.sku ?? "").includes(t);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, q, filter, catId, levels, settings]);

  const totals = useMemo(() => {
    const active = items.filter((i) => i.is_active);
    const low = active.filter((i) => {
      const n = qtyOf(i.id);
      return n > 0 && isLow(i, n, settings);
    }).length;
    const out = active.filter((i) => qtyOf(i.id) <= 0).length;
    return { value: stockValue(stock), low, out, count: active.length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, stock, levels, settings]);

  const guard = async (fn: () => Promise<void>) => {
    setError(null);
    try {
      await fn();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر الحفظ");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {error && <p className="rounded-lg bg-t-danger/10 px-3 py-2 text-xs text-t-danger">{error}</p>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="قيمة المخزون بالتكلفة" value={money(totals.value)} tone="var(--t-brand)" />
        <Stat label="أصناف فعّالة" value={totals.count} />
        <Stat
          label="تحت الحدّ"
          value={totals.low}
          tone={totals.low ? "var(--t-warn)" : undefined}
        />
        <Stat label="نفد" value={totals.out} tone={totals.out ? "var(--t-danger)" : undefined} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          className={tField + " min-w-44 flex-1"}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="بحث بالاسم أو الرمز"
        />

        <div className="flex gap-1 rounded-xl bg-t-raised p-1">
          {FILTERS.map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={
                "rounded-lg px-3 py-1.5 text-xs transition " +
                (filter === k ? "bg-t-surface font-semibold shadow-t-sm" : "text-t-dim")
              }
            >
              {label}
            </button>
          ))}
        </div>

        <select className={tField + " w-auto"} value={catId} onChange={(e) => setCatId(e.target.value)}>
          <option value="">كل الفئات</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <button onClick={() => setCatDraft({ sort_order: categories.length })} className={tGhost + " text-xs"}>
          + فئة
        </button>
        <button
          onClick={() => setDraft({ unit: "قطعة", price: 0, min_qty: 0, is_active: true })}
          className={tPrimary}
        >
          + صنف
        </button>
      </div>

      {shown.length === 0 ? (
        <Empty
          title="لا أصناف هنا"
          hint={q || catId ? "جرّب بحثًا آخر" : "ابدأ بإضافة أصنافك ورصيدها الافتتاحي"}
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-t-line bg-t-surface shadow-t-sm">
          <table className="w-full min-w-[42rem] border-collapse text-xs">
            <thead>
              <tr className="border-b border-t-line text-[11px] text-t-faint">
                <th className="px-4 py-2.5 text-start font-medium">الصنف</th>
                <th className="px-3 py-2.5 font-medium">الرصيد</th>
                <th className="px-3 py-2.5 font-medium">متوسّط التكلفة</th>
                <th className="px-3 py-2.5 font-medium">سعر البيع</th>
                <th className="px-3 py-2.5 font-medium">هامش الوحدة</th>
                <th className="px-3 py-2.5 font-medium">قيمة الرصيد</th>
              </tr>
            </thead>

            <tbody>
              {shown.map((i) => {
                const n = qtyOf(i.id);
                const cost = costOf(i.id);
                const unitProfit = Number(i.price) - cost;
                const low = isLow(i, n, settings);
                return (
                  <tr
                    key={i.id}
                    onClick={() => setOpen(i)}
                    className="cursor-pointer border-b border-t-line/60 last:border-0 hover:bg-t-raised"
                  >
                    <td className="px-4 py-2.5">
                      <span className="block truncate font-medium">{i.name}</span>
                      <span className="mark block text-[10px] text-t-faint">
                        {i.sku ?? "—"}
                        {i.category_id
                          ? " · " + (categories.find((c) => c.id === i.category_id)?.name ?? "")
                          : ""}
                      </span>
                    </td>

                    <td className="px-3 text-center">
                      <span
                        className="mark font-semibold"
                        style={{
                          color:
                            n <= 0
                              ? "var(--t-danger)"
                              : low
                                ? "var(--t-warn)"
                                : "var(--t-text)",
                        }}
                      >
                        {qtyText(n)}
                      </span>
                      <span className="block text-[10px] text-t-faint">{i.unit}</span>
                    </td>

                    <td className="mark px-3 text-center text-t-dim">{money(cost)}</td>
                    <td className="mark px-3 text-center font-medium">{money(i.price)}</td>

                    {/* الهامش بلون دلاليّ: البيع بأقلّ من التكلفة خسارةٌ تُرى */}
                    <td
                      className="mark px-3 text-center font-semibold"
                      style={{
                        color:
                          cost <= 0
                            ? "var(--t-faint)"
                            : unitProfit < 0
                              ? "var(--t-danger)"
                              : "var(--t-ok)",
                      }}
                    >
                      {cost <= 0 ? "—" : money(unitProfit)}
                    </td>

                    <td className="mark px-3 text-center text-t-dim">
                      {money(Math.max(0, n) * cost)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {(open || draft) && (
        <ItemSheet
          key={open?.id ?? "new"}
          draft={open ?? draft ?? {}}
          categories={categories}
          stock={open ? (levels.get(open.id) ?? null) : null}
          settings={settings}
          onClose={() => {
            setOpen(null);
            setDraft(null);
          }}
          onSaved={onChanged}
        />
      )}

      <Modal
        open={Boolean(catDraft)}
        onClose={() => setCatDraft(null)}
        title={catDraft?.id ? "تعديل فئة" : "فئة جديدة"}
        footer={
          <div className="flex gap-2">
            <button
              onClick={() =>
                void guard(async () => {
                  if (!catDraft?.name?.trim()) return;
                  await save("tij_categories", {
                    ...(catDraft.id ? { id: catDraft.id } : {}),
                    name: catDraft.name.trim(),
                    sort_order: Number(catDraft.sort_order ?? 0),
                  });
                  setCatDraft(null);
                })
              }
              className={tPrimary + " flex-1"}
            >
              حفظ
            </button>
            {catDraft?.id && (
              <button
                onClick={() =>
                  void guard(async () => {
                    const id = catDraft.id;
                    if (!id) return;
                    await remove("tij_categories", id);
                    setCatDraft(null);
                  })
                }
                className={tGhost}
              >
                حذف
              </button>
            )}
          </div>
        }
      >
        {catDraft && (
          <>
            <input
              className={tField}
              value={catDraft.name ?? ""}
              onChange={(e) => setCatDraft({ ...catDraft, name: e.target.value })}
              placeholder="اسم الفئة"
            />
            {categories.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCatDraft(c)}
                    className={tOption(catDraft.id === c.id) + " px-3 py-1.5 text-xs"}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </Modal>
    </div>
  );
}
