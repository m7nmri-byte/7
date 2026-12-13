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
import { addDays, byStudentDay, dayKey, fmtDay, fmtWeekday, isFuture, num, relDay, today } from "../format";
import { endOf, fmtRange, next, valid } from "../quran";
import type { Spot } from "../quran";
import type { Range } from "../range";
import { lastStop, rangeValues, readRange } from "../range";
import { RangeField } from "../RangeField";
import { Empty, qField, qGhost, qOption, qQuiet } from "../ui";

/**
 * التحضير — أوّل ما يُفتح وأكثر ما يُستعمل، فأقلُّه ظهورًا.
 *
 * سطرٌ واحد لكل طالب: اسمُه وحضورُه. فإذا حضر ظهر سطرٌ ثانٍ فيه
 * ما يُقترح عليه، يُثبَّت بنقرة. وما عدا ذلك — نوعُ الدرس،
 * والتقدير، والملاحظة، وواجبُ الغد — خلف «تفصيل».
 *
 * والمعلّم يُحضّر عشرين طالبًا في دقائق، فكلُّ حقلٍ يُعرض ولا
 * يُستعمل ضريبةٌ تُدفع عشرين مرّة كل يوم.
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
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-q-line bg-q-surface px-4 py-3 shadow-q-sm">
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
          <span className="mark">{num(marked)}</span>/<span className="mark">{num(students.length)}</span>
        </span>
      </div>

      {students.length === 0 ? (
        <Empty title="لا طلّاب في هذه الحلقة" hint="أضفهم من شاشة الطلّاب" />
      ) : (
        <div className="flex flex-col gap-2">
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
  const [more, setMore] = useState(false);

  const attendance = record?.attendance ?? null;
  const kind: Kind = record?.kind ?? "both";
  const recites = attendance !== null && RECITES.includes(attendance);

  const stops = useMemo(() => {
    /** ما كتبه المعلّم من موضع حفظه، يُعتمد ما لم يكن له سجلّ */
    const reached: Spot | null =
      student.reached_s && student.reached_a
        ? { s: student.reached_s, a: student.reached_a }
        : null;

    return {
      mem: lastStop(days, student.id, "mem", day, reached),
      rev: lastStop(days, student.id, "rev", day),
    };
  }, [days, student.id, day, student.reached_s, student.reached_a]);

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

  const mem = readRange(record, "mem");
  const rev = readRange(record, "rev");
  const asgMem = readRange(record, "mem", true);
  const asgRev = readRange(record, "rev", true);
  const recorded = valid(mem.from) || valid(rev.from);

  /**
   * المقترَح: ما كُلّف به اليوم إن كُتب له أمس، وإلّا ما يلي
   * وقوفه. وهو نقرةٌ واحدة — ومن أراد غيره فتح التفصيل.
   */
  const suggest = (track: Track): Range | null => {
    const asg = track === "mem" ? asgMem : asgRev;
    if (valid(asg.from)) return asg;
    const stop = stops[track];
    const from: Spot | null = stop ? next(stop) : { s: 1, a: 1 };
    if (!from) return null;
    return { from, to: endOf(from.s) };
  };

  const applySuggestion = async () => {
    const values: Record<string, unknown> = {};
    if (kind !== "review") {
      const r = suggest("mem");
      if (r) Object.assign(values, rangeValues("mem", false, r));
    }
    if (kind !== "memorize") {
      const r = suggest("rev");
      if (r) Object.assign(values, rangeValues("rev", false, r));
    }
    if (Object.keys(values).length) await put(values);
  };

  const sMem = kind !== "review" ? suggest("mem") : null;
  const sRev = kind !== "memorize" ? suggest("rev") : null;
  const suggestion = [
    sMem && `حفظ ${fmtRange(sMem.from, sMem.to)}`,
    sRev && `مراجعة ${fmtRange(sRev.from, sRev.to)}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="rounded-2xl border border-q-line bg-q-surface px-4 py-3 shadow-q-sm">
      {/* السطر الأوّل: اسمٌ وحضور، لا غير */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={onOpen}
          className="min-w-0 flex-1 truncate text-start text-sm font-bold transition-colors hover:text-q-brand"
        >
          {student.name}
        </button>

        <div className="flex flex-wrap gap-1">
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
                style={on ? { backgroundColor: ATTENDANCE_TONE[a], borderColor: ATTENDANCE_TONE[a] } : undefined}
              >
                {ATTENDANCE[a]}
              </button>
            );
          })}
        </div>
      </div>

      {/* السطر الثاني: ما قرأ، أو ما يُقترح — ولا يظهر إلّا لمن حضر */}
      {recites && (
        <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-q-line pt-2">
          {recorded ? (
            <span className="min-w-0 flex-1 truncate text-xs text-q-dim">
              {valid(mem.from) && (
                <>
                  <span className="text-q-faint">حفظ </span>
                  {fmtRange(mem.from, mem.to)}
                </>
              )}
              {valid(mem.from) && valid(rev.from) && <span className="text-q-faint"> · </span>}
              {valid(rev.from) && (
                <>
                  <span className="text-q-faint">مراجعة </span>
                  {fmtRange(rev.from, rev.to)}
                </>
              )}
              {record?.rating && (
                <span className="ms-2 font-medium" style={{ color: RATING_TONE[record.rating] }}>
                  {RATING[record.rating]}
                </span>
              )}
            </span>
          ) : suggestion ? (
            <button
              onClick={() => void applySuggestion()}
              disabled={busy}
              className="min-w-0 flex-1 truncate rounded-lg bg-q-brand-soft px-3 py-1.5 text-start text-xs text-q-brand transition-colors hover:bg-q-brand hover:text-white"
            >
              {suggestion}
            </button>
          ) : (
            <span className="min-w-0 flex-1 text-xs text-q-faint">لم يُسجَّل بعد</span>
          )}

          <button
            onClick={() => setMore((v) => !v)}
            className="shrink-0 text-[11px] text-q-faint transition-colors hover:text-q-brand"
          >
            {more ? "أخفِ" : "تفصيل"}
          </button>
        </div>
      )}

      {/* التفصيل — لا يُفتح إلّا بطلب */}
      {recites && more && (
        <div className="mt-3 flex flex-col gap-3 border-t border-q-line pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {KIND_ORDER.map((k) => (
              <button key={k} disabled={busy} onClick={() => void put({ kind: k })} className={qOption(kind === k)}>
                {KIND[k]}
              </button>
            ))}
          </div>

          {kind !== "review" && (
            <RangeField label="الحفظ" value={mem} stop={stops.mem} onChange={setRange("mem", false, day)} />
          )}
          {kind !== "memorize" && (
            <RangeField label="المراجعة" value={rev} stop={stops.rev} onChange={setRange("rev", false, day)} />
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

          <div className="flex flex-col gap-2 border-t border-q-line pt-3">
            <span className="text-[11px] font-medium text-q-dim">
              واجب الغد — <span className="mark">{fmtDay(addDays(day, 1))}</span>
            </span>
            <RangeField
              compact
              label="حفظ"
              value={readRange(tomorrow, "mem", true)}
              stop={mem.to ?? stops.mem}
              onChange={setRange("mem", true, addDays(day, 1))}
            />
            <RangeField
              compact
              label="مراجعة"
              value={readRange(tomorrow, "rev", true)}
              stop={rev.to ?? stops.rev}
              onChange={setRange("rev", true, addDays(day, 1))}
            />
          </div>
        </div>
      )}
    </article>
  );
}
