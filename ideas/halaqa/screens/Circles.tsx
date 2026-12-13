"use client";

import { useMemo, useState } from "react";
import type { Circle, CircleTeacher, Student, Teacher } from "../types";
import { patch, remove, save, setCircleTeachers } from "../db";
import { num } from "../format";
import { Card, Empty, qDanger, qField, qOption, qPrimary, qQuiet } from "../ui";

/**
 * الحلقات ومعلّموها.
 *
 * الحلقة قد يقوم عليها معلّمٌ أو معلّمان أو أكثر، والمعلّم قد
 * يكون في أكثر من حلقة — فالربط جدولٌ بينهما لا عمودٌ في أحدهما.
 */
export function Circles({
  circles,
  teachers,
  links,
  students,
  onChanged,
}: {
  circles: Circle[];
  teachers: Teacher[];
  links: CircleTeacher[];
  students: Student[];
  onChanged: () => void;
}) {
  const [circleName, setCircleName] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [teacherPhone, setTeacherPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);

  const countOf = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of students) {
      if (!s.is_active) continue;
      m.set(s.circle_id, (m.get(s.circle_id) ?? 0) + 1);
    }
    return m;
  }, [students]);

  const addCircle = async () => {
    const n = circleName.trim();
    if (!n) return;
    setBusy(true);
    try {
      await save("hal_circles", { name: n, sort_order: circles.length });
      setCircleName("");
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const addTeacher = async () => {
    const n = teacherName.trim();
    if (!n) return;
    setBusy(true);
    try {
      await save("hal_teachers", { name: n, phone: teacherPhone.trim() || null });
      setTeacherName("");
      setTeacherPhone("");
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const toggleTeacher = async (circleId: string, teacherId: string) => {
    const now = links.filter((l) => l.circle_id === circleId).map((l) => l.teacher_id);
    const next = now.includes(teacherId) ? now.filter((t) => t !== teacherId) : [...now, teacherId];
    await setCircleTeachers(circleId, next);
    onChanged();
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xs font-semibold text-q-dim">الحلقات</h3>
          <input
            value={circleName}
            onChange={(e) => setCircleName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void addCircle()}
            placeholder="اسم حلقةٍ جديدة"
            spellCheck={false}
            className={`${qField} ms-auto max-w-56`}
          />
          <button onClick={() => void addCircle()} disabled={busy || !circleName.trim()} className={qPrimary}>
            أضف
          </button>
        </div>

        {circles.length === 0 ? (
          <Empty title="لا حلقات" hint="أنشئ حلقتك الأولى" />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {circles.map((c) => {
              const mine = links.filter((l) => l.circle_id === c.id).map((l) => l.teacher_id);
              return (
                <Card key={c.id} className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      defaultValue={c.name}
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (!v || v === c.name) return;
                        void patch("hal_circles", c.id, { name: v }).then(onChanged);
                      }}
                      spellCheck={false}
                      className={`${qField} min-w-0 flex-1 py-2 text-sm font-bold`}
                    />
                    <span className="shrink-0 text-[11px] text-q-faint">
                      <span className="mark">{num(countOf.get(c.id) ?? 0)}</span> طالبًا
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] text-q-dim">معلّموها</span>
                    {teachers.length === 0 ? (
                      <span className="text-[11px] text-q-faint">لا معلّمين مسجَّلين بعد</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {teachers.map((t) => (
                          <button
                            key={t.id}
                            onClick={() => void toggleTeacher(c.id, t.id)}
                            className={qOption(mine.includes(t.id))}
                          >
                            {t.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {confirm === c.id ? (
                    <div className="flex items-center gap-2 border-t border-q-line pt-2">
                      <span className="flex-1 text-[11px] text-q-dim">تُحذف الحلقة وطلّابها وسجلّهم.</span>
                      <button
                        onClick={() => void remove("hal_circles", c.id).then(onChanged)}
                        className={qDanger}
                      >
                        احذف
                      </button>
                      <button onClick={() => setConfirm(null)} className={qQuiet}>
                        لا
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirm(c.id)}
                      className="self-start text-[10px] text-q-faint transition-colors hover:text-q-danger"
                    >
                      احذف الحلقة
                    </button>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3 border-t border-q-line pt-5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xs font-semibold text-q-dim">المعلّمون</h3>
          <input
            value={teacherName}
            onChange={(e) => setTeacherName(e.target.value)}
            placeholder="الاسم"
            spellCheck={false}
            className={`${qField} ms-auto max-w-44`}
          />
          <input
            value={teacherPhone}
            onChange={(e) => setTeacherPhone(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void addTeacher()}
            placeholder="الجوال"
            dir="ltr"
            inputMode="tel"
            className={`${qField} mark max-w-36`}
          />
          <button onClick={() => void addTeacher()} disabled={busy || !teacherName.trim()} className={qPrimary}>
            أضف
          </button>
        </div>

        {teachers.length === 0 ? (
          <Empty title="لا معلّمين" hint="أضف معلّمًا ثم اربطه بحلقةٍ أو أكثر" />
        ) : (
          <div className="flex flex-col divide-y divide-q-line rounded-2xl border border-q-line bg-q-surface px-4 shadow-q-sm">
            {teachers.map((t) => {
              const his = links.filter((l) => l.teacher_id === t.id).length;
              return (
                <div key={t.id} className="flex items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium">{t.name}</span>
                    {t.phone && <span className="mark block text-[10px] text-q-faint">{t.phone}</span>}
                  </span>
                  <span className="shrink-0 text-[10px] text-q-faint">
                    <span className="mark">{num(his)}</span> حلقة
                  </span>
                  <button
                    onClick={() => void remove("hal_teachers", t.id).then(onChanged)}
                    aria-label="احذف"
                    className="shrink-0 px-1 text-q-faint transition-colors hover:text-q-danger"
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
