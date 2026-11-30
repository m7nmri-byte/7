"use client";

import { useMemo, useState } from "react";
import type { Entry } from "../types";
import {
  MOODS,
  WEEKDAYS,
  byDay,
  dateOf,
  excerpt,
  fmtDay,
  fmtMonth,
  fmtTime,
  fmtWeekday,
  heat,
  monthGrid,
  num,
  today,
  words,
  wordsOn,
} from "../format";
import { Empty, yGhost, yQuiet } from "../ui";

/** شدّة الخانة: من لا شيء إلى يومٍ طويل — ضوءٌ يزداد لا ألوانٌ تتبدّل */
const HEAT = [
  "bg-transparent",
  "bg-y-accent/12",
  "bg-y-accent/25",
  "bg-y-accent/45",
  "bg-y-accent/70",
];

type View = { src: string | null; year: number; month: number; picked: string };

export function Calendar({
  entries,
  focus,
  onOpen,
}: {
  entries: Entry[];
  /** يومٌ يُطلب إظهاره من شاشةٍ أخرى — تنتقل إليه الشبكة ويُختار */
  focus: string | null;
  onOpen: (e: Entry) => void;
}) {
  /**
   * موضع التقويم: محسوبٌ من الطلب الوارد، ومُعدَّلٌ بما يفعله القارئ.
   *
   * ولم يُجعل تأثيرًا يزامن الحالة مع الخاصّية، لأنّ ذلك تصييرٌ
   * ثانٍ بعد كل ورود. بل: الأصل من focus، وما عدّله القارئ يبقى
   * ما دام الطلب هو هو، ويسقط حين يرد طلبٌ جديد.
   */
  const base = useMemo<View>(() => {
    const iso = focus ?? today();
    const d = dateOf(iso);
    return { src: focus, year: d.getFullYear(), month: d.getMonth(), picked: iso };
  }, [focus]);

  const [edited, setEdited] = useState<View | null>(null);
  const view = edited && edited.src === base.src ? edited : base;

  const days = useMemo(() => byDay(entries), [entries]);
  const grid = useMemo(() => monthGrid(view.year, view.month), [view.year, view.month]);

  const step = (n: number) => {
    const d = new Date(view.year, view.month + n, 15);
    setEdited({ ...view, year: d.getFullYear(), month: d.getMonth() });
  };

  const pick = (iso: string) => setEdited({ ...view, picked: iso });

  const goToday = () => {
    const iso = today();
    const d = dateOf(iso);
    setEdited({ src: base.src, year: d.getFullYear(), month: d.getMonth(), picked: iso });
  };

  /** حصاد الشهر — من أيام الشهر وحدها لا من حشو الشبكة */
  const summary = useMemo(() => {
    const inMonth = grid.filter((g) => g.inMonth);
    let written = 0;
    let total = 0;
    let best: { iso: string; w: number } | null = null;
    for (const g of inMonth) {
      const w = wordsOn(days.get(g.iso));
      if (w > 0) written++;
      total += w;
      if (!best || w > best.w) best = { iso: g.iso, w };
    }
    return { written, total, days: inMonth.length, best: best && best.w > 0 ? best : null };
  }, [grid, days]);

  const list = days.get(view.picked) ?? [];
  const iso = today();

  return (
    <div className="flex flex-col gap-5">
      {/* ===== التنقّل بين الشهور ===== */}
      <div className="flex items-center justify-between gap-2">
        <button onClick={() => step(-1)} aria-label="الشهر السابق" className={yQuiet}>
          ›
        </button>

        <div className="flex flex-col items-center gap-0.5">
          <h2 className="mark text-base font-bold">{fmtMonth(view.year, view.month)}</h2>
          <span className="text-[11px] text-y-faint">
            كُتب في <span className="mark">{num(summary.written)}</span> من{" "}
            <span className="mark">{num(summary.days)}</span> يومًا ·{" "}
            <span className="mark">{num(summary.total)}</span> كلمة
          </span>
        </div>

        <button onClick={() => step(1)} aria-label="الشهر التالي" className={yQuiet}>
          ‹
        </button>
      </div>

      {/* ===== الشبكة ===== */}
      <div className="rounded-2xl border border-y-line bg-y-surface p-3">
        <div className="mb-1 grid grid-cols-7 gap-1">
          {WEEKDAYS.map((w) => (
            <span key={w} className="truncate text-center text-[10px] text-y-faint">
              {w}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {grid.map((g) => {
            const dayList = days.get(g.iso);
            const w = wordsOn(dayList);
            const mood = dayList?.find((e) => e.mood !== null)?.mood ?? null;
            const isToday = g.iso === iso;
            const on = view.picked === g.iso;
            return (
              <button
                key={g.iso}
                onClick={() => pick(g.iso)}
                className={
                  "relative flex aspect-square flex-col items-center justify-center gap-0.5 rounded-lg text-xs transition-colors " +
                  HEAT[heat(w)] +
                  (g.inMonth ? " text-y-text" : " text-y-faint/40") +
                  (on ? " ring-2 ring-y-accent" : isToday ? " ring-1 ring-y-dim/50" : "") +
                  (w === 0 ? " hover:bg-y-raised" : "")
                }
              >
                <span className={"mark " + (w > 2 ? "font-semibold" : "")}>
                  {dateOf(g.iso).getDate()}
                </span>
                {mood !== null && (
                  <span className="text-[9px] leading-none">
                    {MOODS.find((m) => m.v === mood)?.face}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {summary.best && (
        <p className="text-center text-[11px] text-y-faint">
          أطول يوم في الشهر: <span className="mark">{fmtDay(summary.best.iso)}</span> بـ
          <span className="mark"> {num(summary.best.w)} </span>كلمة
        </p>
      )}

      {/* ===== يوم مختار ===== */}
      <section className="flex flex-col gap-2 border-t border-y-line pt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold">
            {fmtWeekday(view.picked)} ·{" "}
            <span className="mark text-y-dim">{fmtDay(view.picked)}</span>
          </h3>
          {list.length > 0 && (
            <span className="text-[11px] text-y-faint">
              <span className="mark">{num(list.length)}</span> كتابة ·{" "}
              <span className="mark">{num(wordsOn(list))}</span> كلمة
            </span>
          )}
        </div>

        {list.length === 0 ? (
          <Empty title="لا شيء في هذا اليوم" hint="يومٌ مرّ بلا سطر — وهذا يحدث" />
        ) : (
          <div className="flex flex-col gap-1.5">
            {list.map((e) => (
              <button
                key={e.id}
                onClick={() => onOpen(e)}
                className="flex flex-col gap-1 rounded-xl border border-y-line bg-y-surface p-3 text-start transition-colors hover:bg-y-raised"
              >
                <span className="flex items-baseline gap-2">
                  <span className="mark shrink-0 text-[10px] text-y-faint">
                    {fmtTime(e.created_at)}
                  </span>
                  {e.title && <span className="truncate text-xs font-semibold">{e.title}</span>}
                  {e.mood !== null && (
                    <span className="shrink-0 text-xs">
                      {MOODS.find((m) => m.v === e.mood)?.face}
                    </span>
                  )}
                  <span className="mark ms-auto shrink-0 text-[10px] text-y-faint">
                    {num(words(e.body))}
                  </span>
                </span>
                <span className="y-write line-clamp-2 text-xs leading-relaxed text-y-dim">
                  {excerpt(e.body, 160)}
                </span>
              </button>
            ))}
          </div>
        )}

        {view.picked !== iso && (
          <button onClick={goToday} className={`${yGhost} self-start`}>
            عُد إلى اليوم
          </button>
        )}
      </section>
    </div>
  );
}
