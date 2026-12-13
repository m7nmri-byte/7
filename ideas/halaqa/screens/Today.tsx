"use client";

import { useMemo, useState } from "react";
import type { Circle, Day, Kind, Student, Track } from "../types";
import {
  ATTENDANCE,
  ATTENDANCE_ORDER,
  ATTENDANCE_TONE,
  KIND,
  KIND_ORDER,
  RATING,
  RATING_ORDER,
  RATING_TONE,
  RECITES,
} from "../types";
import { putDay } from "../db";
import {
  addDays,
  byStudentDay,
  dayKey,
  fmtDay,
  fmtWeekday,
  isFuture,
  num,
  relDay,
  today,
} from "../format";
import { fmtRange, valid } from "../quran";
import type { Range } from "../range";
import { lastStop, rangeValues, readRange } from "../range";
import { RangeField } from "../RangeField";
import { Empty, qField, qGhost, qOption, qQuiet } from "../ui";

/**
 * التحضير — أوّل ما يُفتح وأكثر ما يُستعمل.
 *
 * صفٌّ لكل طالب: حضورُه بنقرة، ونوعُ درسه بنقرة، وما تلاه من
 * قوائم تُقترح عليه. وما لا يُحتاج إليه لا يُعرض: الغائبُ
 * والمستأذن لا تُفتح لهما حقول التلاوة، فلا تزدحم الشاشة بفراغٍ
 * لا يُملأ.
 */
export function Today({
  circle,
  students,
  days,
  day,
  setDay,
  onChanged,
  onOpenStudent,
}: {
  circle: Circle | null;
  students: Student[];
  days: Day[];
  day: string;
  setDay: (d: string) => void;
  onChanged: () => void;
  onOpenStudent: (s: Student) => void;
}) {
  const index = useMemo(() => byStudentDay(days), [days]);
  const iso = today();
  const marked = students.filter((s) => index.get(dayKey(s.id, day))?.attendance).length;

  if (!circle) {
    return <Empty title="لا حلقة بعد" hint="أنشئ حلقةً من شاشة الحلقات، ثم أضف إليها طلّابك" />;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-[5.5rem] z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-q-line bg-q-surface/95 px-4 py-3 shadow-q-sm backdrop-blur-md">
        <button onClick={() => setDay(addDays(day, -1))} className={qQuiet} aria-label="اليوم السابق">
          ›
        </button>

        <div className="flex min-w-0 flex-col">
          <span className="text-sm font-bold">
            {relDay(day)}
            {isFuture(day) && <span className="ms-2 text-[11px] text-q-warn">يومٌ لم يأتِ</span>}
          </span>
          <span className="truncate text-[11px] text-q-faint">
            {fmtWeekday(day)} · <span className="mark">{fmtDay(day)}</span>
          </span>
        </div>

        <button onClick={() => setDay(addDays(day, 1))} className={qQuiet} aria-label="اليوم التالي">
          ‹
        </button>

        <input
          type="date"
          value={day}
          onChange={(e) => e.target.value && setDay(e.target.value)}
          className={`${qField} mark max-w-40`}
        />

        {day !== iso && (
          <button onClick={() => setDay(iso)} className={qGhost}>
            اليوم
          </button>
        )}

        <span className="ms-auto text-[11px] text-q-faint">
          حُضِّر <span className="mark">{num(marked)}</span> من{" "}
          <span className="mark">{num(students.length)}</span>
        </span>
      </div>

      {students.length === 0 ? (
        <Empty title="لا طلّاب في هذه الحلقة" hint="أضفهم من شاشة الطلّاب" />
      ) : (
        <div className="flex flex-col gap-3">
          {students.map((s) => (
            <StudentRow
              key={s.id}
              student={s}
              day={day}
              days={days}
              record={index.get(dayKey(s.id, day)) ?? null}
              tomorrow={index.get(dayKey(s.id, addDays(day, 1))) ?? null}
              onChanged={onChanged}
              onOpen={() => onOpenStudent(s)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StudentRow({
  student,
  day,
  days,
  record,
  tomorrow,
  onChanged,
  onOpen,
}: {
  student: Student;
  day: string;
  days: Day[];
  record: Day | null;
  tomorrow: Day | null;
  onChanged: () => void;
  onOpen: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [openNext, setOpenNext] = useState(false);

  const attendance = record?.attendance ?? null;
  const kind: Kind = record?.kind ?? "both";
  const recites = attendance !== null && RECITES.includes(attendance);

  /** أين وقف في كل جانب قبل هذا اليوم — عليه تُبنى الاقتراحات */
  const stops = useMemo(
    () => ({
      mem: lastStop(days, student.id, "mem", day),
      rev: lastStop(days, student.id, "rev", day),
    }),
    [days, student.id, day],
  );

  const put = async (values: Record<string, unknown>, target = day) => {
    setBusy(true);
    try {
      await putDay(student.id, target, values);
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const setRange = (track: Track, assigned: boolean, target: string) => (r: Range) =>
    void put(rangeValues(track, assigned, r), target);

  const asgMem = readRange(record, "mem", true);
  const asgRev = readRange(record, "rev", true);
  const hasAssignment = valid(asgMem.from) || valid(asgRev.from);

  const tomorrowSet =
    valid(readRange(tomorrow, "mem", true).from) || valid(readRange(tomorrow, "rev", true).from);

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-q-line bg-q-surface p-4 shadow-q-sm">
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={onOpen}
          className="min-w-0 flex-1 text-start text-sm font-bold transition-colors hover:text-q-brand"
        >
          {student.name}
        </button>

        <div className="flex flex-wrap gap-1.5">
          {ATTENDANCE_ORDER.map((a) => {
            const on = attendance === a;
            return (
              <button
                key={a}
                disabled={busy}
                onClick={() => void put({ attendance: on ? null : a })}
                className={
                  "rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors " +
                  (on ? "text-white" : "border-q-line bg-q-surface text-q-dim hover:bg-q-raised")
                }
                style={
                  on ? { backgroundColor: ATTENDANCE_TONE[a], borderColor: ATTENDANCE_TONE[a] } : undefined
                }
              >
                {ATTENDANCE[a]}
              </button>
            );
          })}
        </div>
      </div>

      {/* المطلوب في هذا اليوم — كُتب أمس */}
      {hasAssignment && (
        <p className="rounded-xl bg-q-brand-soft px-3 py-2 text-[11px] leading-relaxed text-q-brand">
          المطلوب اليوم:
          {valid(asgMem.from) && <> حفظ {fmtRange(asgMem.from, asgMem.to)}</>}
          {valid(asgMem.from) && valid(asgRev.from) && " · "}
          {valid(asgRev.from) && <> مراجعة {fmtRange(asgRev.from, asgRev.to)}</>}
        </p>
      )}

      {/* التلاوة — لا تُفتح لغائبٍ ولا مستأذن */}
      {recites && (
        <div className="flex flex-col gap-3 border-t border-q-line pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {KIND_ORDER.map((k) => (
              <button key={k} disabled={busy} onClick={() => void put({ kind: k })} className={qOption(kind === k)}>
                {KIND[k]}
              </button>
            ))}
          </div>

          {kind !== "review" && (
            <RangeField
              label="الحفظ — أين وصل اليوم"
              value={readRange(record, "mem")}
              stop={stops.mem}
              onChange={setRange("mem", false, day)}
            />
          )}

          {kind !== "memorize" && (
            <RangeField
              label="المراجعة"
              value={readRange(record, "rev")}
              stop={stops.rev}
              onChange={setRange("rev", false, day)}
            />
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="me-1 text-[11px] text-q-faint">التقدير</span>
            {RATING_ORDER.map((r) => {
              const on = record?.rating === r;
              return (
                <button
                  key={r}
                  disabled={busy}
                  onClick={() => void put({ rating: on ? null : r })}
                  className={
                    "rounded-lg border px-2.5 py-1 text-[11px] transition-colors " +
                    (on ? "font-semibold" : "border-q-line bg-q-surface text-q-dim hover:bg-q-raised")
                  }
                  style={
                    on
                      ? {
                          color: RATING_TONE[r],
                          borderColor: RATING_TONE[r],
                          backgroundColor: `color-mix(in oklab, ${RATING_TONE[r]} 12%, transparent)`,
                        }
                      : undefined
                  }
                >
                  {RATING[r]}
                </button>
              );
            })}
          </div>

          <input
            key={`n-${record?.id ?? "new"}`}
            defaultValue={record?.notes ?? ""}
            onBlur={(e) => {
              const v = e.target.value.trim();
              if (v === (record?.notes ?? "").trim()) return;
              void put({ notes: v || null });
            }}
            placeholder="ملاحظة"
            spellCheck={false}
            className={`${qField} text-xs`}
          />
        </div>
      )}

      {/* واجبُ الغد — يُكتب اليوم أو يُترك لغده */}
      <div className="border-t border-q-line pt-3">
        {!openNext && !tomorrowSet ? (
          <button
            onClick={() => setOpenNext(true)}
            className="text-[11px] text-q-faint transition-colors hover:text-q-brand"
          >
            + اكتب له واجب الغد
          </button>
        ) : (
          <div className="flex flex-col gap-3">
            <span className="text-[11px] font-medium text-q-dim">
              واجب الغد — <span className="mark">{fmtDay(addDays(day, 1))}</span>
            </span>
            <RangeField
              compact
              label="حفظ"
              value={readRange(tomorrow, "mem", true)}
              stop={readRange(record, "mem").to ?? stops.mem}
              onChange={setRange("mem", true, addDays(day, 1))}
            />
            <RangeField
              compact
              label="مراجعة"
              value={readRange(tomorrow, "rev", true)}
              stop={readRange(record, "rev").to ?? stops.rev}
              onChange={setRange("rev", true, addDays(day, 1))}
            />
          </div>
        )}
      </div>
    </article>
  );
}
