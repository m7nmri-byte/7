"use client";

import { useCallback, useMemo, useState } from "react";
import {
  fetchCircles,
  fetchDays,
  fetchLinks,
  fetchPlans,
  fetchSettings,
  fetchStudents,
  fetchTeachers,
  save,
} from "./db";
import { useLive } from "./hooks";
import { addDays, byName, num, today } from "./format";
import { Body, FailureBar, Loading, Shell, TopBar } from "./ui";
import type { SectionKey } from "./nav";
import { CircleScreen } from "./screens/Circle";
import { StudentSheet } from "./screens/StudentSheet";
import { Records } from "./screens/Records";
import { SettingsScreen } from "./screens/SettingsScreen";

/**
 * نافذةُ الأيام المجلوبة.
 *
 * السجلّ يطول بالسنين وشاشةُ التحضير لا تحتاج إلّا ما قَرُب، لكنّ
 * الاقتراح يحتاج آخر وقوفٍ للطالب ولو كان قديمًا. فتُجلب مئةٌ
 * وعشرون يومًا إلى الوراء: تكفي للاقتراح وللسجلّ القريب، وتُجلب
 * سنةٌ إلى الأمام ليُكتب الواجب لأيّ يومٍ آتٍ.
 */
const BACK = 120;
const AHEAD = 370;

export default function HalaqaView() {
  const [section, setSection] = useState<SectionKey>("circle");
  const [day, setDay] = useState(today());
  const [openId, setOpenId] = useState<string | null>(null);
  const [circleId, setCircleId] = useState<string | null>(null);

  const settings = useLive("hal_settings", fetchSettings);
  const circles = useLive("hal_circles", fetchCircles);
  const teachers = useLive("hal_teachers", fetchTeachers);
  const links = useLive("hal_circle_teachers", fetchLinks);
  const students = useLive("hal_students", fetchStudents);
  const plans = useLive("hal_plans", fetchPlans);

  const loadDays = useCallback(
    () => fetchDays(addDays(today(), -BACK), addDays(today(), AHEAD)),
    [],
  );
  const days = useLive("hal_days", loadDays);

  const circleList = useMemo(() => circles.data ?? [], [circles.data]);
  const studentList = useMemo(() => students.data ?? [], [students.data]);
  const dayList = useMemo(() => days.data ?? [], [days.data]);
  const planList = useMemo(() => plans.data ?? [], [plans.data]);

  const circle = useMemo(
    () => circleList.find((c) => c.id === circleId) ?? circleList[0] ?? null,
    [circleList, circleId],
  );

  /** طلّاب الحلقة المعروضة، المفعَّلون وحدهم — للترويسة وللسجلّ */
  const inCircle = useMemo(
    () =>
      studentList
        .filter((s) => s.is_active && circle && s.circle_id === circle.id)
        .sort(byName),
    [studentList, circle],
  );

  /**
   * معلّمو الحلقة المعروضة — يُعرضون في الترويسة.
   *
   * وكان في الإعدادات حقلٌ لاسم المعلّم مستقلٌّ عن جدول
   * المعلّمين، فيُكتب الاسمُ مرّتين ويُسأل: أيّهما المعلّم؟
   */
  const onDuty = useMemo(() => {
    if (!circle) return "";
    const ids = new Set(
      (links.data ?? []).filter((l) => l.circle_id === circle.id).map((l) => l.teacher_id),
    );
    return (teachers.data ?? [])
      .filter((t) => ids.has(t.id))
      .map((t) => t.name)
      .join(" · ");
  }, [circle, links.data, teachers.data]);

  const openStudent = useMemo(
    () => (openId ? (studentList.find((s) => s.id === openId) ?? null) : null),
    [openId, studentList],
  );

  const refresh = useCallback(() => {
    void days.refresh();
    void students.refresh();
    void circles.refresh();
    void teachers.refresh();
    void links.refresh();
    void plans.refresh();
    void settings.refresh();
  }, [days, students, circles, teachers, links, plans, settings]);

  const booting = settings.loading || circles.loading || students.loading;
  const coreError = settings.error ?? circles.error ?? students.error;

  return (
    <Shell>
      <TopBar
        section={section}
        onGo={setSection}
        headline={circle?.name ?? "حلقتي"}
        caption={`${num(inCircle.length)} طالبًا${onDuty ? ` · ${onDuty}` : ""}`}
      />
      <FailureBar />

      <Body>
        {coreError ? (
          <div className="mx-auto flex max-w-lg flex-col gap-3 rounded-2xl border border-q-danger/30 bg-q-danger/5 p-6">
            <p className="text-sm font-semibold text-q-danger">تعذّر الوصول إلى البيانات</p>
            <p className="text-xs leading-relaxed text-q-dim">{coreError}</p>
            <p className="text-xs leading-relaxed text-q-faint">
              جداول هذا النظام لم تُنشأ بعد. في محرّر SQL في Supabase شغّل
              <span className="mark"> sql/halaqa-setup.sql</span>.
            </p>
          </div>
        ) : booting ? (
          <Loading />
        ) : (
          <>
            {/* أكثرُ من حلقة: تُختار من شريطٍ فوق الشاشات، ومنه تُنشأ الجديدة */}
            {circleList.length > 1 && section !== "settings" && (
              <div className="mb-4 flex flex-wrap items-center gap-1.5">
                {circleList.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCircleId(c.id)}
                    className={
                      "rounded-xl border px-3 py-1.5 text-xs transition-colors " +
                      (circle?.id === c.id
                        ? "border-q-brand bg-q-brand/10 font-semibold text-q-brand"
                        : "border-q-line bg-q-surface text-q-dim hover:bg-q-raised")
                    }
                  >
                    {c.name}
                  </button>
                ))}
                <NewCircle order={circleList.length} onAdded={refresh} />
              </div>
            )}

            {section === "circle" && (
              <CircleScreen
                circle={circle}
                circles={circleList}
                teachers={onDuty}
                students={studentList}
                days={dayList}
                day={day}
                setDay={setDay}
                onChanged={refresh}
                onOpenStudent={(s) => setOpenId(s.id)}
                onPickCircle={setCircleId}
              />
            )}

            {section === "records" && (
              <Records
                circle={circle}
                students={inCircle}
                days={dayList}
                onOpenStudent={(s) => setOpenId(s.id)}
              />
            )}

            {section === "settings" && (
              <SettingsScreen
                key={settings.data ? "loaded" : "empty"}
                settings={settings.data ?? null}
                circles={circleList}
                teachers={teachers.data ?? []}
                links={links.data ?? []}
                students={studentList}
                plans={planList}
                onChanged={refresh}
              />
            )}
          </>
        )}
      </Body>

      {openStudent && (
        <StudentSheet
          key={openStudent.id}
          student={openStudent}
          circles={circleList}
          plans={planList}
          onClose={() => setOpenId(null)}
          onChanged={refresh}
        />
      )}
    </Shell>
  );
}

/** حلقةٌ جديدة من حيث تُختار الحلقات — اسمٌ يُكتب في مكانه */
function NewCircle({ order, onAdded }: { order: number; onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");

  const add = async () => {
    const n = name.trim();
    if (!n) return;
    await save("hal_circles", { name: n, sort_order: order });
    setName("");
    setOpen(false);
    onAdded();
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        aria-label="حلقة جديدة"
        className="rounded-xl border border-dashed border-q-line px-3 py-1.5 text-xs text-q-faint transition-colors hover:border-q-brand hover:text-q-brand"
      >
        +
      </button>
    );
  }

  return (
    <input
      autoFocus
      value={name}
      onChange={(e) => setName(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") void add();
        if (e.key === "Escape") setOpen(false);
      }}
      onBlur={() => !name.trim() && setOpen(false)}
      placeholder="اسم حلقةٍ جديدة"
      spellCheck={false}
      className="rounded-xl border border-q-brand/60 bg-q-surface px-3 py-1.5 text-xs text-q-text outline-none placeholder:text-q-faint"
    />
  );
}
