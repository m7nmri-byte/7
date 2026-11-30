"use client";

import { useMemo, useState } from "react";
import type { Expense } from "../types";
import { EXPENSE_CATEGORIES } from "../types";
import { remove, save } from "../db";
import { fmtDate, money, today } from "../money";
import { Empty, Stat, tField, tGhost, tOption, tPrimary } from "../ui";
import { Modal } from "../Modal";

export function Expenses({
  expenses,
  onChanged,
}: {
  expenses: Expense[];
  onChanged: () => void;
}) {
  const [draft, setDraft] = useState<Partial<Expense> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [month, setMonth] = useState(() => today().slice(0, 7));

  const shown = useMemo(
    () => expenses.filter((e) => !month || e.spent_on.startsWith(month)),
    [expenses, month],
  );

  const byCat = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of shown) m.set(e.category, (m.get(e.category) ?? 0) + Number(e.amount));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [shown]);

  const total = shown.reduce((s, e) => s + Number(e.amount), 0);

  /** أشهرٌ فيها مصروف، لا قائمة لا تنتهي */
  const months = useMemo(() => {
    const set = new Set(expenses.map((e) => e.spent_on.slice(0, 7)));
    set.add(today().slice(0, 7));
    return [...set].sort().reverse().slice(0, 24);
  }, [expenses]);

  const monthLabel = (key: string) => {
    const [y, m] = key.split("-");
    return new Intl.DateTimeFormat("ar-SA-u-nu-latn", { month: "long", year: "numeric" }).format(
      new Date(Number(y), Number(m) - 1, 1),
    );
  };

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

      <p className="text-xs leading-relaxed text-t-dim">
        المصروف ليس تكلفة بضاعة. الربح الإجمالي يطرح ثمن ما بعتَه، والصافي يطرح
        المصروف بعده — وخلطهما يُخفي أيّ الجانبين يأكل ربحك.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <select className={tField + " w-auto"} value={month} onChange={(e) => setMonth(e.target.value)}>
          <option value="">كل الشهور</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {monthLabel(m)}
            </option>
          ))}
        </select>
        <span className="flex-1" />
        <button
          onClick={() => setDraft({ category: "عام", spent_on: today(), amount: 0 })}
          className={tPrimary}
        >
          + مصروف
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Stat label="مصروف الفترة" value={money(total)} tone="var(--t-danger)" />
        <Stat label="عدد القيود" value={shown.length} />
      </div>

      {byCat.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {byCat.map(([cat, sum]) => (
            <span
              key={cat}
              className="flex items-baseline gap-2 rounded-xl border border-t-line bg-t-surface px-3 py-2 text-xs"
            >
              <span className="text-t-dim">{cat}</span>
              <span className="mark font-semibold">{money(sum)}</span>
            </span>
          ))}
        </div>
      )}

      {shown.length === 0 ? (
        <Empty title="لا مصروفات في هذه الفترة" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-t-line bg-t-surface shadow-t-sm">
          {shown.map((e, i) => (
            <button
              key={e.id}
              onClick={() => setDraft(e)}
              className={
                "flex w-full items-center gap-3 px-4 py-3 text-start hover:bg-t-raised " +
                (i > 0 ? "border-t border-t-line" : "")
              }
            >
              <span className="mark w-20 shrink-0 text-[10px] text-t-faint">
                {fmtDate(e.spent_on)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs">{e.note || e.category}</span>
                <span className="block text-[10px] text-t-faint">{e.category}</span>
              </span>
              <span className="mark shrink-0 text-sm font-semibold text-t-danger">
                {money(e.amount)}
              </span>
            </button>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(draft)}
        onClose={() => setDraft(null)}
        title={draft?.id ? "تعديل مصروف" : "مصروف جديد"}
        footer={
          <div className="flex gap-2">
            <button
              onClick={() =>
                void guard(async () => {
                  if (!draft?.amount) return;
                  await save("tij_expenses", {
                    ...(draft.id ? { id: draft.id } : {}),
                    category: draft.category ?? "عام",
                    amount: Number(draft.amount),
                    spent_on: draft.spent_on || today(),
                    note: draft.note ?? null,
                    attachment_url: draft.attachment_url ?? null,
                  });
                  setDraft(null);
                })
              }
              className={tPrimary + " flex-1"}
            >
              حفظ
            </button>
            {draft?.id && (
              <button
                onClick={() =>
                  void guard(async () => {
                    const id = draft.id;
                    if (!id) return;
                    await remove("tij_expenses", id);
                    setDraft(null);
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
        {draft && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-t-dim">المبلغ</span>
                <input
                  type="number"
                  className={tField + " mark"}
                  value={draft.amount ?? ""}
                  onChange={(e) => setDraft({ ...draft, amount: Number(e.target.value) || 0 })}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-t-dim">التاريخ</span>
                <input
                  type="date"
                  className={tField}
                  value={draft.spent_on ?? today()}
                  onChange={(e) => setDraft({ ...draft, spent_on: e.target.value })}
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              {EXPENSE_CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setDraft({ ...draft, category: c })}
                  className={tOption(draft.category === c) + " px-3 py-1.5 text-xs"}
                >
                  {c}
                </button>
              ))}
            </div>

            <input
              className={tField}
              value={draft.note ?? ""}
              onChange={(e) => setDraft({ ...draft, note: e.target.value || null })}
              placeholder="الوصف"
            />
          </>
        )}
      </Modal>
    </div>
  );
}
