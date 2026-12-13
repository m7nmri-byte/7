"use client";

import { useMemo, useState } from "react";
import type { Circle, Day, Plan, Student } from "../types";
import { attendanceRate, lastRecited, num, pct, relDay } from "../format";
import { fmtRange } from "../quran";
import { readRange } from "../range";
import { Card, Empty, qField, qOption, qPrimary } from "../ui";
import { StudentForm } from "./StudentForm";

export function Students({
  students,
  circles,
  days,
  plans,
  onOpen,
  onChanged,
}: {
  students: Student[];
  circles: Circle[];
  days: Day[];
  plans: Plan[];
  onOpen: (s: Student) => void;
  onChanged: () => void;
}) {
  const [q, setQ] = useState("");
  const [circleId, setCircleId] = useState<string>("all");
  const [showStopped, setShowStopped] = useState(false);
  const [draft, setDraft] = useState<Partial<Student> | null>(null);

  const list = useMemo(() => {
    const needle = q.trim();
    return students.filter((s) => {
      if (s.is_active === showStopped) return false;
      if (circleId !== "all" && s.circle_id !== circleId) return false;
      if (needle && !`${s.name} ${s.phone ?? ""}`.includes(needle)) return false;
      return true;
    });
  }, [students, q, circleId, showStopped]);

  const stopped = students.filter((s) => !s.is_active).length;
  const firstCircle = circles[0]?.id;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث باسمٍ أو جوال"
          spellCheck={false}
          className={`${qField} max-w-56`}
        />

        {circles.length > 1 && (
          <>
            <button onClick={() => setCircleId("all")} className={qOption(circleId === "all")}>
              كل الحلقات
            </button>
            {circles.map((c) => (
              <button key={c.id} onClick={() => setCircleId(c.id)} className={qOption(circleId === c.id)}>
                {c.name}
              </button>
            ))}
          </>
        )}

        {stopped > 0 && (
          <button onClick={() => setShowStopped((v) => !v)} className={qOption(showStopped)}>
            الموقوفون <span className="mark">{num(stopped)}</span>
          </button>
        )}

        <button
          onClick={() => setDraft({ circle_id: circleId !== "all" ? circleId : firstCircle, is_active: true })}
          disabled={!circles.length}
          className={`${qPrimary} ms-auto`}
        >
          + طالب
        </button>
      </div>

      {list.length === 0 ? (
        <Empty
          title={students.length === 0 ? "لا طلّاب بعد" : "لا أحد هنا"}
          hint={students.length === 0 ? "أضف طلّاب حلقتك، ثم حضّرهم كل يوم" : undefined}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((s) => {
            const mine = days.filter((d) => d.student_id === s.id);
            const rate = attendanceRate(mine);
            const last = lastRecited(mine);
            const mem = readRange(last, "mem");
            const circle = circles.find((c) => c.id === s.circle_id);

            return (
              <button key={s.id} onClick={() => onOpen(s)} className="text-start">
                <Card className="flex h-full flex-col gap-2 transition-colors hover:bg-q-raised/40">
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold">{s.name}</span>
                      {circles.length > 1 && circle && (
                        <span className="block truncate text-[11px] text-q-faint">{circle.name}</span>
                      )}
                    </span>
                    {rate !== null && (
                      <span
                        className="mark shrink-0 text-xs font-bold"
                        style={{ color: rate >= 80 ? "var(--q-ok)" : rate >= 60 ? "var(--q-warn)" : "var(--q-danger)" }}
                      >
                        {pct(rate)}
                      </span>
                    )}
                  </div>

                  {last ? (
                    <span className="text-[11px] leading-relaxed text-q-dim">
                      آخر ما وصل: {fmtRange(mem.from, mem.to) || "—"}
                      <span className="text-q-faint"> · {relDay(last.day)}</span>
                    </span>
                  ) : (
                    <span className="text-[11px] text-q-faint">لم يُسجَّل له شيء بعد</span>
                  )}

                  {!s.is_active && <span className="text-[10px] text-q-danger">موقوف</span>}
                </Card>
              </button>
            );
          })}
        </div>
      )}

      <StudentForm
        draft={draft}
        circles={circles}
        plans={plans.filter((p) => p.student_id === draft?.id)}
        onChange={setDraft}
        onClose={() => setDraft(null)}
        onSaved={onChanged}
      />
    </div>
  );
}
