"use client";

import { useEffect, useState } from "react";
import type { Category, Item, Move, Settings, Stock } from "../types";
import { REASON_LABEL } from "../types";
import { fetchMoves, remove, save } from "../db";
import { fmtDate, money, qtyText, today } from "../money";
import { Modal } from "../Modal";
import { tField, tGhost, tOption, tPrimary } from "../ui";

export function ItemSheet({
  draft,
  categories,
  stock,
  settings,
  onClose,
  onSaved,
}: {
  draft: Partial<Item>;
  categories: Category[];
  stock: Stock | null;
  settings: Settings | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [row, setRow] = useState<Partial<Item>>(draft);
  const [tab, setTab] = useState<"info" | "count" | "history">("info");
  const [error, setError] = useState<string | null>(null);
  const [moves, setMoves] = useState<Move[] | null>(draft.id ? null : []);

  /** الجرد: العدّ الفعليّ وتكلفة الافتتاح إن لم يكن للصنف تاريخ */
  const [counted, setCounted] = useState("");
  const [openCost, setOpenCost] = useState("");
  const [countNote, setCountNote] = useState("");

  useEffect(() => {
    if (!draft.id) return;
    let alive = true;
    fetchMoves(draft.id)
      .then((m) => alive && setMoves(m))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : "تعذّر التحميل"));
    return () => {
      alive = false;
    };
  }, [draft.id]);

  const onHand = Number(stock?.qty ?? 0);
  const avg = Number(stock?.avg_cost ?? 0);
  const hasHistory = (moves ?? []).length > 0;

  const guard = async (fn: () => Promise<void>) => {
    setError(null);
    try {
      await fn();
      if (row.id) setMoves(await fetchMoves(row.id));
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر الحفظ");
    }
  };

  const submit = () =>
    void guard(async () => {
      if (!row.name?.trim()) return;
      const saved = (await save("tij_items", {
        ...(row.id ? { id: row.id } : {}),
        name: row.name.trim(),
        sku: row.sku?.trim() || null,
        category_id: row.category_id ?? null,
        unit: row.unit?.trim() || "قطعة",
        price: Number(row.price ?? 0),
        min_qty: Number(row.min_qty ?? 0),
        image_url: row.image_url ?? null,
        notes: row.notes ?? null,
        is_active: row.is_active ?? true,
      })) as Item;
      setRow(saved);
      if (!row.id) setTab("count");
    });

  /**
   * الجرد يكتب فرقًا لا رصيدًا.
   *
   * الدفتر سجلّ حركات، فتسجيل الرصيد كاملًا يضاعفه. والمكتوب هو
   * ما بين المعدود وما في الدفتر، موجبًا كان أو سالبًا.
   */
  const applyCount = () =>
    void guard(async () => {
      if (!row.id) return;
      const actual = Number(counted);
      if (!Number.isFinite(actual)) {
        setError("اكتب العدد الفعليّ");
        return;
      }
      const diff = Math.round((actual - onHand) * 1000) / 1000;
      if (diff === 0) {
        setError("العدد الفعليّ يطابق الدفتر — لا فرق يُسجَّل");
        return;
      }

      /** أوّل إدخالٍ لصنفٍ بلا تاريخ رصيدٌ افتتاحي بتكلفته، لا تسوية */
      const opening = !hasHistory;
      const cost = opening ? Number(openCost) || 0 : avg;

      if (opening && cost <= 0) {
        setError("اكتب تكلفة الوحدة للرصيد الافتتاحي — بلا تكلفة لا رِبح يُحسب");
        return;
      }

      await save("tij_moves", {
        item_id: row.id,
        qty: diff,
        unit_cost: cost,
        reason: opening ? "opening" : "adjust",
        moved_on: today(),
        note: countNote.trim() || null,
      });

      setCounted("");
      setOpenCost("");
      setCountNote("");
    });

  const TABS = [
    { k: "info" as const, t: "البيانات" },
    { k: "count" as const, t: "الجرد" },
    { k: "history" as const, t: "الحركة" },
  ];

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={row.id ? row.name ?? "صنف" : "صنف جديد"}
      footer={
        <div className="flex gap-2">
          <button onClick={submit} className={tPrimary + " flex-1"}>
            حفظ
          </button>
          {row.id && (
            <button
              onClick={() =>
                void guard(async () => {
                  const id = row.id;
                  if (!id) return;
                  await remove("tij_items", id);
                  onClose();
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
      {error && <p className="rounded-lg bg-t-danger/10 px-3 py-2 text-xs text-t-danger">{error}</p>}

      {row.id && (
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-t-raised px-3 py-2">
            <span className="mark block text-sm font-bold">{qtyText(onHand)}</span>
            <span className="text-[10px] text-t-dim">الرصيد</span>
          </div>
          <div className="rounded-xl bg-t-raised px-3 py-2">
            <span className="mark block text-sm font-bold">{money(avg)}</span>
            <span className="text-[10px] text-t-dim">متوسّط التكلفة</span>
          </div>
          <div className="rounded-xl bg-t-raised px-3 py-2">
            <span className="mark block text-sm font-bold">{money(Math.max(0, onHand) * avg)}</span>
            <span className="text-[10px] text-t-dim">قيمة الرصيد</span>
          </div>
        </div>
      )}

      <div className="flex gap-1 rounded-xl bg-t-raised p-1">
        {TABS.map((x) => (
          <button
            key={x.k}
            onClick={() => setTab(x.k)}
            disabled={!row.id && x.k !== "info"}
            className={
              "flex-1 rounded-lg px-3 py-2 text-xs transition disabled:opacity-40 " +
              (tab === x.k ? "bg-t-surface font-semibold shadow-t-sm" : "text-t-dim")
            }
          >
            {x.t}
          </button>
        ))}
      </div>

      {tab === "info" && (
        <>
          <input
            className={tField}
            value={row.name ?? ""}
            onChange={(e) => setRow({ ...row, name: e.target.value })}
            placeholder="اسم الصنف"
          />

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-t-dim">الرمز</span>
              <input
                className={tField + " mark"}
                value={row.sku ?? ""}
                onChange={(e) => setRow({ ...row, sku: e.target.value || null })}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-t-dim">الوحدة</span>
              <input
                className={tField}
                value={row.unit ?? ""}
                onChange={(e) => setRow({ ...row, unit: e.target.value })}
                placeholder="قطعة، كرتون، كجم"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-t-dim">سعر البيع</span>
              <input
                type="number"
                className={tField + " mark"}
                value={row.price ?? 0}
                onChange={(e) => setRow({ ...row, price: Number(e.target.value) || 0 })}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-t-dim">
                حدّ التنبيه {row.min_qty ? "" : `(العام: ${settings?.low_stock_at ?? 0})`}
              </span>
              <input
                type="number"
                className={tField + " mark"}
                value={row.min_qty ?? 0}
                onChange={(e) => setRow({ ...row, min_qty: Number(e.target.value) || 0 })}
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-t-dim">الفئة</span>
            <select
              className={tField}
              value={row.category_id ?? ""}
              onChange={(e) => setRow({ ...row, category_id: e.target.value || null })}
            >
              <option value="">— بلا فئة —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <textarea
            className={tField + " min-h-20 resize-none"}
            value={row.notes ?? ""}
            onChange={(e) => setRow({ ...row, notes: e.target.value || null })}
            placeholder="ملاحظات"
          />

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setRow({ ...row, is_active: true })}
              className={tOption(row.is_active ?? true) + " py-2 text-xs"}
            >
              فعّال
            </button>
            <button
              onClick={() => setRow({ ...row, is_active: false })}
              className={tOption(row.is_active === false) + " py-2 text-xs"}
            >
              موقوف
            </button>
          </div>
        </>
      )}

      {tab === "count" && (
        <>
          <p className="rounded-xl bg-t-raised px-4 py-3 text-xs leading-relaxed text-t-dim">
            {hasHistory
              ? "اكتب العدد الفعليّ بعد العدّ، ويُسجَّل الفرق تسويةً بمتوسّط التكلفة الحالي — فيبقى في الدفتر أثرٌ لمن سأل لماذا تغيّر الرصيد."
              : "هذا أوّل إدخالٍ لهذا الصنف، فيُسجَّل رصيدًا افتتاحيًّا. والتكلفة لازمة: بلا ثمنِ ما عندك لا يُعرف ربحُ ما تبيعه."}
          </p>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-t-dim">العدد الفعليّ</span>
              <input
                type="number"
                className={tField + " mark"}
                value={counted}
                onChange={(e) => setCounted(e.target.value)}
                placeholder={qtyText(onHand)}
              />
            </label>

            {!hasHistory && (
              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-t-dim">تكلفة الوحدة</span>
                <input
                  type="number"
                  className={tField + " mark"}
                  value={openCost}
                  onChange={(e) => setOpenCost(e.target.value)}
                  placeholder="بكم اشتريتها"
                />
              </label>
            )}
          </div>

          {counted !== "" && Number.isFinite(Number(counted)) && (
            <p className="mark text-xs text-t-dim">
              {(() => {
                const diff = Math.round((Number(counted) - onHand) * 1000) / 1000;
                if (diff === 0) return "يطابق الدفتر — لا فرق يُسجَّل";
                return diff > 0
                  ? `زيادة ${qtyText(diff)} عن الدفتر`
                  : `نقص ${qtyText(-diff)} عن الدفتر`;
              })()}
            </p>
          )}

          <input
            className={tField}
            value={countNote}
            onChange={(e) => setCountNote(e.target.value)}
            placeholder="سبب الفرق — تالف، هديّة، خطأ إدخال…"
          />

          <button onClick={applyCount} className={tPrimary + " self-start"}>
            {hasHistory ? "سجّل التسوية" : "سجّل الرصيد الافتتاحي"}
          </button>
        </>
      )}

      {tab === "history" && (
        <>
          {moves === null ? (
            <p className="py-6 text-center text-xs text-t-faint">جارٍ التحميل…</p>
          ) : moves.length === 0 ? (
            <p className="py-6 text-center text-xs text-t-faint">لا حركة بعد</p>
          ) : (
            <div className="overflow-hidden rounded-xl border border-t-line">
              {moves.map((m, i) => (
                <div
                  key={m.id}
                  className={
                    "flex items-center gap-3 px-3 py-2.5 text-xs " +
                    (i > 0 ? "border-t border-t-line/60" : "")
                  }
                >
                  <span className="mark w-20 shrink-0 text-[10px] text-t-faint">
                    {fmtDate(m.moved_on)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block">{REASON_LABEL[m.reason] ?? m.reason}</span>
                    {m.note && (
                      <span className="block truncate text-[10px] text-t-faint">{m.note}</span>
                    )}
                  </span>
                  <span className="mark shrink-0 text-[10px] text-t-faint">
                    {money(m.unit_cost)}
                  </span>
                  <span
                    className="mark w-16 shrink-0 text-end font-semibold"
                    style={{ color: m.qty >= 0 ? "var(--t-ok)" : "var(--t-danger)" }}
                  >
                    {m.qty >= 0 ? "+" : "−"}
                    {qtyText(Math.abs(m.qty))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
