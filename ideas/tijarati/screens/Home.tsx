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
import {
  byItem,
  customerBalance,
  isLow,
  money,
  periodReport,
  qtyText,
  stockValue,
  today,
} from "../money";

/**
 * رقمٌ مساند: صغير، وبلا لونٍ إلّا أن يقول شيئًا.
 *
 * اللون معلومة لا زينة. والصفر ليس ربحًا ولا خسارة، فيبقى محايدًا —
 * وتلوينُ كل رقمٍ يجعل اللون بلا دلالة ويُشتّت العين عمّا يهمّ.
 */
function Figure({
  label,
  value,
  alert,
  divider,
}: {
  label: string;
  value: string;
  alert?: boolean;
  /** خطٌّ يفصله عمّا قبله، فتُقرأ الأربعة مجموعةً واحدة */
  divider?: boolean;
}) {
  return (
    <div
      className={
        "flex min-w-0 flex-col gap-0.5 px-4 first:ps-0 " +
        (divider ? "border-s border-t-line" : "")
      }
    >
      <span
        className="mark truncate text-base font-bold tabular-nums"
        style={{ color: alert ? "var(--t-danger)" : "var(--t-text)" }}
      >
        {value}
      </span>
      <span className="truncate text-[11px] text-t-dim">{label}</span>
    </div>
  );
}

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

  const t = useMemo(
    () =>
      periodReport(
        sales.filter((s) => s.sold_on === day),
        lines,
        expenses.filter((e) => e.spent_on === day),
      ),
    [sales, lines, expenses, day],
  );

  const m = useMemo(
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
        .sort((a, b) => a.qty - b.qty),
    [items, levels, settings],
  );

  const debts = useMemo(
    () =>
      customers
        .map((c) => ({ c, bal: customerBalance(c.id, sales, lines, payments) }))
        .filter((x) => x.bal > 0)
        .sort((a, b) => b.bal - a.bal),
    [customers, sales, lines, payments],
  );

  const owed = debts.reduce((s, x) => s + x.bal, 0);
  const monthName = new Intl.DateTimeFormat("ar-SA-u-nu-latn", { month: "long" }).format(
    new Date(),
  );

  return (
    <div className="flex max-w-5xl flex-col gap-4">
      {/*
       * رقمٌ واحد يتصدّر: صافي الشهر.
       * إحدى عشرة بطاقةً متساوية الصوت لا تقول أيُّها يهمّ، فتُقرأ
       * كلّها أو لا يُقرأ منها شيء.
       */}
      <section className="rounded-2xl border border-t-line bg-t-surface p-5 shadow-t-sm">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-t-dim">صافي {monthName}</span>
          <span
            className="mark text-3xl font-bold tabular-nums"
            style={{
              color:
                m.net === 0 ? "var(--t-text)" : m.net > 0 ? "var(--t-ok)" : "var(--t-danger)",
            }}
          >
            {money(m.net)}
          </span>
          {/* التلميح تحت الرقم لا في الطرف المقابل، فيُقرآن معًا */}
          <span className="text-[11px] text-t-faint">بعد ثمن البضاعة والمصروفات</span>
        </div>

        {/*
         * الأربعة مجموعةٌ واحدة يفصلها خطّ، لا أربعةٌ ممدودة على عرض
         * البطاقة — فالتباعد يجعل العين تسافر بين ما يُقرأ معًا.
         */}
        <div className="mt-4 grid max-w-xl grid-cols-2 border-t border-t-line pt-4 sm:grid-cols-4">
          <Figure label="المبيعات" value={money(m.sales)} />
          <Figure label="الربح الإجمالي" value={money(m.grossProfit)} alert={m.grossProfit < 0} divider />
          <Figure label="المصروفات" value={money(m.expenses)} divider />
          <Figure label="الفواتير" value={String(m.orders)} divider />
        </div>
      </section>

      {/* اليوم سطرٌ واحد: مقارنةٌ سريعة بالشهر، لا أربع بطاقات أخرى */}
      <section className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-t-line bg-t-surface px-5 py-3.5 text-xs shadow-t-sm">
        <span className="font-semibold text-t-dim">اليوم</span>
        <span className="flex items-baseline gap-1.5">
          <span className="text-t-faint">مبيعات</span>
          <span className="mark font-semibold">{money(t.sales)}</span>
        </span>
        <span className="flex items-baseline gap-1.5">
          <span className="text-t-faint">ربح</span>
          <span
            className="mark font-semibold"
            style={{ color: t.grossProfit < 0 ? "var(--t-danger)" : "var(--t-text)" }}
          >
            {money(t.grossProfit)}
          </span>
        </span>
        {t.expenses > 0 && (
          <span className="flex items-baseline gap-1.5">
            <span className="text-t-faint">مصروف</span>
            <span className="mark font-semibold">{money(t.expenses)}</span>
          </span>
        )}
        <span className="flex items-baseline gap-1.5">
          <span className="text-t-faint">فواتير</span>
          <span className="mark font-semibold">{t.orders}</span>
        </span>

        <span className="flex-1" />
        <button onClick={() => go("sell")} className="text-[11px] font-semibold text-t-brand">
          بيعة جديدة ←
        </button>
      </section>

      {/**
       * ما يحتاج تصرّفًا — ولا يظهر إلّا حين يوجد.
       *
       * كانت لوحتا إنذارٍ ثابتتين: تبقيان بحدودهما وترويستهما
       * وفواصلهما ولو لم يكن ثَمّ ما يُنذَر منه، فتقولان «لا شيء»
       * في مساحةٍ تكفي لعشرة أسطر. والإنذار الذي لا ينطفئ لا
       * يُلتفت إليه حين ينطق. فإذا سكن الحال فسطرٌ واحد هادئ،
       * وإذا نطق فلوحةٌ لمن نطق وحده.
       */}
      {lowItems.length === 0 && debts.length === 0 ? (
        <section className="flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-2xl border border-t-line bg-t-surface px-4 py-3 text-xs shadow-t-sm">
          <span className="font-semibold text-t-ok">لا شيء يحتاج تصرّفًا</span>
          <span className="text-t-faint">لا صنف تحت الحدّ، ولا دَين على عميل</span>
          <span className="flex-1" />
          <span className="flex items-baseline gap-1.5">
            <span className="text-t-faint">المخزون بالتكلفة</span>
            <span className="mark font-semibold">{money(stockValue(stock))}</span>
          </span>
        </section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {lowItems.length > 0 && (
            <section className="flex flex-col overflow-hidden rounded-2xl border border-t-line bg-t-surface shadow-t-sm">
              <header className="flex items-center gap-2.5 border-b border-t-line px-4 py-3">
                <span className="mark shrink-0 rounded-full bg-t-warn/15 px-2 py-0.5 text-[11px] font-bold text-t-warn">
                  {lowItems.length}
                </span>
                <span className="min-w-0 flex-1 truncate text-xs font-semibold">يحتاج تعبئة</span>
                <button
                  onClick={() => go("inventory")}
                  className="shrink-0 text-[11px] font-semibold text-t-brand"
                >
                  المخزون ←
                </button>
              </header>

              {lowItems.slice(0, 6).map((x, i) => (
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

              {lowItems.length > 6 && (
                <p className="border-t border-t-line/60 px-4 py-2 text-[11px] text-t-faint">
                  وغيرها {qtyText(lowItems.length - 6)}
                </p>
              )}
            </section>
          )}

          {debts.length > 0 && (
            <section className="flex flex-col overflow-hidden rounded-2xl border border-t-line bg-t-surface shadow-t-sm">
              <header className="flex items-center gap-2.5 border-b border-t-line px-4 py-3">
                <span className="mark shrink-0 rounded-full bg-t-warn/15 px-2 py-0.5 text-[11px] font-bold text-t-warn">
                  {debts.length}
                </span>
                <span className="min-w-0 flex-1 truncate text-xs font-semibold">ديون على العملاء</span>
                <span className="mark shrink-0 text-[11px] font-semibold text-t-warn">{money(owed)}</span>
                <button
                  onClick={() => go("customers")}
                  className="shrink-0 text-[11px] font-semibold text-t-brand"
                >
                  العملاء ←
                </button>
              </header>

              {debts.slice(0, 6).map((x, i) => (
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

              {debts.length > 6 && (
                <p className="border-t border-t-line/60 px-4 py-2 text-[11px] text-t-faint">
                  وغيرهم {qtyText(debts.length - 6)}
                </p>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
