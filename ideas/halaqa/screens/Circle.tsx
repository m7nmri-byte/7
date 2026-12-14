"use client";

import { useMemo, useRef, useState } from "react";
import type { Circle, Day, Student, Track } from "../types";
import {
  ATTENDANCE,
  ATTENDANCE_ORDER,
  ATTENDANCE_TONE,
  RATING,
  RATING_ORDER,
  RATING_TONE,
  RECITES,
  TRACK_LABEL,
  hasTrack,
  toggleTrack,
} from "../types";
import { patch, putDay, save } from "../db";
import { addDays, byStudentDay, dayKey, fmtDay, fmtWeekday, isFuture, num, relDay, today } from "../format";
import { fmtRange, valid } from "../quran";
import type { Spot } from "../quran";
import type { Range } from "../range";
import { EMPTY, lastStop, rangeKey, rangeValues, readRange } from "../range";
import { RangeField } from "../RangeField";
import { Empty, qField, qOption } from "../ui";

/** زرُّ خطوةٍ في شريط اليوم: صغيرٌ ويُصاب */
const qStep =
  "shrink-0 rounded-lg px-2.5 py-1 text-q-dim transition-colors hover:bg-q-raised hover:text-q-text";

/**
 * الحلقة — التحضيرُ والتسجيلُ في مكانٍ واحد.
 *
 * كان تسجيلُ الطالب في شاشةٍ والتحضيرُ في أخرى، والمعلّم يجلس
 * في حلقته فيأتيه الطالب الجديد وهو يُحضّر — فلا معنى لأن يخرج
 * من عمله ليُضيف اسمًا. فالقائمةُ نفسها هي سجلُّ الطلّاب،
 * وفي ذيلها حقلٌ يُكتب فيه الاسم ويُضغط Enter.
 *
 * وسطرٌ واحد لكل طالب: اسمُه وحضورُه. فإذا حضر ظهر زرّان —
 * «حفظ» و«مراجعة» — والضغطُ على أحدهما هو الاختيار وفتحُ
 * التدوين معًا، لا وصفٌ لاختيارٍ سابق.
 */
export function CircleScreen({
  circle,
  circles,
  students,
  days,
  day,
  setDay,
  onChanged,
  onOpenStudent,
  onPickCircle,
}: {
  circle: Circle | null;
  circles: Circle[];
  /** الطلّاب كلُّهم — الشاشةُ تفرز حلقتَها وموقوفيها بنفسها */
  students: Student[];
  days: Day[];
  day: string;
  setDay: (d: string) => void;
  onChanged: () => void;
  onOpenStudent: (s: Student) => void;
  onPickCircle: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  const [showStopped, setShowStopped] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const index = useMemo(() => byStudentDay(days), [days]);
  const iso = today();

  const roster = useMemo(
    () => students.filter((s) => s.is_active && circle && s.circle_id === circle.id),
    [students, circle],
  );

  const stopped = useMemo(
    () => students.filter((s) => !s.is_active && circle && s.circle_id === circle.id),
    [students, circle],
  );

  const needle = q.trim();
  const hits = (s: Student) => `${s.name} ${s.phone ?? ""}`.includes(needle);

  const shown = needle ? roster.filter(hits) : roster;

  /** مطابقون في حلقاتٍ أخرى — فلا يضيع البحث العابر للحلقات */
  const elsewhere =
    needle && circle
      ? students.filter((s) => s.is_active && s.circle_id !== circle.id && hits(s))
      : [];

  /**
   * البحث لا يُعرض إلّا حين يُحتاج: حلقةٌ من عشرين تُقرأ بالعين،
   * فإن زادت أو كان للمعلّم أكثرُ من حلقة ظهر الحقل.
   */
  const searchable = roster.length > 15 || circles.length > 1;

  const marked = roster.filter((s) => index.get(dayKey(s.id, day))?.attendance).length;

  if (!circle) {
    return <Empty title="لا حلقة بعد" hint="أنشئ حلقةً من الإعدادات، ثم أضف إليها طلّابك" />;
  }

  return (
    <div className="flex flex-col gap-3">
      {/*
       * شريطُ اليوم سطرٌ واحد نحيف: سهمان، والتاريخُ نصٌّ يُضغط
       * فيُفتح تقويمُ الجهاز. كان صندوقًا بسطرين وحقلِ تاريخٍ
       * ظاهرٍ دائمًا — ومساحةٌ تُؤخذ كلَّ يومٍ من الشاشة الأولى.
       */}
      <div className="flex items-center gap-1 rounded-xl border border-q-line bg-q-surface px-1.5 py-1">
        <button onClick={() => setDay(addDays(day, -1))} className={qStep} aria-label="اليوم السابق">
          ›
        </button>

        <span className="relative min-w-0 flex-1">
          <button
            onClick={() => {
              const el = picker.current;
              if (!el) return;
              try {
                el.showPicker();
              } catch {
                el.click();
              }
            }}
            className="w-full truncate rounded-lg px-2 py-1 text-start transition-colors hover:bg-q-raised"
          >
            <span className="text-sm font-bold">{relDay(day)}</span>
            <span className="text-[11px] text-q-faint">
              {" · "}
              {fmtWeekday(day)} <span className="mark">{fmtDay(day)}</span>
            </span>
            {isFuture(day) && <span className="ms-2 text-[11px] text-q-warn">لم يأتِ</span>}
          </button>

          {/* تقويمُ الجهاز يُستدعى ولا يُعرض، ويُعلَّق تحت التاريخ نفسه */}
          <input
            ref={picker}
            type="date"
            value={day}
            onChange={(e) => e.target.value && setDay(e.target.value)}
            tabIndex={-1}
            aria-hidden
            className="pointer-events-none absolute bottom-0 start-0 size-0 opacity-0"
          />
          </span>

        <button onClick={() => setDay(addDays(day, 1))} className={qStep} aria-label="اليوم التالي">
          ‹
        </button>

        {day !== iso && (
          <button onClick={() => setDay(iso)} className={`${qStep} px-2 text-xs`}>
            اليوم
          </button>
        )}

        <span className="shrink-0 ps-1 pe-0.5 text-[11px] text-q-faint">
          <span className="mark">{num(marked)}</span>/<span className="mark">{num(roster.length)}</span>
        </span>
      </div>

      {searchable && (
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث باسمٍ أو جوال"
          spellCheck={false}
          className={`${qField} max-w-56`}
        />
      )}

      <div className="flex flex-col gap-2">
        {shown.map((s) => (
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

        {roster.length === 0 && (
          <Empty title="لا طلّاب في هذه الحلقة بعد" hint="اكتب اسم أوّلهم في الحقل أسفلُ" />
        )}

        {roster.length > 0 && shown.length === 0 && (
          <p className="py-6 text-center text-xs text-q-faint">لا أحد بهذا الاسم في هذه الحلقة</p>
        )}
      </div>

      {elsewhere.length > 0 && (
        <div className="flex flex-col gap-1.5 rounded-2xl border border-q-line bg-q-raised/40 p-3">
          <span className="text-[11px] text-q-dim">في حلقاتٍ أخرى</span>
          {elsewhere.map((s) => (
            <button
              key={s.id}
              onClick={() => onPickCircle(s.circle_id)}
              className="flex items-center gap-2 text-start text-xs transition-colors hover:text-q-brand"
            >
              <span className="min-w-0 flex-1 truncate font-medium">{s.name}</span>
              <span className="shrink-0 text-[10px] text-q-faint">
                {circles.find((c) => c.id === s.circle_id)?.name ?? "—"}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* التسجيل حيث التحضير: اسمٌ وEnter، ثمّ الذي يليه */}
      <AddStudent circleId={circle.id} order={roster.length} onAdded={onChanged} />

      {stopped.length > 0 && (
        <div className="flex flex-col gap-2">
          <button onClick={() => setShowStopped((v) => !v)} className={`${qOption(showStopped)} self-start`}>
            الموقوفون <span className="mark">{num(stopped.length)}</span>
          </button>

          {showStopped && (
            <div className="flex flex-col divide-y divide-q-line rounded-2xl border border-q-line bg-q-surface px-4 shadow-q-sm">
              {stopped.map((s) => (
                <div key={s.id} className="flex items-center gap-3 py-2.5">
                  <button
                    onClick={() => onOpenStudent(s)}
                    className="min-w-0 flex-1 truncate text-start text-xs transition-colors hover:text-q-brand"
                  >
                    {s.name}
                  </button>
                  <button
                    onClick={() => void patch("hal_students", s.id, { is_active: true }).then(onChanged)}
                    className="shrink-0 rounded-lg border border-q-line px-3 py-1.5 text-xs text-q-dim transition-colors hover:bg-q-raised hover:text-q-brand"
                  >
                    أعِدْه
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * التسجيل في ذيل القائمة.
 *
 * اسمٌ وحده يكفي — وبقيّةُ بياناته في صفحته، كلُّها اختياريّة.
 * ويبقى الحقلُ مكانَه بعد الحفظ ليُكتب فيه الذي يليه، فالأسماءُ
 * تُسجَّل جملةً في أوّل يوم.
 */
function AddStudent({
  circleId,
  order,
  onAdded,
}: {
  circleId: string;
  order: number;
  onAdded: () => void;
}) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const add = async () => {
    const n = name.trim();
    if (!n) return;
    setBusy(true);
    try {
      await save("hal_students", { circle_id: circleId, name: n, is_active: true, sort_order: order });
      setName("");
      onAdded();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-2 rounded-2xl border border-dashed border-q-line bg-q-surface/60 px-4 py-2.5">
      <span className="shrink-0 text-sm text-q-faint">+</span>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && void add()}
        placeholder="اسم طالبٍ جديد"
        spellCheck={false}
        className="min-w-0 flex-1 bg-transparent text-sm text-q-text outline-none placeholder:text-q-faint"
      />
      {name.trim() && (
        <button
          onClick={() => void add()}
          disabled={busy}
          className="shrink-0 rounded-lg bg-q-brand px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-q-brand-deep disabled:opacity-40"
        >
          {busy ? "…" : "أضف"}
        </button>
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
  /** الجانبُ المفتوح — واحدٌ لا اثنان */
  const [open, setOpen] = useState<Track | null>(null);
  /** فُتحت الأربعةُ لتبديل حضورٍ سُجّل */
  const [picking, setPicking] = useState(false);

  const attendance = record?.attendance ?? null;
  const kind = record?.kind ?? null;
  const recites = attendance !== null && RECITES.includes(attendance);

  const stops = useMemo(() => {
    /** ما كتبه المعلّم من موضع حفظه، يُعتمد ما لم يكن له سجلّ */
    const reached: Spot | null =
      student.reached_s && student.reached_a ? { s: student.reached_s, a: student.reached_a } : null;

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

  const asg = { mem: readRange(record, "mem", true), rev: readRange(record, "rev", true) };
  const hasAssignment = valid(asg.mem.from) || valid(asg.rev.from);

  return (
    <article className="rounded-2xl border border-q-line bg-q-surface px-4 py-3 shadow-q-sm">
      {/*
       * الاسمُ في سطره وحده: لا يُزاحمه زرٌّ فيُقتطع، ولا يُفتح
       * بلمسةٍ عابرةٍ وأنت تُحضّر. وتفصيلُه خلف النقاط الثلاث.
       */}
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-sm font-bold">{student.name}</span>

        {/* ما سُجّل يصير أيقونةً واحدةً بجانب الاسم، تُضغط لتُبدَّل */}
        {attendance && !picking && (
          <button
            onClick={() => setPicking(true)}
            className="shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-85"
            style={{ backgroundColor: ATTENDANCE_TONE[attendance], borderColor: ATTENDANCE_TONE[attendance] }}
          >
            {ATTENDANCE[attendance]}
          </button>
        )}

        <button
          onClick={onOpen}
          aria-label={`تفاصيل ${student.name}`}
          className="shrink-0 rounded-lg px-3 py-1.5 text-lg leading-none text-q-faint transition-colors hover:bg-q-raised hover:text-q-brand"
        >
          ⋮
        </button>
      </div>

      {/* الأربعةُ لا تُعرض إلّا قبل التسجيل أو حين يُراد التبديل */}
      {(!attendance || picking) && (
        <div className="mt-2 flex max-w-md gap-1.5">
          {ATTENDANCE_ORDER.map((a) => {
            const on = attendance === a;
            return (
              <button
                key={a}
                disabled={busy}
                onClick={() => {
                  void put({ attendance: on ? null : a });
                  setPicking(false);
                }}
                className={
                  "flex-1 rounded-lg border px-2 py-2 text-xs font-medium transition-colors " +
                  (on ? "text-white" : "border-q-line bg-q-surface text-q-dim hover:bg-q-raised")
                }
                style={on ? { backgroundColor: ATTENDANCE_TONE[a], borderColor: ATTENDANCE_TONE[a] } : undefined}
              >
                {ATTENDANCE[a]}
              </button>
            );
          })}
        </div>
      )}

      {/* المطلوب اليوم — كُتب له أمس */}
      {recites && hasAssignment && (
        <p className="mt-2 rounded-lg bg-q-brand-soft px-3 py-1.5 text-[11px] leading-relaxed text-q-brand">
          المطلوب اليوم:
          {valid(asg.mem.from) && <> حفظ {fmtRange(asg.mem.from, asg.mem.to)}</>}
          {valid(asg.mem.from) && valid(asg.rev.from) && " · "}
          {valid(asg.rev.from) && <> مراجعة {fmtRange(asg.rev.from, asg.rev.to)}</>}
        </p>
      )}

      {/* زرّا الجانبين: الضغطُ عليهما هو الاختيار وفتحُ التدوين */}
      {recites && (
        <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-q-line pt-2">
          {(["mem", "rev"] as Track[]).map((t) => {
            const on = hasTrack(kind, t);
            const done = valid(readRange(record, t).from);
            return (
              <button
                key={t}
                disabled={busy}
                onClick={() => {
                  if (!on) void put({ kind: toggleTrack(kind, t) });
                  setOpen(open === t ? null : t);
                }}
                className={
                  "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors " +
                  (on
                    ? "border-q-brand bg-q-brand text-white"
                    : "border-q-line bg-q-surface text-q-dim hover:bg-q-raised")
                }
              >
                {TRACK_LABEL[t]}
                {done && <span className="ms-1">✓</span>}
              </button>
            );
          })}

          <button
            onClick={() => setMore((v) => !v)}
            className="ms-auto shrink-0 rounded-lg px-3 py-1.5 text-xs text-q-dim transition-colors hover:bg-q-raised hover:text-q-brand"
          >
            {more ? "أخفِ" : "تفصيل"}
          </button>
        </div>
      )}

      {/* الجانبُ المفتوح وحده يُدوَّن، وما طُوي لا يشغل مكانًا */}
      {recites && open && hasTrack(kind, open) && (
        <TrackPanel
          key={`${open}-${day}`}
          track={open}
          value={readRange(record, open)}
          stop={stops[open]}
          assigned={asg[open]}
          onChange={setRange(open, false, day)}
          onDone={() => setOpen(null)}
          onDrop={() => {
            void put({ ...rangeValues(open, false, EMPTY), kind: toggleTrack(kind, open) });
            setOpen(null);
          }}
        />
      )}

      {/* التفصيل — لا يُفتح إلّا بطلب */}
      {recites && more && (
        <div className="mt-3 flex flex-col gap-3 border-t border-q-line pt-3">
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
            {(['mem', 'rev'] as Track[]).map((t) => {
              const next = readRange(tomorrow, t, true);
              return (
                <RangeField
                  key={`${t}-${rangeKey(next)}`}
                  compact
                  label={t === 'mem' ? 'حفظ' : 'مراجعة'}
                  value={next}
                  stop={readRange(record, t).to ?? stops[t]}
                  onChange={setRange(t, true, addDays(day, 1))}
                />
              );
            })}
          </div>
        </div>
      )}
    </article>
  );
}

/**
 * لوحُ الجانب المفتوح.
 *
 * واحدٌ يُفتح والآخر يُطوى: فلا تبقى حقولُ الحفظ والمراجعة
 * مفتوحةً معًا، ولا يبقى ما دُوّن معروضًا طولَ الوقت. وعلامتُه
 * صحٌّ على اسم الجانب فوقه.
 *
 * وفيه زرّان: «صح» يطويه، وسلّةٌ تمحو ما دُوّن وترفع الجانب
 * كلَّه — فمن أخطأ في وِردٍ عاد إليه ومحاه.
 */
function TrackPanel({
  track,
  value,
  stop,
  assigned,
  onChange,
  onDone,
  onDrop,
}: {
  track: Track;
  value: Range;
  stop: Spot | null;
  assigned: Range;
  onChange: (next: Range) => void;
  onDone: () => void;
  onDrop: () => void;
}) {
  const done = valid(value.from);

  return (
    <div className="mt-3 flex flex-col gap-2 rounded-lg bg-q-raised/50 p-3">
      <RangeField
        key={rangeKey(value)}
        label={TRACK_LABEL[track]}
        value={value}
        stop={stop}
        onChange={onChange}
      />

      <div className="flex items-center gap-2">
        <button
          onClick={onDone}
          aria-label="تمّ"
          className="rounded-lg bg-q-brand px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-q-brand-deep"
        >
          ✓
        </button>

        {valid(assigned.from) && !done && (
          <button
            onClick={() => onChange(assigned)}
            className="rounded-lg bg-q-brand-soft px-3 py-1.5 text-xs font-medium text-q-brand transition-colors hover:bg-q-brand hover:text-white"
          >
            كما طُلب: {fmtRange(assigned.from, assigned.to)}
          </button>
        )}

        {/* النقرُ لا يُخرج التركيز من الحقل، فلا يُحفظ ما كُتب ثمّ يُمحى */}
        <button
          onMouseDown={(e) => e.preventDefault()}
          onClick={onDrop}
          aria-label={`احذف ${TRACK_LABEL[track]}`}
          className="ms-auto rounded-lg border border-q-line px-3 py-2 text-q-faint transition-colors hover:border-q-danger hover:text-q-danger"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h16M10 7V5h4v2M6 7l1 13h10l1-13M10 11v6M14 11v6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
