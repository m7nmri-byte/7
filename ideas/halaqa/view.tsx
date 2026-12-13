"use client";

import { useCallback, useMemo, useState } from "react";
import type { Student } from "./types";
import {
  fetchCircles,
  fetchDays,
  fetchLinks,
  fetchPlans,
  fetchSettings,
  fetchStudents,
  fetchTeachers,
} from "./db";
import { useLive } from "./hooks";
import { addDays, num, today } from "./format";
import { Body, FailureBar, Loading, Shell, TopBar } from "./ui";
import type { SectionKey } from "./nav";
import { Today } from "./screens/Today";
import { Students } from "./screens/Students";
import { StudentSheet } from "./screens/StudentSheet";
import { StudentForm } from "./screens/StudentForm";
import { Records } from "./screens/Records";
import { Circles } from "./screens/Circles";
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
  const [section, setSection] = useState<SectionKey>("today");
  const [day, setDay] = useState(today());
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<Student> | null>(null);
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

  /** طلّاب الحلقة المعروضة، المفعَّلون وحدهم — التحضير لمن يحضر */
  const inCircle = useMemo(
    () => studentList.filter((s) => s.is_active && circle && s.circle_id === circle.id),
    [studentList, circle],
  );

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
  }, [days, students, circles, teachers, links, plans]);

  const booting = settings.loading || circles.loading || students.loading;
  const coreError = settings.error ?? circles.error ?? students.error;

  return (
    <Shell>
      <TopBar
        section={section}
        onGo={setSection}
        headline={circle?.name ?? "حلقتي"}
        caption={`${num(inCircle.length)} طالبًا${settings.data?.owner_name ? ` · ${settings.data.owner_name}` : ""}`}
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
            {/* أكثرُ من حلقة: تُختار من شريطٍ فوق الشاشات كلّها */}
            {circleList.length > 1 && section !== "circles" && (
              <div className="mb-4 flex flex-wrap gap-1.5">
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
              </div>
            )}

            {section === "today" && (
              <Today
                circle={circle}
                students={inCircle}
                days={dayList}
                day={day}
                setDay={setDay}
                onChanged={refresh}
                onOpenStudent={(s) => setOpenId(s.id)}
              />
            )}

            {section === "students" && (
              <Students
                students={studentList}
                circles={circleList}
                days={dayList}
                plans={planList}
                onOpen={(s) => setOpenId(s.id)}
                onChanged={refresh}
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

            {section === "circles" && (
              <Circles
                circles={circleList}
                teachers={teachers.data ?? []}
                links={links.data ?? []}
                students={studentList}
                onChanged={refresh}
              />
            )}

            {section === "settings" && (
              <SettingsScreen
                key={settings.data ? "loaded" : "empty"}
                settings={settings.data ?? null}
                circles={circleList}
                teachers={teachers.data ?? []}
                students={studentList}
                plans={planList}
                onChanged={settings.refresh}
              />
            )}
          </>
        )}
      </Body>

      {openStudent && (
        <StudentSheet
          key={openStudent.id}
          student={openStudent}
          plans={planList}
          onClose={() => setOpenId(null)}
          onEdit={() => {
            setDraft(openStudent);
            setOpenId(null);
          }}
          onChanged={refresh}
        />
      )}

      <StudentForm
        draft={draft}
        circles={circleList}
        plans={planList.filter((p) => p.student_id === draft?.id)}
        onChange={setDraft}
        onClose={() => setDraft(null)}
        onSaved={refresh}
      />
    </Shell>
  );
}
