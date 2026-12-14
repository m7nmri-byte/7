"use client";

import { useMemo, useState } from "react";
import type { Circle, CircleTeacher, Student, Teacher } from "../types";
import { patch, remove, save, setCircleTeachers } from "../db";
import { num } from "../format";
import { AddRow, qDanger, qQuiet } from "../ui";

/**
 * الحلقات ومعلّموها.
 *
 * الحلقة قد يقوم عليها معلّمٌ أو معلّمان أو أكثر، والمعلّم قد
 * يكون في أكثر من حلقة — فالربط جدولٌ بينهما لا عمودٌ في أحدهما.
 *
 * وهي تُفتح مرّةً في السنة، فلا تُعطى من الشاشة أكثرَ من قدرها:
 * سطرٌ لكلّ حلقةٍ وسطرٌ لكلّ معلّم، وحقلُ إضافةٍ في الذيل كحقل
 * الطلّاب. وكان لكلٍّ بطاقةٌ بحقلٍ عريضٍ وزرٍّ مستقلّ، فامتلأت
 * شاشةُ الجوال بأربعة أسطرٍ لحلقةٍ واحدة.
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
  const [confirm, setConfirm] = useState<string | null>(null);

  const countOf = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of students) {
      if (!s.is_active) continue;
      m.set(s.circle_id, (m.get(s.circle_id) ?? 0) + 1);
    }
    return m;
  }, [students]);

  const toggleTeacher = async (circleId: string, teacherId: string) => {
    const now = links.filter((l) => l.circle_id === circleId).map((l) => l.teacher_id);
    const next = now.includes(teacherId) ? now.filter((t) => t !== teacherId) : [...now, teacherId];
    await setCircleTeachers(circleId, next);
    onChanged();
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold text-q-dim">الحلقات</h3>

        {circles.map((c) => {
          const mine = links.filter((l) => l.circle_id === c.id).map((l) => l.teacher_id);
          return (
            <div
              key={c.id}
              className="flex flex-col gap-2 rounded-xl border border-q-line bg-q-surface p-3"
            >
              <div className="flex items-center gap-2">
                <input
                  defaultValue={c.name}
                  onBlur={(e) => {
                    const v = e.target.value.trim();
                    if (!v || v === c.name) return;
                    void patch("hal_circles", c.id, { name: v }).then(onChanged);
                  }}
                  spellCheck={false}
                  className="min-w-0 flex-1 rounded-lg bg-transparent px-1 py-0.5 text-sm font-bold text-q-text outline-none transition-colors hover:bg-q-raised focus:bg-q-raised"
                />
                <span className="shrink-0 text-[11px] text-q-faint">
                  <span className="mark">{num(countOf.get(c.id) ?? 0)}</span> طالبًا
                </span>
                <button
                  onClick={() => setConfirm(confirm === c.id ? null : c.id)}
                  aria-label={`احذف ${c.name}`}
                  className="shrink-0 rounded-lg px-2 py-1 text-q-faint transition-colors hover:text-q-danger"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="size-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  >
                    <path d="M4 7h16M10 7V5h4v2M6 7l1 13h10l1-13M10 11v6M14 11v6" />
                  </svg>
                </button>
              </div>

              <input
                defaultValue={c.group_link ?? ""}
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (v === (c.group_link ?? "")) return;
                  void patch("hal_circles", c.id, { group_link: v || null }).then(onChanged);
                }}
                dir="ltr"
                inputMode="url"
                placeholder="رابط مجموعة واتساب"
                spellCheck={false}
                className="mark w-full truncate rounded-lg bg-transparent px-1 py-0.5 text-[11px] text-q-faint outline-none transition-colors hover:bg-q-raised focus:bg-q-raised"
              />

              {teachers.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="me-1 text-[10px] text-q-faint">معلّموها</span>
                  {teachers.map((t) => {
                    const on = mine.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        onClick={() => void toggleTeacher(c.id, t.id)}
                        className={
                          "rounded-lg border px-2.5 py-1 text-[11px] transition-colors " +
                          (on
                            ? "border-q-brand bg-q-brand/10 font-medium text-q-brand"
                            : "border-q-line bg-q-surface text-q-dim hover:bg-q-raised")
                        }
                      >
                        {t.name}
                      </button>
                    );
                  })}
                </div>
              )}

              {confirm === c.id && (
                <div className="flex items-center gap-2 rounded-lg bg-q-danger/10 p-2">
                  <span className="flex-1 text-[11px] leading-relaxed text-q-danger">
                    تُحذف الحلقة وطلّابها وسجلّهم.
                  </span>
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
              )}
            </div>
          );
        })}

        <AddRow
          placeholder="اسم حلقةٍ جديدة"
          onAdd={async (name) => {
            await save("hal_circles", { name, sort_order: circles.length });
            onChanged();
          }}
        />
      </section>

      <section className="flex flex-col gap-2 border-t border-q-line pt-5">
        <h3 className="text-xs font-semibold text-q-dim">المعلّمون</h3>

        {teachers.map((t) => {
          const his = links.filter((l) => l.teacher_id === t.id).length;
          return (
            <div
              key={t.id}
              className="flex items-center gap-2 rounded-xl border border-q-line bg-q-surface px-3 py-2"
            >
              <input
                defaultValue={t.name}
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (!v || v === t.name) return;
                  void patch("hal_teachers", t.id, { name: v }).then(onChanged);
                }}
                spellCheck={false}
                className="min-w-0 flex-1 rounded-lg bg-transparent px-1 py-0.5 text-xs font-medium text-q-text outline-none transition-colors hover:bg-q-raised focus:bg-q-raised"
              />

              <input
                defaultValue={t.phone ?? ""}
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (v === (t.phone ?? "")) return;
                  void patch("hal_teachers", t.id, { phone: v || null }).then(onChanged);
                }}
                dir="ltr"
                inputMode="tel"
                placeholder="الجوال"
                className="mark w-28 shrink-0 rounded-lg bg-transparent px-1 py-0.5 text-[11px] text-q-faint outline-none transition-colors hover:bg-q-raised focus:bg-q-raised"
              />

              <span className="shrink-0 text-[10px] text-q-faint">
                <span className="mark">{num(his)}</span> حلقة
              </span>

              <button
                onClick={() => void remove("hal_teachers", t.id).then(onChanged)}
                aria-label={`احذف ${t.name}`}
                className="shrink-0 px-1 text-q-faint transition-colors hover:text-q-danger"
              >
                ×
              </button>
            </div>
          );
        })}

        <AddRow
          placeholder="اسم معلّمٍ جديد"
          onAdd={async (name) => {
            await save("hal_teachers", { name });
            onChanged();
          }}
        />
      </section>
    </div>
  );
}
