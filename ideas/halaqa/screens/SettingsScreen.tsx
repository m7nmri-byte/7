"use client";

import { useState } from "react";
import type { Circle, CircleTeacher, Plan, Settings, Student, Teacher } from "../types";
import { ATTENDANCE, KIND, RATING } from "../types";
import { fetchDays, saveSettings } from "../db";
import { addDays, fmtDay, num, today } from "../format";
import { fmtRange } from "../quran";
import { readRange } from "../range";
import { Card, qField, qGhost, qOption } from "../ui";
import { Circles } from "./Circles";

export function SettingsScreen({
  settings,
  circles,
  teachers,
  links,
  students,
  plans,
  onChanged,
}: {
  settings: Settings | null;
  circles: Circle[];
  teachers: Teacher[];
  links: CircleTeacher[];
  students: Student[];
  plans: Plan[];
  onChanged: () => void;
}) {
  const [name, setName] = useState(settings?.owner_name ?? "");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [exporting, setExporting] = useState(false);

  const commit = async (patch: Partial<Settings>) => {
    setBusy(true);
    try {
      await saveSettings(patch);
      onChanged();
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    } finally {
      setBusy(false);
    }
  };

  /**
   * التصدير للمعلّم وحده — وهو الوحيد الذي يدخل هذه الشاشة.
   *
   * ويُجلب السجلّ كلّه عند التصدير لا قبله: الشاشة لا تحتاج إلّا
   * ما قَرُب، ولو حُمّل كلُّ شيء دائمًا لثقُل الفتح بلا داعٍ.
   */
  const exportAll = async () => {
    setExporting(true);
    try {
      const rows = await fetchDays("2000-01-01", addDays(today(), 400));
      const nameOf = (id: string) => students.find((s) => s.id === id)?.name ?? "—";
      const circleOf = (id: string) =>
        circles.find((c) => c.id === students.find((s) => s.id === id)?.circle_id)?.name ?? "—";

      const esc = (v: string) => `"${(v ?? "").replace(/"/g, '""')}"`;
      const head = [
        "الحلقة", "الطالب", "اليوم", "الحضور", "نوع الدرس",
        "الحفظ", "المراجعة", "المطلوب حفظًا", "المطلوب مراجعةً", "التقدير", "ملاحظة",
      ];

      const lines = [head.map(esc).join(",")];
      for (const d of rows.sort((a, b) => a.day.localeCompare(b.day))) {
        const mem = readRange(d, "mem");
        const rev = readRange(d, "rev");
        const am = readRange(d, "mem", true);
        const ar = readRange(d, "rev", true);
        lines.push(
          [
            circleOf(d.student_id),
            nameOf(d.student_id),
            d.day,
            d.attendance ? ATTENDANCE[d.attendance] : "",
            d.kind ? KIND[d.kind] : "",
            fmtRange(mem.from, mem.to),
            fmtRange(rev.from, rev.to),
            fmtRange(am.from, am.to),
            fmtRange(ar.from, ar.to),
            d.rating ? RATING[d.rating] : "",
            d.notes ?? "",
          ].map(esc).join(","),
        );
      }

      /** الخطط في ملفٍّ ثانٍ داخل النصّ نفسه، فلا يختلط سجلٌّ بسجلّ */
      lines.push("", esc("سجلّ الخطط"), ["الطالب", "متى كُتبت", "الخطّة"].map(esc).join(","));
      for (const p of [...plans].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
        lines.push([nameOf(p.student_id), fmtDay(p.created_at.slice(0, 10)), p.body].map(esc).join(","));
      }

      /** علامةُ الترتيب في أوّل الملفّ، فيفتحه إكسل بالعربية سليمةً */
      const blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `halaqa-${today()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const portal = Boolean(settings?.portal_open);

  return (
    <div className="flex flex-col gap-5">
      <Card className="flex flex-col gap-4">
        <h3 className="text-xs font-semibold text-q-dim">المعلّم</h3>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-q-dim">الاسم</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => name !== (settings?.owner_name ?? "") && void commit({ owner_name: name })}
            placeholder="يظهر في الترويسة"
            spellCheck={false}
            className={qField}
          />
        </label>
      </Card>

      {/* الحلقاتُ ومعلّموها تُفتح مرّةً في السنة، فمكانُها هنا لا لسانٌ دائم */}
      <Circles
        circles={circles}
        teachers={teachers}
        links={links}
        students={students}
        onChanged={onChanged}
      />

      <Card className="flex flex-col gap-3">
        <h3 className="text-xs font-semibold text-q-dim">بوّابة الطالب</h3>
        <p className="text-[11px] leading-relaxed text-q-faint">
          يدخل الطالب برقم جواله فيرى تقدّمه وحده. وهي مُطفأةٌ حتى تُفتح.
        </p>
        <button onClick={() => void commit({ portal_open: !portal })} className={qOption(portal)}>
          {portal ? "مفتوحة" : "مغلقة"}
        </button>
        <p className="rounded-xl bg-q-warn/10 p-3 text-[11px] leading-relaxed text-q-warn">
          ورقمُ الجوال ليس كلمةَ سرّ: من عرف رقم طالبٍ رأى صفحته. فإن فتحتها فاعلم
          أنّها تكشف اسمه وحضوره وما حفظ لمن عرف رقمه — لا أكثر، ولا تكشف غيره من
          الطلّاب.
        </p>
      </Card>

      <Card className="flex flex-col gap-3">
        <h3 className="text-xs font-semibold text-q-dim">تصدير البيانات</h3>
        <p className="text-[11px] leading-relaxed text-q-faint">
          <span className="mark">{num(students.length)}</span> طالبًا في{" "}
          <span className="mark">{num(circles.length)}</span> حلقة، و
          <span className="mark"> {num(teachers.length)} </span>معلّمًا، و
          <span className="mark"> {num(plans.length)} </span>خطّة — في ملفٍّ واحد يُفتح
          بإكسل.
        </p>
        <button onClick={() => void exportAll()} disabled={exporting} className={`${qGhost} self-start`}>
          {exporting ? "جارٍ الجمع…" : "صدّر كل السجلّ"}
        </button>
      </Card>

      {(busy || saved) && (
        <p className={`text-center text-xs ${saved ? "text-q-ok" : "text-q-faint"}`}>
          {saved ? "حُفظ" : "جارٍ الحفظ…"}
        </p>
      )}
    </div>
  );
}
