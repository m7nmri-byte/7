"use client";

import { useEffect, useMemo, useState } from "react";
import type { Day, Plan, Student } from "../types";
import { ATTENDANCE, ATTENDANCE_TONE, KIND, RATING, RATING_TONE } from "../types";
import { addPlan, fetchStudentDays } from "../db";
import { attendanceRate, fmtDay, num, pct, relDay, streak, tally } from "../format";
import { countAyahs, fmtRange, fmtSpot, valid } from "../quran";
import { readRange } from "../range";
import { Modal } from "../Modal";
import { Empty, Loading, qField, qGhost, qOption, qPrimary } from "../ui";

type Tab = "record" | "plan";

export function StudentSheet({
  student,
  plans,
  onClose,
  onEdit,
  onChanged,
}: {
  student: Student;
  plans: Plan[];
  onClose: () => void;
  onEdit: () => void;
  onChanged: () => void;
}) {
  const [tab, setTab] = useState<Tab>("record");
  const [days, setDays] = useState<Day[] | null>(null);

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

  return (
    <Modal
      open
      onClose={onClose}
      title={
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="truncate text-sm font-bold">{student.name}</h2>
          <span className="truncate text-[11px] text-q-faint">
            {student.phone && <span className="mark">{student.phone}</span>}
            {student.guardian_name && ` · وليّه ${student.guardian_name}`}
          </span>
        </div>
      }
      footer={
        <button onClick={onEdit} className={qGhost}>
          عدّل بياناته
        </button>
      }
    >
      <div className="flex gap-1 rounded-xl border border-q-line bg-q-raised/50 p-1">
        {(
          [
            ["record", "السجلّ"],
            ["plan", `الخطّة${mine.length ? ` (${num(mine.length)})` : ""}`],
          ] as [Tab, string][]
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={
              "flex-1 rounded-lg px-3 py-1.5 text-xs transition-colors " +
              (tab === k ? "bg-q-surface font-semibold text-q-brand shadow-q-sm" : "text-q-dim")
            }
          >
            {label}
          </button>
        ))}
      </div>

      {(student.mastered || student.last_test || student.reached_s) && (
        <div className="flex flex-col gap-1.5 rounded-xl bg-q-raised p-3 text-[11px] leading-relaxed">
          {student.reached_s && student.reached_a && (
            <span>
              <span className="text-q-faint">وصل حفظه </span>
              {fmtSpot({ s: student.reached_s, a: student.reached_a })}
              <span className="text-q-faint"> — عند التحاقه</span>
            </span>
          )}
          {student.mastered && (
            <span>
              <span className="text-q-faint">الحفظ المتقن </span>
              {student.mastered}
            </span>
          )}
          {student.last_test && (
            <span>
              <span className="text-q-faint">آخر اختبار </span>
              {student.last_test}
              {student.last_test_on && (
                <span className="mark text-q-faint"> · {fmtDay(student.last_test_on)}</span>
              )}
            </span>
          )}
        </div>
      )}

      {tab === "record" ? (
        days === null ? (
          <Loading />
        ) : (
          <Record days={days} />
        )
      ) : (
        <PlanLog student={student} plans={mine} onChanged={onChanged} />
      )}
    </Modal>
  );
}

function Record({ days }: { days: Day[] }) {
  const sum = tally(days, days.length);
  const rate = attendanceRate(days);
  const run = streak(days);

  /** قدرُ ما حُفظ: آياتُ كل يومٍ مجموعة */
  const ayahs = days.reduce((n, d) => {
    const r = readRange(d, "mem");
    return n + countAyahs(r.from, r.to);
  }, 0);

  if (days.length === 0) {
    return <Empty title="لا سجلّ بعد" hint="يبدأ سجلّه من أوّل يومٍ تُحضّره فيه" />;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Fig label="نسبة الحضور" value={rate === null ? "—" : pct(rate)} />
        <Fig label="أيام حضر" value={num(sum.present + sum.late)} />
        <Fig label="متّصلة" value={num(run)} />
        <Fig label="آية حُفظت" value={num(ayahs)} />
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
        {(["present", "late", "excused", "absent"] as const).map((a) => (
          <span key={a} className="flex items-baseline gap-1.5" style={{ color: ATTENDANCE_TONE[a] }}>
            {ATTENDANCE[a]} <span className="mark">{num(sum[a])}</span>
          </span>
        ))}
      </div>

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

              {d.rating && (
                <span
                  className="shrink-0 text-[10px] font-medium"
                  style={{ color: RATING_TONE[d.rating] }}
                >
                  {RATING[d.rating]}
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
    </div>
  );
}

function Fig({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl bg-q-raised px-3 py-2">
      <span className="mark text-sm font-bold tabular-nums">{value}</span>
      <span className="text-[10px] text-q-dim">{label}</span>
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
      <p className="text-[11px] leading-relaxed text-q-faint">
        خطّةٌ تُكتب بخطّ يدك، لا تنعكس على التحضير ولا على الاقتراح. وكلُّ حفظٍ يُبقي ما
        قبله، فتبقى الخطط سجلًّا يُعرف منه ما كان ومتى تبدّل.
      </p>

      <textarea
        rows={6}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="خطّة الطالب…"
        spellCheck={false}
        className={`${qField} resize-y text-sm`}
      />

      <div className="flex items-center gap-2">
        <button onClick={() => void commit()} disabled={busy || !changed || !body.trim()} className={qPrimary}>
          {busy ? "…" : current ? "احفظ نسخةً جديدة" : "احفظ الخطّة"}
        </button>
        {changed && current && (
          <button onClick={() => setBody(current.body)} className={qOption(false)}>
            تراجع
          </button>
        )}
      </div>

      {plans.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-q-line pt-3">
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
