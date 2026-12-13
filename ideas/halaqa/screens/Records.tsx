"use client";

import { useMemo, useState } from "react";
import type { Circle, Day, Student } from "../types";
import { ATTENDANCE, ATTENDANCE_ORDER, ATTENDANCE_TONE } from "../types";
import { addDays, attendanceRate, fmtShort, num, pct, today } from "../format";
import { countAyahs, fmtRange, valid } from "../quran";
import { readRange } from "../range";
import { Card, Empty, qOption } from "../ui";

const SPANS = [
  { v: 7, label: "أسبوع" },
  { v: 30, label: "شهر" },
  { v: 90, label: "ثلاثة أشهر" },
];

/**
 * السجلّ: شبكةُ الحضور ومن يحتاج التفاتًا.
 *
 * والشبكة أصدق من رقمٍ واحد: نسبةُ الحضور تخفي أين وقع الغياب،
 * والعينُ تلتقط من الصفّ ما لا يلتقطه من النسبة.
 */
export function Records({
  circle,
  students,
  days,
  onOpenStudent,
}: {
  circle: Circle | null;
  students: Student[];
  days: Day[];
  onOpenStudent: (s: Student) => void;
}) {
  const [span, setSpan] = useState(7);
  const iso = today();

  /** الأيام من الأقدم إلى الأحدث، فتُقرأ الشبكة كما يمضي الزمن */
  const span_days = useMemo(
    () => Array.from({ length: span }, (_, i) => addDays(iso, -(span - 1 - i))),
    [span, iso],
  );

  const index = useMemo(() => {
    const m = new Map<string, Day>();
    for (const d of days) m.set(`${d.student_id}|${d.day}`, d);
    return m;
  }, [days]);

  if (!circle || students.length === 0) {
    return <Empty title="لا سجلّ بعد" hint="يبدأ السجلّ من أوّل يومٍ تُحضّر فيه طلّابك" />;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {SPANS.map((s) => (
          <button key={s.v} onClick={() => setSpan(s.v)} className={qOption(span === s.v)}>
            {s.label}
          </button>
        ))}
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full min-w-max border-collapse text-xs">
          <thead>
            <tr>
              <th className="sticky start-0 bg-q-surface pb-2 pe-3 text-start text-[11px] font-medium text-q-dim">
                الطالب
              </th>
              {span_days.map((d) => (
                <th key={d} className="mark px-1 pb-2 text-center text-[9px] font-normal text-q-faint">
                  {fmtShort(d)}
                </th>
              ))}
              <th className="ps-3 pb-2 text-[11px] font-medium text-q-dim">الحضور</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => {
              const mine = days.filter((d) => d.student_id === s.id);
              const rate = attendanceRate(mine);
              return (
                <tr key={s.id} className="border-t border-q-line">
                  <td className="sticky start-0 bg-q-surface py-1.5 pe-3">
                    <button
                      onClick={() => onOpenStudent(s)}
                      className="max-w-32 truncate text-start transition-colors hover:text-q-brand"
                    >
                      {s.name}
                    </button>
                  </td>

                  {span_days.map((d) => {
                    const rec = index.get(`${s.id}|${d}`);
                    const a = rec?.attendance ?? null;
                    return (
                      <td key={d} className="px-1 py-1.5 text-center">
                        <span
                          title={`${fmtShort(d)} — ${a ? ATTENDANCE[a] : "لم يُحضَّر"}`}
                          className="inline-block size-3.5 rounded-[3px]"
                          style={{
                            backgroundColor: a ? ATTENDANCE_TONE[a] : "var(--q-raised)",
                            opacity: a ? 0.85 : 1,
                          }}
                        />
                      </td>
                    );
                  })}

                  <td className="mark ps-3 text-center font-semibold">
                    {rate === null ? (
                      <span className="text-q-faint">—</span>
                    ) : (
                      <span
                        style={{
                          color:
                            rate >= 80 ? "var(--q-ok)" : rate >= 60 ? "var(--q-warn)" : "var(--q-danger)",
                        }}
                      >
                        {pct(rate)}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-q-faint">
          {ATTENDANCE_ORDER.map((a) => (
            <span key={a} className="flex items-center gap-1.5">
              <span
                className="inline-block size-2.5 rounded-[3px]"
                style={{ backgroundColor: ATTENDANCE_TONE[a] }}
              />
              {ATTENDANCE[a]}
            </span>
          ))}
          <span className="flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-[3px] bg-q-raised" />
            لم يُحضَّر
          </span>
        </div>
      </Card>

      {/* أين وصل كلٌّ منهم */}
      <Card className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold text-q-dim">أين وصل كلٌّ منهم</h3>
        <div className="flex flex-col divide-y divide-q-line">
          {students.map((s) => {
            const mine = days
              .filter((d) => d.student_id === s.id)
              .sort((a, b) => b.day.localeCompare(a.day));
            const last = mine.find((d) => d.mem_from_s !== null) ?? null;
            const mem = readRange(last, "mem");
            const ayahs = mine.reduce((n, d) => {
              const r = readRange(d, "mem");
              return n + countAyahs(r.from, r.to);
            }, 0);

            return (
              <button
                key={s.id}
                onClick={() => onOpenStudent(s)}
                className="flex items-center gap-3 py-2 text-start transition-colors hover:text-q-brand"
              >
                <span className="w-32 shrink-0 truncate text-xs font-medium">{s.name}</span>
                <span className="min-w-0 flex-1 truncate text-xs text-q-dim">
                  {valid(mem.from) ? fmtRange(mem.from, mem.to) : "—"}
                </span>
                <span className="mark shrink-0 text-[10px] text-q-faint">
                  {num(ayahs)} آية
                </span>
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
