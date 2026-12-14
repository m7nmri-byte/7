"use client";

import { useEffect, useMemo, useState } from "react";
import type { Circle, Day, Plan, Student } from "../types";
import { ATTENDANCE, ATTENDANCE_ORDER, ATTENDANCE_TONE, KIND } from "../types";
import { addPlan, fetchStudentDays, patch, remove } from "../db";
import { attendanceRate, fmtDay, lastRecited, num, pct, relDay, tally } from "../format";
import { fmtRange, valid } from "../quran";
import { readRange } from "../range";
import { SpotField } from "../SpotField";
import { Modal } from "../Modal";
import { Empty, Loading, qDanger, qField, qOption, qQuiet } from "../ui";

/**
 * صفحةُ الطالب — واحدةٌ لا اثنتان.
 *
 * كانت ورقةٌ تعرض وسجلٌّ يُقرأ، ثمّ «عدّل بياناته» يُغلقها ويفتح
 * استمارةً أخرى لتُكتب فيها البيانات نفسها. فجُمعتا: كلُّ ما
 * يخصّ الطالب هنا، يُحرَّر في مكانه ويُحفظ عند مغادرة الحقل —
 * كما تُحفظ صفوفُ اليوم بالنقر، بلا زرٍّ يُنتظر.
 *
 * والأصل اسمٌ وحده: ما عداه مطويٌّ تحت «تفصيل»، كلُّه اختياريّ.
 */
export function StudentSheet({
  student,
  circles,
  plans,
  onClose,
  onChanged,
}: {
  student: Student;
  circles: Circle[];
  plans: Plan[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const [days, setDays] = useState<Day[] | null>(null);
  const [more, setMore] = useState(false);
  /** لوحٌ واحد يُفتح: السجلّ أو الخطّة */
  const [panel, setPanel] = useState<"record" | "plan" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** سجلّ الطالب كلّه يُجلب عند فتحه، لا مع كل تحضير */
  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const rows = await fetchStudentDays(student.id);
        if (alive) setDays(rows);
      } catch {
        if (alive) setDays([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [student.id]);

  const mine = useMemo(() => plans.filter((p) => p.student_id === student.id), [plans, student.id]);

  /** حفظٌ عند مغادرة الحقل — والجوال المكرّر يُقال صريحًا */
  const put = async (values: Record<string, unknown>) => {
    setError(null);
    try {
      await patch("hal_students", student.id, values);
      onChanged();
    } catch (e) {
      const m = e instanceof Error ? e.message : "تعذّر الحفظ";
      setError(m.includes("duplicate") || m.includes("unique") ? "هذا الجوال مسجَّلٌ لطالبٍ آخر" : m);
    }
  };

  const drop = async () => {
    await remove("hal_students", student.id);
    onChanged();
    onClose();
  };

  const text = (field: keyof Student) => ({
    defaultValue: (student[field] as string | null) ?? "",
    onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const v = e.target.value.trim();
      if (v === ((student[field] as string | null) ?? "").trim()) return;
      void put({ [field]: v || null });
    },
    spellCheck: false,
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="flex items-baseline gap-2 truncate text-sm font-bold">
            {student.name}
            {student.code !== null && (
              <span className="mark shrink-0 text-[11px] font-normal text-q-faint">#{student.code}</span>
            )}
          </h2>
          <span className="truncate text-[11px] text-q-faint">
            {student.phone && <span className="mark">{student.phone}</span>}
            {student.guardian_name && ` · وليّه ${student.guardian_name}`}
            {!student.is_active && <span className="text-q-danger"> · موقوف</span>}
          </span>
        </div>
      }
    >
      {error && <p className="rounded-lg bg-q-danger/10 px-3 py-2 text-xs text-q-danger">{error}</p>}

      {days === null ? (
        <Loading />
      ) : (
        <>
          <Brief days={days} plan={mine[0]?.body ?? null} />

          {/* لوحان: السجلّ في أوّل السطر والخطّة في آخره */}
          <div className="flex items-center gap-2">
            <Panel
              on={panel === "record"}
              onClick={() => setPanel(panel === "record" ? null : "record")}
              label="الحفظ والمراجعة"
              icon="M5 4.5h6a2.5 2.5 0 0 1 2.5 2.5v12A2 2 0 0 0 11.5 17H5zM19 4.5h-6A2.5 2.5 0 0 0 10.5 7v12A2 2 0 0 1 12.5 17H19z"
            />
            <Panel
              className="ms-auto"
              on={panel === "plan"}
              onClick={() => setPanel(panel === "plan" ? null : "plan")}
              label={`الخطّة${mine.length ? ` · ${num(mine.length)}` : ""}`}
              icon="M7 3.5h7l4 4v13H7zM14 3.5v4h4M10 12h5M10 15.5h5"
            />
          </div>

          {panel === "record" && <Record days={days} />}
          {panel === "plan" && <PlanLog student={student} plans={mine} onChanged={onChanged} />}
        </>
      )}

      <div className="border-t border-q-line pt-3">
        <button
          onClick={() => setMore((v) => !v)}
          className="text-[11px] text-q-faint transition-colors hover:text-q-brand"
        >
          {more ? "أخفِ" : "تفصيل وتعديل"}
        </button>
      </div>

      {more && (
        <div className="flex flex-col gap-3">
          {/* الاسمُ حقلٌ بيّنٌ لا عنوانٌ يُنقر: كان في الترويسة بلا حدٍّ فلا يُعرف أنّه يُحرَّر */}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-q-dim">اسم الطالب</span>
            <input {...text("name")} className={`${qField} text-sm font-semibold`} />
          </label>

          {circles.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {circles.map((c) => (
                <button
                  key={c.id}
                  onClick={() => c.id !== student.circle_id && void put({ circle_id: c.id })}
                  className={qOption(student.circle_id === c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-q-dim">جوال الطالب</span>
              <input {...text("phone")} dir="ltr" inputMode="tel" className={`${qField} mark`} />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-q-dim">تاريخ الالتحاق</span>
              <input
                type="date"
                defaultValue={student.joined_on ?? ""}
                onBlur={(e) => e.target.value !== student.joined_on && void put({ joined_on: e.target.value || null })}
                className={`${qField} mark`}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-q-dim">وليّ الأمر</span>
              <input {...text("guardian_name")} className={qField} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-q-dim">جواله</span>
              <input {...text("guardian_phone")} dir="ltr" inputMode="tel" className={`${qField} mark`} />
            </label>
          </div>

          <SpotField
            key={`${student.reached_s ?? 0}-${student.reached_a ?? 0}`}
            label="أين وصل حفظه"
            value={
              student.reached_s && student.reached_a ? { s: student.reached_s, a: student.reached_a } : null
            }
            onChange={(p) => void put({ reached_s: p?.s ?? null, reached_a: p?.a ?? null })}
          />
          <p className="-mt-1 text-[10px] leading-relaxed text-q-faint">
            لمن التحق وقد حفظ من قبل — يُبنى عليه اقتراحُ أوّل يوم، ثمّ يتولّى السجلّ.
          </p>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-q-dim">الحفظ المتقن السابق</span>
            <input
              {...text("mastered")}
              placeholder="جزء عمّ · ثلاثة أجزاء · النصف الأخير"
              className={qField}
            />
          </label>

          <div className="grid grid-cols-[1fr_auto] gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-q-dim">آخر اختبار</span>
              <input {...text("last_test")} placeholder="جزء عمّ — ممتاز" className={qField} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-q-dim">متى</span>
              <input
                type="date"
                defaultValue={student.last_test_on ?? ""}
                onBlur={(e) =>
                  e.target.value !== (student.last_test_on ?? "") &&
                  void put({ last_test_on: e.target.value || null })
                }
                className={`${qField} mark`}
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-q-dim">ملاحظات</span>
            <textarea {...text("notes")} rows={2} className={`${qField} resize-y text-xs`} />
          </label>

          <div className="flex flex-wrap items-center gap-2 border-t border-q-line pt-3">
            <button
              onClick={() => void put({ is_active: !student.is_active })}
              className={qOption(!student.is_active)}
            >
              موقوف — يُرفع من التحضير
            </button>

            {confirming ? (
              <div className="flex flex-1 items-center justify-end gap-2">
                <span className="text-[11px] text-q-dim">يُحذف الطالب وسجلّه كلّه.</span>
                <button onClick={() => void drop()} className={qDanger}>
                  احذف
                </button>
                <button onClick={() => setConfirming(false)} className={qQuiet}>
                  لا
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirming(true)}
                className="ms-auto text-[11px] text-q-faint transition-colors hover:text-q-danger"
              >
                احذف الطالب
              </button>
            )}
          </div>
        </div>
      )}

    </Modal>
  );
}

/**
 * لمحةٌ تكفي: كم حضر وكم غاب، وآخرُ ما سمّع متى وما هو، وخطّتُه
 * الحاليّة تحتها. وما وراء ذلك خلف لوحَي «الحفظ والمراجعة»
 * و«الخطّة» — فمن فتح صفحةَ طالبٍ أراد أن يعرف حالَه، لا أن
 * يقرأ سجلَّ سنة.
 */
function Brief({ days, plan }: { days: Day[]; plan: string | null }) {
  const sum = tally(days, days.length);
  const rate = attendanceRate(days);
  const last = lastRecited(days);
  const mem = readRange(last, "mem");
  const rev = readRange(last, "rev");

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-q-raised p-3">
      {/* الخطّةُ أوّلًا: هي ما يُعمل عليه، ثمّ حضورُه، ثمّ آخرُ ما سمّع */}
      {plan && (
        <div className="text-xs leading-relaxed">
          <span className="text-q-faint">الخطّة </span>
          <span className="line-clamp-3 whitespace-pre-wrap">{plan}</span>
        </div>
      )}

      <div
        className={
          "flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs " +
          (plan ? "border-t border-q-line pt-2" : "")
        }
      >
        {rate !== null && (
          <span className="font-bold">
            الحضور <span className="mark">{pct(rate)}</span>
          </span>
        )}
        {ATTENDANCE_ORDER.map((a) => (
          <span key={a} style={{ color: ATTENDANCE_TONE[a] }}>
            {ATTENDANCE[a]} <span className="mark">{num(sum[a])}</span>
          </span>
        ))}
      </div>

      <div className="border-t border-q-line pt-2 text-xs leading-relaxed">
        {last ? (
          <>
            <span className="text-q-faint">آخر تسميع </span>
            <span className="mark">{fmtDay(last.day)}</span>
            {valid(mem.from) && (
              <>
                <span className="text-q-faint"> · حفظ </span>
                {fmtRange(mem.from, mem.to)}
              </>
            )}
            {valid(rev.from) && (
              <>
                <span className="text-q-faint"> · مراجعة </span>
                {fmtRange(rev.from, rev.to)}
              </>
            )}
          </>
        ) : (
          <span className="text-q-faint">لم يُسمِّع بعد</span>
        )}
      </div>
    </div>
  );
}

/** لوحٌ يُفتح بأيقونته: السجلّ في أوّل السطر والخطّة في آخره */
function Panel({
  on,
  onClick,
  label,
  icon,
  className = "",
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  /** مسار SVG في مربّع 24×24 */
  icon: string;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={
        `flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
          on
            ? "border-q-brand bg-q-brand text-white"
            : "border-q-line bg-q-surface text-q-dim hover:bg-q-raised"
        } ${className}`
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
    </button>
  );
}

/** السجلّ يومًا يومًا — لا يُفتح إلّا بطلب */
function Record({ days }: { days: Day[] }) {
  if (days.length === 0) {
    return <Empty title="لا سجلّ بعد" hint="يبدأ سجلّه من أوّل يومٍ تُحضّره فيه" />;
  }

  return (
    <div className="flex flex-col divide-y divide-q-line">
      {days.map((d) => {
        const mem = readRange(d, "mem");
        const rev = readRange(d, "rev");
        return (
          <div key={d.id} className="flex items-start gap-3 py-2.5">
            <span className="mark w-24 shrink-0 text-[11px] text-q-faint">{fmtDay(d.day)}</span>

            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              {valid(mem.from) && (
                <span className="text-xs">
                  <span className="text-q-faint">حفظ </span>
                  {fmtRange(mem.from, mem.to)}
                </span>
              )}
              {valid(rev.from) && (
                <span className="text-xs">
                  <span className="text-q-faint">مراجعة </span>
                  {fmtRange(rev.from, rev.to)}
                </span>
              )}
              {!valid(mem.from) && !valid(rev.from) && (
                <span className="text-xs text-q-faint">
                  {d.kind ? `${KIND[d.kind]} — بلا تسجيل` : "بلا تسجيل"}
                </span>
              )}
              {d.notes && <span className="text-[10px] text-q-faint">{d.notes}</span>}
            </span>

            {d.stars && (
              <span className="shrink-0 text-[11px]" style={{ color: "var(--q-accent)" }} title={`${d.stars} من 5`}>
                {"★".repeat(d.stars)}
              </span>
            )}

            {d.attendance && (
              <span
                className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium"
                style={{
                  color: ATTENDANCE_TONE[d.attendance],
                  backgroundColor: `color-mix(in oklab, ${ATTENDANCE_TONE[d.attendance]} 12%, transparent)`,
                }}
              >
                {ATTENDANCE[d.attendance]}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * الخطّة سجلٌّ لا حالة.
 *
 * كلُّ حفظٍ صفٌّ جديد لا تعديلٌ لما قبله، فيبقى متى كُتبت وما
 * كانت عليه. ولا تنعكس على شيء في النظام — لا على التحضير ولا
 * على الاقتراح — فهي عهدُ المعلّم مع طالبه لا قيدٌ في برنامج.
 */
function PlanLog({
  student,
  plans,
  onChanged,
}: {
  student: Student;
  plans: Plan[];
  onChanged: () => void;
}) {
  const current = plans[0] ?? null;
  const [body, setBody] = useState(current?.body ?? "");
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const changed = body.trim() !== (current?.body ?? "").trim();

  const commit = async () => {
    if (!body.trim() || !changed) return;
    setBusy(true);
    try {
      await addPlan(student.id, body.trim());
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <span className="text-xs font-semibold text-q-dim">الخطّة</span>
      <p className="text-[11px] leading-relaxed text-q-faint">
        خطّةٌ تُكتب بخطّ يدك، لا تنعكس على التحضير ولا على الاقتراح. وكلُّ حفظٍ يُبقي ما
        قبله، فتبقى الخطط سجلًّا يُعرف منه ما كان ومتى تبدّل.
      </p>

      <textarea
        rows={4}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="خطّة الطالب…"
        spellCheck={false}
        className={`${qField} resize-y text-sm`}
      />

      {changed && body.trim() && (
        <div className="flex items-center gap-2">
          <button
            onClick={() => void commit()}
            disabled={busy}
            className="rounded-xl bg-q-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-q-brand-deep disabled:opacity-40"
          >
            {busy ? "…" : current ? "احفظ نسخةً جديدة" : "احفظ الخطّة"}
          </button>
          {current && (
            <button onClick={() => setBody(current.body)} className={qOption(false)}>
              تراجع
            </button>
          )}
        </div>
      )}

      {plans.length > 0 && (
        <div className="flex flex-col gap-2">
          <button
            onClick={() => setShowAll((v) => !v)}
            className="self-start text-[11px] text-q-dim transition-colors hover:text-q-brand"
          >
            {showAll ? "أخفِ السجلّ" : `سجلّ الخطط · ${num(plans.length)}`}
          </button>

          {showAll &&
            plans.map((p, i) => (
              <div key={p.id} className="flex flex-col gap-1 rounded-xl bg-q-raised p-3">
                <span className="mark text-[10px] text-q-faint">
                  {fmtDay(p.created_at.slice(0, 10))} · {relDay(p.created_at.slice(0, 10))}
                  {i === 0 && <span className="text-q-brand"> — الحاليّة</span>}
                </span>
                <span className="whitespace-pre-wrap text-xs leading-relaxed text-q-dim">{p.body}</span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
