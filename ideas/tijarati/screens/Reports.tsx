"use client";

import { useMemo, useState } from "react";
import type { Customer, Expense, Item, Payment, Sale, SaleLine, Settings } from "../types";
import { customerBalance, money, periodReport, qtyText, today } from "../money";
import { Empty, Stat } from "../ui";

type Range = "month" | "quarter" | "year" | "all";

const RANGES: [Range, string][] = [
  ["month", "هذا الشهر"],
  ["quarter", "٩٠ يومًا"],
  ["year", "سنة"],
  ["all", "الكل"],
];

/** بداية المدى — تُحسب من اليوم بلا تاريخٍ سحريّ */
function startOf(range: Range): string {
  if (range === "all") return "";
  const d = new Date();
  if (range === "month") d.setDate(1);
  if (range === "quarter") d.setDate(d.getDate() - 90);
  if (range === "year") d.setFullYear(d.getFullYear() - 1);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function Reports({
  sales,
  lines,
  expenses,
  items,
  customers,
  payments,
  settings,
}: {
  sales: Sale[];
  lines: SaleLine[];
  expenses: Expense[];
  items: Item[];
  customers: Customer[];
  payments: Payment[];
  settings: Settings | null;
}) {
  const [range, setRange] = useState<Range>("month");
  const from = useMemo(() => startOf(range), [range]);

  const inRange = useMemo(
    () => sales.filter((s) => !from || s.sold_on >= from),
    [sales, from],
  );
  const spent = useMemo(
    () => expenses.filter((e) => !from || e.spent_on >= from),
    [expenses, from],
  );

  const r = useMemo(() => periodReport(inRange, lines, spent), [inRange, lines, spent]);

  /** الأكثر بيعًا وربحًا — من البنود لا من الفواتير */
  const top = useMemo(() => {
    const ids = new Set(inRange.map((s) => s.id));
    const m = new Map<string, { qty: number; revenue: number; profit: number }>();
    for (const l of lines) {
      if (!ids.has(l.sale_id)) continue;
      const cur = m.get(l.item_id) ?? { qty: 0, revenue: 0, profit: 0 };
      cur.qty += Number(l.qty);
      cur.revenue += Number(l.qty) * Number(l.unit_price);
      cur.profit += Number(l.qty) * (Number(l.unit_price) - Number(l.unit_cost));
      m.set(l.item_id, cur);
    }
    return [...m.entries()]
      .map(([id, v]) => ({ id, name: items.find((i) => i.id === id)?.name ?? "صنف محذوف", ...v }))
      .sort((a, b) => b.profit - a.profit);
  }, [inRange, lines, items]);

  /** أعمار الديون: كم مضى على أقدم فاتورةٍ لم تُسدَّد */
  const aging = useMemo(() => {
    const now = Date.parse(today() + "T12:00:00");
    const rows = customers
      .map((c) => {
        const bal = customerBalance(c.id, sales, lines, payments);
        if (bal <= 0) return null;
        const open = sales
          .filter((s) => s.customer_id === c.id && Number(s.paid) < 1e9)
          .map((s) => s.sold_on)
          .sort();
        const oldest = open[0];
        const days = oldest
          ? Math.max(0, Math.round((now - Date.parse(oldest + "T12:00:00")) / 86400000))
          : 0;
        return { id: c.id, name: c.name, bal, days };
      })
      .filter((x): x is { id: string; name: string; bal: number; days: number } => x !== null);
    return rows.sort((a, b) => b.days - a.days);
  }, [customers, sales, lines, payments]);

  const monthly = useMemo(() => {
    const m = new Map<string, { sales: number; profit: number }>();
    const ids = new Map(inRange.map((s) => [s.id, s]));
    for (const l of lines) {
      const s = ids.get(l.sale_id);
      if (!s) continue;
      const key = s.sold_on.slice(0, 7);
      const cur = m.get(key) ?? { sales: 0, profit: 0 };
      cur.sales += Number(l.qty) * Number(l.unit_price);
      cur.profit += Number(l.qty) * (Number(l.unit_price) - Number(l.unit_cost));
      m.set(key, cur);
    }
    for (const s of inRange) {
      const cur = m.get(s.sold_on.slice(0, 7));
      if (cur) {
        cur.sales -= Number(s.discount);
        cur.profit -= Number(s.discount);
      }
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [inRange, lines]);

  const peak = Math.max(1, ...monthly.map(([, v]) => v.sales));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1 self-start rounded-xl bg-t-raised p-1">
        {RANGES.map(([k, label]) => (
          <button
            key={k}
            onClick={() => setRange(k)}
            className={
              "rounded-lg px-3 py-1.5 text-xs transition " +
              (range === k ? "bg-t-surface font-semibold shadow-t-sm" : "text-t-dim")
            }
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="المبيعات" value={money(r.sales)} tone="var(--t-brand)" hint={r.orders + " فاتورة"} />
        <Stat
          label="الربح الإجمالي"
          value={money(r.grossProfit)}
          tone={r.grossProfit >= 0 ? "var(--t-ok)" : "var(--t-danger)"}
          hint={r.margin !== null ? Math.round(r.margin) + "٪ من البيع" : undefined}
        />
        <Stat label="المصروفات" value={money(r.expenses)} tone="var(--t-danger)" />
        <Stat
          label="الصافي"
          value={money(r.net)}
          tone={r.net >= 0 ? "var(--t-ok)" : "var(--t-danger)"}
          hint="بعد المصروفات"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Stat label="تكلفة البضاعة المباعة" value={money(r.cost)} />
        <Stat label="متوسّط الفاتورة" value={money(r.average)} />
      </div>

      {monthly.length > 1 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-t-line bg-t-surface p-4 shadow-t-sm">
          <span className="text-xs text-t-dim">المبيعات والربح شهرًا بشهر</span>
          <div className="flex items-end gap-3 overflow-x-auto pb-1">
            {monthly.map(([key, v]) => (
              <div key={key} className="flex shrink-0 flex-col items-center gap-1.5">
                <div className="flex h-24 items-end gap-1">
                  <span
                    className="w-4 rounded-t bg-t-brand/70"
                    style={{ height: Math.max(2, (v.sales / peak) * 96) + "px" }}
                    title={"مبيعات " + money(v.sales)}
                  />
                  <span
                    className="w-4 rounded-t"
                    style={{
                      height: Math.max(2, (Math.abs(v.profit) / peak) * 96) + "px",
                      backgroundColor: v.profit >= 0 ? "var(--t-ok)" : "var(--t-danger)",
                    }}
                    title={"ربح " + money(v.profit)}
                  />
                </div>
                <span className="mark text-[10px] text-t-faint" dir="ltr">
                  {key}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold text-t-dim">الأكثر ربحًا</h2>
          {top.length === 0 ? (
            <Empty title="لا مبيعات في هذه الفترة" />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-t-line bg-t-surface shadow-t-sm">
              {top.slice(0, 10).map((x, i) => (
                <div
                  key={x.id}
                  className={
                    "flex items-center gap-3 px-4 py-2.5 text-xs " +
                    (i > 0 ? "border-t border-t-line/60" : "")
                  }
                >
                  <span className="mark w-5 shrink-0 text-center text-[10px] text-t-faint">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{x.name}</span>
                  <span className="mark shrink-0 text-[10px] text-t-faint">
                    {qtyText(x.qty)} وحدة
                  </span>
                  <span className="mark w-20 shrink-0 text-end text-t-dim">
                    {money(x.revenue)}
                  </span>
                  <span
                    className="mark w-20 shrink-0 text-end font-semibold"
                    style={{ color: x.profit >= 0 ? "var(--t-ok)" : "var(--t-danger)" }}
                  >
                    {money(x.profit)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold text-t-dim">الديون وأعمارها</h2>
          {aging.length === 0 ? (
            <Empty title="لا ديون" hint="كل ما بعتَه بالآجل مسدَّد" />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-t-line bg-t-surface shadow-t-sm">
              {aging.map((x, i) => (
                <div
                  key={x.id}
                  className={
                    "flex items-center gap-3 px-4 py-2.5 text-xs " +
                    (i > 0 ? "border-t border-t-line/60" : "")
                  }
                >
                  <span className="min-w-0 flex-1 truncate">{x.name}</span>
                  <span
                    className="mark shrink-0 text-[10px]"
                    style={{
                      color:
                        x.days > 90
                          ? "var(--t-danger)"
                          : x.days > 30
                            ? "var(--t-warn)"
                            : "var(--t-faint)",
                    }}
                  >
                    منذ {x.days} يومًا
                  </span>
                  <span className="mark w-24 shrink-0 text-end font-semibold text-t-warn">
                    {money(x.bal)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {settings && Number(settings.tax_percent) > 0 && (
        <p className="text-[11px] text-t-faint">
          الأسعار شاملة لض.ق.م {settings.tax_percent}٪، والأرقام أعلاه بالإجمالي الشامل.
        </p>
      )}
    </div>
  );
}
