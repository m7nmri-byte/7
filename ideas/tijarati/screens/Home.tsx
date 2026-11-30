"use client";

import { useMemo } from "react";
import type {
  Customer,
  Expense,
  Item,
  Payment,
  Sale,
  SaleLine,
  Settings,
  Stock,
} from "../types";
import { byItem, customerBalance, isLow, money, periodReport, qtyText, stockValue, today } from "../money";
import { Empty, Stat } from "../ui";

export function Home({
  settings,
  items,
  stock,
  sales,
  lines,
  expenses,
  customers,
  payments,
  go,
}: {
  settings: Settings | null;
  items: Item[];
  stock: Stock[];
  sales: Sale[];
  lines: SaleLine[];
  expenses: Expense[];
  customers: Customer[];
  payments: Payment[];
  go: (section: string) => void;
}) {
  const day = today();
  const month = day.slice(0, 7);

  const todayReport = useMemo(
    () =>
      periodReport(
        sales.filter((s) => s.sold_on === day),
        lines,
        expenses.filter((e) => e.spent_on === day),
      ),
    [sales, lines, expenses, day],
  );

  const monthReport = useMemo(
    () =>
      periodReport(
        sales.filter((s) => s.sold_on.startsWith(month)),
        lines,
        expenses.filter((e) => e.spent_on.startsWith(month)),
      ),
    [sales, lines, expenses, month],
  );

  const levels = useMemo(() => byItem(stock), [stock]);

  const lowItems = useMemo(
    () =>
      items
        .filter((i) => i.is_active)
        .map((i) => ({ item: i, qty: Number(levels.get(i.id)?.qty ?? 0) }))
        .filter((x) => isLow(x.item, x.qty, settings))
        .sort((a, b) => a.qty - b.qty)
        .slice(0, 8),
    [items, levels, settings],
  );

  const debts = useMemo(
    () =>
      customers
        .map((c) => ({ c, bal: customerBalance(c.id, sales, lines, payments) }))
        .filter((x) => x.bal > 0)
        .sort((a, b) => b.bal - a.bal)
        .slice(0, 6),
    [customers, sales, lines, payments],
  );

  const owed = debts.reduce((s, x) => s + x.bal, 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold">{settings?.business_name || "تجارتي"}</h2>
        <p className="text-xs text-t-dim">ما جرى اليوم، وما يحتاج انتباهك</p>
      </div>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold text-t-dim">اليوم</h3>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="المبيعات" value={money(todayReport.sales)} tone="var(--t-brand)" />
          <Stat
            label="الربح"
            value={money(todayReport.grossProfit)}
            tone={todayReport.grossProfit >= 0 ? "var(--t-ok)" : "var(--t-danger)"}
          />
          <Stat label="الفواتير" value={todayReport.orders} />
          <Stat label="المصروف" value={money(todayReport.expenses)} tone="var(--t-danger)" />
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold text-t-dim">هذا الشهر</h3>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="المبيعات" value={money(monthReport.sales)} tone="var(--t-brand)" />
          <Stat
            label="الربح الإجمالي"
            value={money(monthReport.grossProfit)}
            tone={monthReport.grossProfit >= 0 ? "var(--t-ok)" : "var(--t-danger)"}
          />
          <Stat label="المصروفات" value={money(monthReport.expenses)} tone="var(--t-danger)" />
          <Stat
            label="الصافي"
            value={money(monthReport.net)}
            tone={monthReport.net >= 0 ? "var(--t-ok)" : "var(--t-danger)"}
          />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Stat label="قيمة المخزون بالتكلفة" value={money(stockValue(stock))} />
        <Stat
          label="ديون على العملاء"
          value={money(owed)}
          tone={owed > 0 ? "var(--t-warn)" : undefined}
        />
        <Stat label="أصناف فعّالة" value={items.filter((i) => i.is_active).length} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xs font-semibold text-t-dim">يحتاج تعبئة</h3>
            <button onClick={() => go("inventory")} className="text-[11px] text-t-brand">
              المخزون
            </button>
          </div>
          {lowItems.length === 0 ? (
            <Empty title="لا شيء تحت الحدّ" />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-t-line bg-t-surface shadow-t-sm">
              {lowItems.map((x, i) => (
                <div
                  key={x.item.id}
                  className={
                    "flex items-center gap-3 px-4 py-2.5 text-xs " +
                    (i > 0 ? "border-t border-t-line/60" : "")
                  }
                >
                  <span className="min-w-0 flex-1 truncate">{x.item.name}</span>
                  <span
                    className="mark shrink-0 font-semibold"
                    style={{ color: x.qty <= 0 ? "var(--t-danger)" : "var(--t-warn)" }}
                  >
                    {qtyText(x.qty)} {x.item.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xs font-semibold text-t-dim">ديون مستحقّة</h3>
            <button onClick={() => go("customers")} className="text-[11px] text-t-brand">
              العملاء
            </button>
          </div>
          {debts.length === 0 ? (
            <Empty title="لا ديون" />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-t-line bg-t-surface shadow-t-sm">
              {debts.map((x, i) => (
                <div
                  key={x.c.id}
                  className={
                    "flex items-center gap-3 px-4 py-2.5 text-xs " +
                    (i > 0 ? "border-t border-t-line/60" : "")
                  }
                >
                  <span className="min-w-0 flex-1 truncate">{x.c.name}</span>
                  <span className="mark shrink-0 font-semibold text-t-warn">{money(x.bal)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
