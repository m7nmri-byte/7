"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Circle, Day, Student, Track } from "../types";
import {
  ATTENDANCE,
  ATTENDANCE_ORDER,
  ATTENDANCE_TONE,
  RECITES,
  TRACK_LABEL,
  hasTrack,
  withTrack,
} from "../types";
import { patch, putDay, save } from "../db";
import { addDays, byStudentDay, dayKey, fmtDay, fmtWeekday, isFuture, num, relDay, today } from "../format";
import { fmtRange, fmtSpot, valid } from "../quran";

import type { Range } from "../range";
import { EMPTY, lastSession, rangeKey, rangeValues, readRange } from "../range";
import { RangeField } from "../RangeField";
import { AddRow, Empty, qField, qGhost, qOption } from "../ui";
import { Modal } from "../Modal";
import { dayReport } from "../report";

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
  teachers,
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
  /** معلّمو الحلقة المعروضة، نصًّا — يُكتبون في رسالة اليوم */
  teachers: string;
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
  const [report, setReport] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const index = useMemo(() => byStudentDay(days), [days]);
  const iso = today();

  /**
   * طلّابُ الحلقة، والغائبُ اليومَ في آخرها.
   *
   * فالمعلّم يمضي في قائمته من أوّلها، ومن غاب لا عملَ معه —
   * فلا يُزاحم من ينتظر دوره. وترتيبُ الباقين على حاله.
   */
  const roster = useMemo(() => {
    const mine = students.filter((s) => s.is_active && circle && s.circle_id === circle.id);
    const absent = (st: Student) => index.get(dayKey(st.id, day))?.attendance === "absent";
    return [...mine].sort((a, b) => Number(absent(a)) - Number(absent(b)));
  }, [students, circle, index, day]);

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

        <span className="shrink-0 ps-1 text-[11px] text-q-faint">
          <span className="mark">{num(marked)}</span>/<span className="mark">{num(roster.length)}</span>
        </span>

        {/* رسالةُ اليوم للمجموعة — تُجهَّز وتُقرأ قبل أن تُرسل */}
        <button onClick={() => setReport(true)} aria-label="رسالة اليوم" className={qStep}>
          <svg
            viewBox="0 0 24 24"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20.5 3.5 10 14M20.5 3.5l-6.5 17-3.5-6.5L4 10.5z" />
          </svg>
        </button>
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
      <AddRow
        placeholder="اسم طالبٍ جديد"
        onAdd={async (name) => {
          await save("hal_students", {
            circle_id: circle.id,
            name,
            is_active: true,
            sort_order: roster.length,
          });
          onChanged();
        }}
      />

      {report && circle && (
        <DayMessage
          circle={circle}
          teachers={teachers}
          students={roster}
          index={index}
          day={day}
          onClose={() => setReport(false)}
        />
      )}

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
 * رسالةُ اليوم لمجموعة الحلقة.
 *
 * واتساب لا يأذن لبرنامجٍ أن يكتب في مجموعةٍ بعينها، فأقربُ ما
 * إلى «أرسِلها إلى المجموعة»: تُنسخ الرسالة وتُفتح المجموعةُ
 * نفسُها في نقرةٍ واحدة، فلا يبقى إلّا اللصق. ومن لم يضع رابط
 * مجموعته عُرض عليه الاختيارُ من واتساب.
 */
function DayMessage({
  circle,
  teachers,
  students,
  index,
  day,
  onClose,
}: {
  circle: Circle;
  teachers: string;
  students: Student[];
  index: Map<string, Day>;
  day: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const text = useMemo(() => {
    const mine = new Map<string, Day>();
    for (const s of students) {
      const d = index.get(dayKey(s.id, day));
      if (d) mine.set(s.id, d);
    }
    return dayReport({ circle: circle.name, teachers, students, days: mine, day });
  }, [circle.name, teachers, students, index, day]);

  const copy = () => {
    try {
      void navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 4000);
    } catch {
      /* مُنع النسخ */
    }
  };

  /** النسخُ ثمّ الفتح في اللمسة نفسِها، فلا يُحجب الفتحُ ولا يفوت النسخ */
  const toGroup = () => {
    copy();
    window.open(circle.group_link ?? "", "_blank", "noopener");
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        /* أُلغيت المشاركة */
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={<h2 className="text-sm font-semibold">رسالة اليوم</h2>}
      footer={
        <div className="flex flex-wrap items-center gap-2">
          {circle.group_link ? (
            <button
              onClick={toGroup}
              className="rounded-xl bg-q-ok px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-85"
            >
              انسخ وافتح المجموعة
            </button>
          ) : (
            <button
              onClick={() => void share()}
              className="rounded-xl bg-q-ok px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-85"
            >
              أرسِل
            </button>
          )}

          <button onClick={copy} className={qGhost}>
            {copied ? "نُسخت" : "انسخ"}
          </button>

          {circle.group_link && (
            <button onClick={() => void share()} className={`${qGhost} ms-auto`}>
              واتساب آخر
            </button>
          )}
        </div>
      }
    >
      {/* النصُّ بخطّ النظام لا بخطّ الآلة: هو رسالةٌ تُقرأ */}
      <div className="whitespace-pre-wrap rounded-xl bg-q-raised p-3 text-xs leading-relaxed text-q-text">
        {text}
      </div>
      <p className="text-[11px] leading-relaxed text-q-faint">
        {circle.group_link
          ? copied
            ? "نُسخت الرسالة — الصقها في المجموعة."
            : "تُنسخ الرسالة وتُفتح المجموعةُ معًا، فلا يبقى إلّا اللصق. وواتساب لا يأذن لبرنامجٍ أن يكتب في مجموعةٍ بعينها."
          : "ضع رابط مجموعة الحلقة في الإعدادات ليفتحها هذا الزرّ مباشرةً. وحتى ذلك يفتح «أرسِل» واتساب ومعه الرسالة لتختار المجموعة."}
      </p>
    </Modal>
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
  /** الجانبُ المفتوح اليوم — واحدٌ لا اثنان */
  const [open, setOpen] = useState<Track | null>(null);
  /** لوحُ الغد مفتوح، وفيه جانبُه المفتوح */
  const [morrow, setMorrow] = useState(false);
  const [morrowTrack, setMorrowTrack] = useState<Track | null>(null);
  /** نجومٌ نُقرت قبل أن يُكتب الوِرد — تُحفظ معه متى كُتب */
  const [pending, setPending] = useState<number | null>(null);

  const card = useRef<HTMLElement>(null);

  const attendance = record?.attendance ?? null;
  const kind = record?.kind ?? null;
  const recites = attendance !== null && RECITES.includes(attendance);

  /**
   * ما فُتح يُطوى بالضغط في أيّ مكانٍ خارج الصفّ.
   *
   * فلا تبقى حقولٌ منسدلةٌ في خلفيّة الشاشة لطالبٍ فُرغ منه،
   * ولا يُحتاج إلى زرٍّ يُغلقها.
   */
  useEffect(() => {
    if (!open && !morrow) return;

    const outside = (e: PointerEvent) => {
      if (card.current && !card.current.contains(e.target as Node)) {
        setOpen(null);
        setMorrow(false);
      }
    };

    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, morrow]);

  /**
   * ما سمّعه آخرَ مرّةٍ في هذا الجانب — يُعرض بجانب اسمه في
   * اللوح، فيعرف المعلّم من أين يُكمل بلا أن يفتح سجلًّا.
   */
  const lastText = (track: Track, before: string) => {
    const d = lastSession(days, student.id, track, before);
    if (d) {
      const r = readRange(d, track);
      return `${relDay(d.day)}: ${fmtRange(r.from, r.to)}`;
    }
    if (track === "mem" && student.reached_s && student.reached_a) {
      return `عند التحاقه: ${fmtSpot({ s: student.reached_s, a: student.reached_a })}`;
    }
    return null;
  };

  const put = async (values: Record<string, unknown>, target = day) => {
    setBusy(true);
    try {
      await putDay(student.id, target, values);
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  /**
   * المدى يُحفظ، ونوعُ الدرس يتبعه: ما كُتب فيه مدًى فهو جانبٌ
   * قائم، وما فُرّغ رُفع. فلا يُسجَّل جانبٌ بمجرّد فتح خانته.
   *
   * وإن لم يبقَ في اليوم تسميعٌ أصلًا ذهب معه تقديرُه وملاحظتُه:
   * فهما وصفٌ لتسميعٍ كان، ولا يبقى وصفٌ لمعدوم.
   */
  const setRange = (track: Track, assigned: boolean, target: string) => (r: Range) => {
    if (assigned) {
      void put(rangeValues(track, true, r), target);
      return;
    }

    const other = track === "mem" ? "rev" : "mem";
    const emptied = !valid(r.from) && !valid(readRange(record, other).from);

    void put(
      {
        ...rangeValues(track, false, r),
        kind: withTrack(kind, track, valid(r.from)),
        ...(emptied ? { stars: null, notes: null } : {}),
        /** ما نُقر من النجوم قبل الوِرد يُحفظ معه الآن */
        ...(!emptied && pending !== null ? { stars: pending } : {}),
      },
      target,
    );
    setPending(null);
  };

  /**
   * النجومُ تُنقر متى شاء، ولا تُحفظ حتى يُكتب الوِرد.
   *
   * فهي وصفُ تسميعٍ وقع — ولو حُفظت وحدها لبقي في السجلّ تقديرٌ
   * لما لم يُسمَّع. فتُمسك هنا حتى يُكتب المدى فتُحفظ معه.
   */
  const rate = (n: number | null) => {
    if (recited) void put({ stars: n });
    else setPending(n);
  };

  /** لا تقديرَ لما لم يُسمَّع: النجومُ وصفُ تسميعٍ وقع */
  const recited = valid(readRange(record, "mem").from) || valid(readRange(record, "rev").from);

  const asg = { mem: readRange(record, "mem", true), rev: readRange(record, "rev", true) };
  const hasAssignment = valid(asg.mem.from) || valid(asg.rev.from);

  return (
    <article ref={card} className="rounded-2xl border border-q-line bg-q-surface px-4 py-3 shadow-q-sm">
      {/*
       * الاسمُ في سطره وحده: لا يُزاحمه زرٌّ فيُقتطع، ولا يُفتح
       * بلمسةٍ عابرةٍ وأنت تُحضّر. وتفصيلُه خلف النقاط الثلاث.
       */}
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-sm font-bold">{student.name}</span>

        <button
          onClick={onOpen}
          aria-label={`تفاصيل ${student.name}`}
          className="shrink-0 rounded-lg px-3 py-1.5 text-lg leading-none text-q-faint transition-colors hover:bg-q-raised hover:text-q-brand"
        >
          ⋮
        </button>
      </div>

      {/* الأربعةُ لا تُعرض إلّا قبل التسجيل أو حين يُراد التبديل */}
      {!attendance && (
        <div className="mt-2 flex max-w-md gap-1.5">
          {ATTENDANCE_ORDER.map((a) => {
            const on = attendance === a;
            return (
              <button
                key={a}
                disabled={busy}
                onClick={() => void put({ attendance: on ? null : a })}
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

      {/*
       * سطرُ العمل: الحضورُ في أوّله ثمّ جانباه ثمّ الغد.
       * والحضورُ وحده مصمتُ اللون — فالعينُ تقع عليه أوّلًا،
       * والجانبان خفيفان لا يُزاحمانه ولا يُشبهانه.
       */}
      {attendance && (
        <div className="mt-2 flex items-center gap-1.5 border-t border-q-line pt-2">
          {/* ضغطةٌ ثانيةٌ تمحو التأشير، فتعود الأربعةُ من نفسها */}
          <button
            disabled={busy}
            onClick={() => void put({ attendance: null })}
            aria-label={`امحُ ${ATTENDANCE[attendance]}`}
            className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-85"
            style={{ backgroundColor: ATTENDANCE_TONE[attendance] }}
          >
            {ATTENDANCE[attendance]}
          </button>

          {recites &&
            (["mem", "rev"] as Track[]).map((t) => (
              <Chip
                key={t}
                label={TRACK_LABEL[t]}
                icon={t === "mem" ? ICON.mem : ICON.rev}
                done={hasTrack(kind, t)}
                open={open === t}
                onClick={() => {
                  setOpen(open === t ? null : t);
                  setMorrow(false);
                }}
              />
            ))}

          {recites && (
            <Chip
              className="ms-auto"
              label="الغد"
              icon={ICON.morrow}
              done={hasAssignment}
              open={morrow}
              onClick={() => {
                setMorrow(!morrow);
                setOpen(null);
              }}
            />
          )}
        </div>
      )}

      {/* الجانبُ المفتوح وحده يُدوَّن، وما طُوي لا يشغل مكانًا */}
      {recites && open && (
        <TrackPanel
          key={`${open}-${day}`}
          track={open}
          value={readRange(record, open)}
          assigned={asg[open]}
          last={lastText(open, day)}
          stars={record?.stars ?? pending}
          note={record?.notes ?? null}
          onStars={rate}
          onNote={(v) => void put({ notes: v })}
          onChange={setRange(open, false, day)}
          onDone={() => setOpen(null)}
          onDrop={() => {
            setRange(open, false, day)(EMPTY);
            setOpen(null);
          }}
        />
      )}

      {/* الغد: جانباه كجانبَي اليوم، يُكتب فيهما ما يُستعدّ له */}
      {recites && morrow && (
        <div className="mt-3 flex flex-col gap-2 rounded-lg bg-q-raised/50 p-3">
          <div className="flex items-center justify-center gap-1.5">
            <span className="me-1 text-[11px] text-q-dim">
              واجب الغد · <span className="mark">{fmtDay(addDays(day, 1))}</span>
            </span>
            {(["mem", "rev"] as Track[]).map((t) => (
              <Chip
                key={t}
                label={TRACK_LABEL[t]}
                icon={t === "mem" ? ICON.mem : ICON.rev}
                done={valid(readRange(tomorrow, t, true).from)}
                open={morrowTrack === t}
                onClick={() => setMorrowTrack(morrowTrack === t ? null : t)}
              />
            ))}
          </div>

          {morrowTrack && (
            <RangeField
              key={`${morrowTrack}-${rangeKey(readRange(tomorrow, morrowTrack, true))}`}
              compact
              label={TRACK_LABEL[morrowTrack]}
              value={readRange(tomorrow, morrowTrack, true)}
              last={lastText(morrowTrack, addDays(day, 1))}
              onChange={setRange(morrowTrack, true, addDays(day, 1))}
            />
          )}
        </div>
      )}
    </article>
  );
}

/** مسارات الأيقونات في مربّع 24×24 */
const ICON = {
  mem: "M5 4.5h6a2.5 2.5 0 0 1 2.5 2.5v12A2 2 0 0 0 11.5 17H5zM19 4.5h-6A2.5 2.5 0 0 0 10.5 7v12A2 2 0 0 1 12.5 17H19z",
  rev: "M20 11.5a8 8 0 1 1-2.6-5.4M20 4v4.5h-4.5",
  morrow: "M7 3.5v3M17 3.5v3M4 9h16M4 7.5h16V20H4zM12 12.5h4",
};

/**
 * رقاقةُ جانب: أيقونةٌ واسم.
 *
 * ولا تُصمَت بلون: الحضورُ وحده مصمتٌ في السطر، فلو صُمتت معه
 * لتشابها وتكرّرا في العين. فإن دُوّن فيها جاءها صحٌّ أخضر،
 * وإن فُتحت غمقت أرضيّتها — حالتان تُريان بلا لونٍ ثالث.
 */
function Chip({
  label,
  icon,
  done,
  open,
  onClick,
  className = "",
}: {
  label: string;
  icon: string;
  done: boolean;
  open: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={
        "flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors " +
        (open ? "border-q-line bg-q-raised " : "border-q-line bg-q-surface hover:bg-q-raised ") +
        (done ? "font-semibold text-q-text " : "text-q-dim ") +
        className
      }
    >
      <svg
        viewBox="0 0 24 24"
        className="size-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={icon} />
      </svg>
      {label}
      {done && <span style={{ color: "var(--q-ok)" }}>✓</span>}
    </button>
  );
}

/**
 * لوحُ الجانب المفتوح.
 *
 * واحدٌ يُفتح والآخر يُطوى، وما دُوّن عليه صحٌّ في رقاقته. وفيه
 * المدى، ونجومُه، وملاحظةٌ إن كانت، و«صح» يطويه، وسلّةٌ تمحوه.
 */
function TrackPanel({
  track,
  value,
  last,
  assigned,
  stars,
  note,
  onStars,
  onNote,
  onChange,
  onDone,
  onDrop,
}: {
  track: Track;
  value: Range;
  last: string | null;
  assigned: Range;
  stars: number | null;
  note: string | null;
  onStars: (n: number | null) => void;
  onNote: (v: string | null) => void;
  onChange: (next: Range) => void;
  onDone: () => void;
  onDrop: () => void;
}) {
  const done = valid(value.from);
  const [writing, setWriting] = useState(Boolean(note));

  return (
    <div className="mt-3 flex flex-col gap-3 rounded-lg bg-q-raised/50 p-3">
      <RangeField
        key={rangeKey(value)}
        label={TRACK_LABEL[track]}
        value={value}
        last={last}
        onChange={onChange}
      />

      {valid(assigned.from) && !done && (
        <button
          onClick={() => onChange(assigned)}
          className="self-start rounded-lg bg-q-raised px-3 py-1.5 text-xs font-medium text-q-dim transition-colors hover:text-q-text"
        >
          كما طُلب: {fmtRange(assigned.from, assigned.to)}
        </button>
      )}

      <Stars value={stars} onPick={onStars} />

      {writing && (
        <input
          autoFocus={!note}
          key={`note-${note ?? ""}`}
          defaultValue={note ?? ""}
          onBlur={(e) => {
            const v = e.target.value.trim();
            if (v === (note ?? "").trim()) return;
            onNote(v || null);
          }}
          placeholder="ملاحظة"
          spellCheck={false}
          className={`${qField} py-2 text-xs`}
        />
      )}

      <div className="flex items-center gap-2">
        <button
          onClick={onDone}
          aria-label="تمّ"
          className="rounded-lg bg-q-ok px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-85"
        >
          ✓
        </button>

        {/* الملاحظةُ اختياريّة، فلا تشغل حقلًا حتى تُطلب */}
        <button
          onClick={() => setWriting((v) => !v)}
          aria-label="ملاحظة"
          className={
            "rounded-lg border px-3 py-2 transition-colors " +
            (note || writing
              ? "border-q-line bg-q-raised text-q-text"
              : "border-q-line text-q-faint hover:text-q-text")
          }
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 20.5V17L15 6l3.5 3.5L7.5 20.5zM14 7.2l3 3" />
          </svg>
        </button>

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

/** خمسُ نجوم: تُقرأ بلمحةٍ وتُكتب بلمسة، وتُمحى بنقر النجمة نفسِها */
function Stars({ value, onPick }: { value: number | null; onPick: (n: number | null) => void }) {
  return (
    <div className="flex items-center justify-center gap-1 py-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const on = (value ?? 0) >= n;
        return (
          <button
            key={n}
            onClick={() => onPick(value === n ? null : n)}
            aria-label={`${n} من 5`}
            className="px-1 text-3xl leading-none transition-colors"
            style={{ color: on ? "var(--q-accent)" : "var(--q-line)" }}
          >
            ★
          </button>
        );
      })}
    </div>
  );
}
