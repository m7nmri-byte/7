"use client";

import { useMemo, useState } from "react";
import type { Income as Row, Source } from "../types";
import { remove } from "../db";
import { byMonth, sumIncome } from "../core";
import { fmtDate, fmtMonthKey, lastMonths, money, monthKey, num, today } from "../money";
import { Card, Empty, Stat, rField, rOption } from "../ui";

export function Income({
  income,
  sources,
  onChanged,
}: {
  income: Row[];
  sources: Source[];
  onChanged: () => void;
}) {
  const [pick, setPick] = useState<string>("all");
  const [q, setQ] = useState("");

  const nameOf = (id: string) => sources.find((s) => s.id === id)?.name ?? "مورد محذوف";

  const list = useMemo(() => {
    const needle = q.trim();
    const name = (id: string) => sources.find((s) => s.id === id)?.name ?? "";
    return income
      .filter((i) => (pick === "all" ? true : i.source_id === pick))
      .filter((i) => (needle ? `${name(i.source_id)} ${i.note ?? ""}`.includes(needle) : true))
      .sort((a, b) => b.earned_on.localeCompare(a.earned_on));
  }, [income, sources, pick, q]);

  const months = useMemo(() => byMonth(list), [list]);
  const span = lastMonths(12);
  const max = Math.max(1, ...span.map((k) => months.get(k) ?? 0));

  const now = monthKey(today());
  const prevDate = new Date();
  prevDate.setMonth(prevDate.getMonth() - 1);
  const prev = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;
  const year = today().slice(0, 4);

  const total = sumIncome(list);
  const thisYear = sumIncome(list.filter((i) => i.earned_on.startsWith(year)));

  /** التجميع بالشهور يحفظ شكل القراءة: شهرٌ ثم ما دخل فيه */
  const groups = useMemo(() => {
    const out: { key: string; rows: Row[]; sum: number }[] = [];
    for (const i of list) {
      const k = monthKey(i.earned_on);
      const last = out[out.length - 1];
      if (last && last.key === k) {
        last.rows.push(i);
        last.sum += Number(i.amount);
      } else {
        out.push({ key: k, rows: [i], sum: Number(i.amount) });
      }
    }
    return out;
  }, [list]);

  const drop = async (id: string) => {
    await remove("mor_income", id);
    onChanged();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="grid grid-cols-2 gap-3">
          <Stat label="هذا الشهر" value={money(months.get(now) ?? 0)} tone="var(--r-brand)" />
          <Stat label="الشهر الماضي" value={money(months.get(prev) ?? 0)} />
          <Stat label={`سنة ${year}`} value={money(thisYear)} />
          <Stat label="منذ البداية" value={money(total)} />
        </div>

        <Card>
          <h3 className="mb-3 text-xs font-semibold text-r-dim">آخر اثني عشر شهرًا</h3>
          <div className="flex h-32 items-end gap-1.5">
            {span.map((k) => {
              const v = months.get(k) ?? 0;
              return (
                <div key={k} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                  <div
                    title={`${fmtMonthKey(k)} · ${money(v)}`}
                    className={
                      "w-full rounded-t-sm transition-[height] duration-500 " +
                      (k === now ? "bg-r-brand" : "bg-r-brand/45")
                    }
                    style={{ height: `${Math.max(2, (v / max) * 100)}%` }}
                  />
                  <span className="mark truncate text-[9px] text-r-faint">{k.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث في الملاحظات"
          className={`${rField} max-w-56`}
        />
        <button onClick={() => setPick("all")} className={rOption(pick === "all")}>
          كل الموارد
        </button>
        {sources
          .filter((s) => income.some((i) => i.source_id === s.id))
          .map((s) => (
            <button key={s.id} onClick={() => setPick(s.id)} className={rOption(pick === s.id)}>
              {s.name}
            </button>
          ))}
      </div>

      {groups.length === 0 ? (
        <Empty
          title="لا دخل مسجّل"
          hint="سجّل الدخل من داخل كل مورد — فيُنسب لصاحبه ويُعرف أيّها يُثمر"
        />
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map((g) => (
            <section key={g.key} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between border-b border-r-line pb-1.5">
                <h3 className="mark text-xs font-semibold text-r-brand">{fmtMonthKey(g.key)}</h3>
                <span className="mark text-xs font-semibold">{money(g.sum)}</span>
              </div>

              <div className="flex flex-col divide-y divide-r-line">
                {g.rows.map((i) => (
                  <div key={i.id} className="flex items-center gap-3 py-2.5">
                    <span className="mark w-24 shrink-0 text-[11px] text-r-faint">
                      {fmtDate(i.earned_on)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium">
                        {nameOf(i.source_id)}
                      </span>
                      {i.note && (
                        <span className="block truncate text-[10px] text-r-faint">{i.note}</span>
                      )}
                    </span>
                    <span className="mark shrink-0 text-xs font-semibold">{money(i.amount)}</span>
                    <button
                      onClick={() => void drop(i.id)}
                      aria-label="احذف"
                      className="shrink-0 px-1 text-r-faint hover:text-r-danger"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ))}

          <p className="text-center text-[11px] text-r-faint">
            <span className="mark">{num(list.length)}</span> قيدًا
          </p>
        </div>
      )}
    </div>
  );
}
