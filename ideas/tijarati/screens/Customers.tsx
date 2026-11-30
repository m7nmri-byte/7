"use client";

import { useMemo, useState } from "react";
import type { Customer, Payment, Sale, SaleLine } from "../types";
import { remove, save } from "../db";
import { customerBalance, fmtDate, money, today } from "../money";
import { Empty, Stat, Tag, tField, tGhost, tOption, tPrimary } from "../ui";
import { Modal } from "../Modal";

export function Customers({
  customers,
  sales,
  lines,
  payments,
  onChanged,
}: {
  customers: Customer[];
  sales: Sale[];
  lines: SaleLine[];
  payments: Payment[];
  onChanged: () => void;
}) {
  const [q, setQ] = useState("");
  const [draft, setDraft] = useState<Partial<Customer> | null>(null);
  const [open, setOpen] = useState<Customer | null>(null);
  const [payDraft, setPayDraft] = useState<Partial<Payment> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const balances = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of customers) m.set(c.id, customerBalance(c.id, sales, lines, payments));
    return m;
  }, [customers, sales, lines, payments]);

  const shown = useMemo(() => {
    const t = q.trim();
    return customers.filter(
      (c) => !t || c.name.includes(t) || (c.phone ?? "").includes(t),
    );
  }, [customers, q]);

  const owed = useMemo(
    () => [...balances.values()].reduce((s, v) => s + Math.max(0, v), 0),
    [balances],
  );

  const guard = async (fn: () => Promise<void>) => {
    setError(null);
    try {
      await fn();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر الحفظ");
    }
  };

  const history = (id: string) =>
    [
      ...sales
        .filter((s) => s.customer_id === id)
        .map((s) => {
          const total =
            lines
              .filter((l) => l.sale_id === s.id)
              .reduce((x, l) => x + l.qty * l.unit_price, 0) - Number(s.discount);
          return {
            key: "s" + s.id,
            on: s.sold_on,
            label: "فاتورة " + s.number,
            up: total - Number(s.paid),
          };
        })
        .filter((x) => x.up !== 0),
      ...payments
        .filter((p) => p.customer_id === id)
        .map((p) => ({
          key: "p" + p.id,
          on: p.paid_on,
          label: "دفعة" + (p.note ? " — " + p.note : ""),
          up: -Number(p.amount),
        })),
    ].sort((a, b) => b.on.localeCompare(a.on));

  return (
    <div className="flex flex-col gap-4">
      {error && <p className="rounded-lg bg-t-danger/10 px-3 py-2 text-xs text-t-danger">{error}</p>}

      <div className="grid grid-cols-3 gap-3">
        <Stat label="العملاء" value={customers.filter((c) => c.is_active).length} />
        <Stat
          label="مأذونون بالآجل"
          value={customers.filter((c) => c.credit_allowed).length}
        />
        <Stat
          label="مجموع الديون"
          value={money(owed)}
          tone={owed > 0 ? "var(--t-warn)" : undefined}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          className={tField + " min-w-44 flex-1"}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="بحث بالاسم أو الجوال"
        />
        <button
          onClick={() => setDraft({ credit_allowed: false, credit_limit: 0, is_active: true })}
          className={tPrimary}
        >
          + عميل
        </button>
      </div>

      {shown.length === 0 ? (
        <Empty title="لا عملاء" hint="سجّل من تبيع له بالآجل، ومن تريد تتبّع تاريخه" />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((c) => {
            const bal = balances.get(c.id) ?? 0;
            const over = c.credit_limit > 0 && bal > c.credit_limit;
            return (
              <button
                key={c.id}
                onClick={() => setOpen(c)}
                className="flex flex-col gap-2 rounded-2xl border border-t-line bg-t-surface p-4 text-start shadow-t-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{c.name}</span>
                    <span className="mark block text-[11px] text-t-faint" dir="ltr">
                      {c.phone ?? "—"}
                    </span>
                  </span>
                  {c.credit_allowed && <Tag tone="var(--t-info)">آجل</Tag>}
                </div>

                <div className="flex items-baseline justify-between border-t border-t-line pt-2">
                  <span className="text-[11px] text-t-dim">
                    {bal > 0 ? "عليه" : bal < 0 ? "له" : "مسدَّد"}
                  </span>
                  <span
                    className="mark text-sm font-bold"
                    style={{
                      color:
                        bal > 0
                          ? over
                            ? "var(--t-danger)"
                            : "var(--t-warn)"
                          : "var(--t-ok)",
                    }}
                  >
                    {money(Math.abs(bal))}
                  </span>
                </div>

                {over && (
                  <span className="text-[10px] text-t-danger">
                    تجاوز حدّه ({money(c.credit_limit)})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(open)}
        wide
        onClose={() => setOpen(null)}
        title={open?.name ?? ""}
        footer={
          open && (
            <div className="flex gap-2">
              <button
                onClick={() =>
                  setPayDraft({ customer_id: open.id, paid_on: today(), method: "cash" })
                }
                className={tPrimary + " flex-1"}
              >
                سجّل دفعة
              </button>
              <button onClick={() => setDraft(open)} className={tGhost}>
                تعديل
              </button>
            </div>
          )
        }
      >
        {open && (
          <>
            <div className="flex items-baseline justify-between rounded-xl bg-t-raised px-4 py-3">
              <span className="text-xs text-t-dim">الرصيد</span>
              <span
                className="mark text-lg font-bold"
                style={{
                  color:
                    (balances.get(open.id) ?? 0) > 0 ? "var(--t-warn)" : "var(--t-ok)",
                }}
              >
                {money(Math.abs(balances.get(open.id) ?? 0))}
              </span>
            </div>

            {history(open.id).length === 0 ? (
              <Empty title="لا حركة" />
            ) : (
              <div className="overflow-hidden rounded-xl border border-t-line">
                {history(open.id).map((h, i) => (
                  <div
                    key={h.key}
                    className={
                      "flex items-center gap-3 px-3 py-2.5 text-xs " +
                      (i > 0 ? "border-t border-t-line/60" : "")
                    }
                  >
                    <span className="mark w-20 shrink-0 text-[10px] text-t-faint">
                      {fmtDate(h.on)}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{h.label}</span>
                    <span
                      className="mark shrink-0 font-semibold"
                      style={{ color: h.up > 0 ? "var(--t-warn)" : "var(--t-ok)" }}
                    >
                      {h.up > 0 ? "+" : "−"}
                      {money(Math.abs(h.up))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Modal>

      <Modal
        open={Boolean(draft)}
        onClose={() => setDraft(null)}
        title={draft?.id ? "تعديل عميل" : "عميل جديد"}
        footer={
          <div className="flex gap-2">
            <button
              onClick={() =>
                void guard(async () => {
                  if (!draft?.name?.trim()) return;
                  await save("tij_customers", {
                    ...(draft.id ? { id: draft.id } : {}),
                    name: draft.name.trim(),
                    phone: draft.phone?.trim() || null,
                    notes: draft.notes ?? null,
                    credit_allowed: Boolean(draft.credit_allowed),
                    credit_limit: Number(draft.credit_limit ?? 0),
                    is_active: draft.is_active ?? true,
                  });
                  setDraft(null);
                  setOpen(null);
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
                    await remove("tij_customers", id);
                    setDraft(null);
                    setOpen(null);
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
            <input
              className={tField}
              value={draft.name ?? ""}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="الاسم"
            />
            <input
              className={tField + " mark"}
              dir="ltr"
              value={draft.phone ?? ""}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value || null })}
              placeholder="الجوال"
            />

            {/* الآجل إذنٌ لأفراد، فالافتراضي منعُه */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setDraft({ ...draft, credit_allowed: false })}
                className={tOption(!draft.credit_allowed) + " py-2 text-xs"}
              >
                نقدًا فقط
              </button>
              <button
                onClick={() => setDraft({ ...draft, credit_allowed: true })}
                className={tOption(Boolean(draft.credit_allowed)) + " py-2 text-xs"}
              >
                يُسمح له بالآجل
              </button>
            </div>

            {draft.credit_allowed && (
              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-t-dim">حدّ الآجل — صفرٌ يعني بلا حدّ</span>
                <input
                  type="number"
                  className={tField + " mark"}
                  value={draft.credit_limit ?? 0}
                  onChange={(e) =>
                    setDraft({ ...draft, credit_limit: Number(e.target.value) || 0 })
                  }
                />
              </label>
            )}

            <textarea
              className={tField + " min-h-20 resize-none"}
              value={draft.notes ?? ""}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value || null })}
              placeholder="ملاحظات"
            />
          </>
        )}
      </Modal>

      <Modal
        open={Boolean(payDraft)}
        onClose={() => setPayDraft(null)}
        title="دفعة من عميل"
        footer={
          <button
            onClick={() =>
              void guard(async () => {
                if (!payDraft?.customer_id || !payDraft.amount) return;
                await save("tij_payments", {
                  customer_id: payDraft.customer_id,
                  amount: Number(payDraft.amount),
                  paid_on: payDraft.paid_on || today(),
                  method: payDraft.method ?? "cash",
                  note: payDraft.note ?? null,
                });
                setPayDraft(null);
              })
            }
            className={tPrimary + " w-full"}
          >
            سجّل الدفعة
          </button>
        }
      >
        {payDraft && (
          <>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-t-dim">المبلغ</span>
              <input
                type="number"
                className={tField + " mark"}
                value={payDraft.amount ?? ""}
                onChange={(e) => setPayDraft({ ...payDraft, amount: Number(e.target.value) || 0 })}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-t-dim">التاريخ</span>
              <input
                type="date"
                className={tField}
                value={payDraft.paid_on ?? today()}
                onChange={(e) => setPayDraft({ ...payDraft, paid_on: e.target.value })}
              />
            </label>
            <input
              className={tField}
              value={payDraft.note ?? ""}
              onChange={(e) => setPayDraft({ ...payDraft, note: e.target.value || null })}
              placeholder="ملاحظة"
            />
          </>
        )}
      </Modal>
    </div>
  );
}
