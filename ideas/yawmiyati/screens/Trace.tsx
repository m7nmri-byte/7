"use client";

import { useMemo } from "react";
import type { Entry } from "../types";
import {
  MOODS,
  byDay,
  dateOf,
  dayOf,
  daysBetween,
  fmtDay,
  fmtMonth,
  heat,
  num,
  streaks,
  tagsOf,
  today,
  words,
  wordsOn,
} from "../format";
import { Card, Empty, Stat } from "../ui";

const HEAT = [
  "bg-y-raised",
  "bg-y-accent/15",
  "bg-y-accent/30",
  "bg-y-accent/50",
  "bg-y-accent/75",
];

export function Trace({ entries, onOpenDay }: { entries: Entry[]; onOpenDay: (iso: string) => void }) {
  const days = useMemo(() => byDay(entries), [entries]);

  const stats = useMemo(() => {
    const total = entries.reduce((s, e) => s + words(e.body), 0);
    const run = streaks(new Set(days.keys()));
    const first = entries.length
      ? entries.reduce((a, e) => (e.entry_date < a ? e.entry_date : a), entries[0].entry_date)
      : null;
    return {
      total,
      run,
      first,
      perEntry: entries.length ? Math.round(total / entries.length) : 0,
      perDay: run.total ? Math.round(total / run.total) : 0,
      since: first ? daysBetween(first, today()) + 1 : 0,
    };
  }, [entries, days]);

  /** سنةٌ كاملة بالأسابيع: الأقدم يمينًا كما يُقرأ العربيّ */
  const weeks = useMemo(() => {
    const end = dateOf(today());
    const start = new Date(end);
    start.setDate(end.getDate() - 363);
    start.setDate(start.getDate() - start.getDay());

    const out: { iso: string; w: number; future: boolean }[][] = [];
    const cur = new Date(start);
    while (cur <= end || cur.getDay() !== 0) {
      const col: { iso: string; w: number; future: boolean }[] = [];
      for (let i = 0; i < 7; i++) {
        const iso = dayOf(cur);
        col.push({ iso, w: wordsOn(days.get(iso)), future: cur > end });
        cur.setDate(cur.getDate() + 1);
      }
      out.push(col);
      if (out.length > 54) break;
    }
    return out;
  }, [days]);

  /** الكلمات في آخر اثني عشر شهرًا */
  const months = useMemo(() => {
    const now = dateOf(today());
    const out: { label: string; w: number; key: string }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 15);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      out.push({ key, label: fmtMonth(d.getFullYear(), d.getMonth()), w: 0 });
    }
    const index = new Map(out.map((m) => [m.key, m]));
    for (const e of entries) {
      const m = index.get(e.entry_date.slice(0, 7));
      if (m) m.w += words(e.body);
    }
    return out;
  }, [entries]);

  const maxMonth = Math.max(1, ...months.map((m) => m.w));

  /** متى تكتب؟ — ساعة الكتابة لا ساعة اليوم المنسوب إليه */
  const hours = useMemo(() => {
    const out = Array.from({ length: 24 }, () => 0);
    for (const e of entries) out[new Date(e.created_at).getHours()]++;
    return out;
  }, [entries]);

  const maxHour = Math.max(1, ...hours);
  const peak = hours.indexOf(maxHour);

  const moods = useMemo(() => {
    const out = MOODS.map((m) => ({ ...m, n: 0 }));
    for (const e of entries) {
      const hit = out.find((m) => m.v === e.mood);
      if (hit) hit.n++;
    }
    return out;
  }, [entries]);

  const moodTotal = moods.reduce((s, m) => s + m.n, 0);

  const tags = useMemo(() => {
    const count = new Map<string, number>();
    for (const e of entries) {
      for (const t of tagsOf(e.body)) count.set(t, (count.get(t) ?? 0) + 1);
    }
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  }, [entries]);

  if (entries.length === 0) {
    return <Empty title="لا أثر بعد" hint="اكتب بضعة أيام، ثم عُد لترى ما تركته خلفك" />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          label="سلسلة متّصلة"
          value={num(stats.run.current)}
          tone="var(--y-accent)"
          hint={`أطولها ${num(stats.run.longest)}`}
        />
        <Stat label="أيام فيها كتابة" value={num(stats.run.total)} hint={`من ${num(stats.since)} يومًا`} />
        <Stat label="كلمة" value={num(stats.total)} hint={`${num(stats.perDay)} في اليوم`} />
        <Stat label="كتابة" value={num(entries.length)} hint={`${num(stats.perEntry)} كلمة لكلٍّ`} />
      </div>

      {stats.first && (
        <p className="text-center text-[11px] text-y-faint">
          أوّل سطرٍ في الدفتر كُتب في <span className="mark">{fmtDay(stats.first)}</span>
        </p>
      )}

      {/* ===== سنةٌ في لمحة ===== */}
      <Card>
        <h3 className="mb-3 text-xs font-semibold text-y-dim">سنةٌ في لمحة</h3>
        <div className="overflow-x-auto pb-1">
          <div className="flex gap-[3px]">
            {weeks.map((col, i) => (
              <div key={i} className="flex flex-col gap-[3px]">
                {col.map((d) => (
                  <button
                    key={d.iso}
                    onClick={() => !d.future && onOpenDay(d.iso)}
                    disabled={d.future}
                    title={d.future ? "" : `${fmtDay(d.iso)} · ${num(d.w)} كلمة`}
                    className={
                      "size-[10px] rounded-[2px] transition-colors " +
                      (d.future ? "bg-transparent" : HEAT[heat(d.w)])
                    }
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-y-faint">
          <span>أقلّ</span>
          {HEAT.map((h) => (
            <span key={h} className={`size-[10px] rounded-[2px] ${h}`} />
          ))}
          <span>أكثر</span>
        </div>
      </Card>

      {/* ===== الكلمات بالشهور ===== */}
      <Card>
        <h3 className="mb-3 text-xs font-semibold text-y-dim">الكلمات في آخر اثني عشر شهرًا</h3>
        <div className="flex h-32 items-end gap-1.5">
          {months.map((m) => (
            <div key={m.key} className="flex min-w-0 flex-1 flex-col items-center gap-1">
              <div
                title={`${m.label} · ${num(m.w)} كلمة`}
                className="w-full rounded-t-sm bg-y-accent/60 transition-[height] duration-500"
                style={{ height: `${Math.max(2, (m.w / maxMonth) * 100)}%` }}
              />
              <span className="mark truncate text-[9px] text-y-faint">{m.key.slice(5)}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* ===== متى تكتب ===== */}
      <Card>
        <h3 className="mb-1 text-xs font-semibold text-y-dim">متى تكتب</h3>
        <p className="mb-3 text-[11px] text-y-faint">
          أكثر ما تكتب حول الساعة <span className="mark">{num(peak)}</span>
        </p>
        <div className="flex h-20 items-end gap-[2px]">
          {hours.map((n, h) => (
            <div
              key={h}
              title={`${num(h)}:00 · ${num(n)} كتابة`}
              className={
                "min-w-0 flex-1 rounded-t-sm transition-[height] duration-500 " +
                (h === peak ? "bg-y-accent" : "bg-y-accent/35")
              }
              style={{ height: `${Math.max(2, (n / maxHour) * 100)}%` }}
            />
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[9px] text-y-faint">
          <span className="mark">0</span>
          <span className="mark">6</span>
          <span className="mark">12</span>
          <span className="mark">18</span>
          <span className="mark">23</span>
        </div>
      </Card>

      {/* ===== المزاج ===== */}
      {moodTotal > 0 && (
        <Card>
          <h3 className="mb-3 text-xs font-semibold text-y-dim">المزاج حين كتبت</h3>
          <div className="flex h-2.5 overflow-hidden rounded-full">
            {moods.map(
              (m) =>
                m.n > 0 && (
                  <span
                    key={m.v}
                    title={`${m.label} · ${num(m.n)}`}
                    style={{ width: `${(m.n / moodTotal) * 100}%`, backgroundColor: m.tone }}
                  />
                ),
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
            {moods.map((m) => (
              <span key={m.v} className="flex items-baseline gap-1.5 text-[11px] text-y-dim">
                <span className="text-sm leading-none">{m.face}</span>
                {m.label}
                <span className="mark text-y-faint">{num(m.n)}</span>
              </span>
            ))}
          </div>
        </Card>
      )}

      {/* ===== الوسوم ===== */}
      {tags.length > 0 && (
        <Card>
          <h3 className="mb-3 text-xs font-semibold text-y-dim">ما يتكرّر</h3>
          <div className="flex flex-col gap-2">
            {tags.map(([t, n]) => (
              <div key={t} className="flex items-center gap-3">
                <span className="w-24 shrink-0 truncate text-xs text-y-dim">#{t}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-y-raised">
                  <span
                    className="block h-full rounded-full bg-y-accent/70"
                    style={{ width: `${(n / tags[0][1]) * 100}%` }}
                  />
                </span>
                <span className="mark w-6 shrink-0 text-end text-[11px] text-y-faint">{num(n)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
