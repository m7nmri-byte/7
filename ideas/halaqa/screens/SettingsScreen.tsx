"use client";

import { useState } from "react";
import type { Circle, CircleTeacher, Plan, Settings, Student, Teacher } from "../types";
import { ATTENDANCE, KIND } from "../types";
import { clearDays, dropRows, fetchDays, saveSettings } from "../db";
import { addDays, fmtDay, num, today } from "../format";
import { fmtRange } from "../quran";
import { EMPTY, rangeValues, readRange } from "../range";
import { Card, qDanger, qField, qGhost, qOption, qQuiet } from "../ui";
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
        "الحفظ", "المراجعة", "المطلوب حفظًا", "المطلوب مراجعةً", "النجوم", "ملاحظة",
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
            d.stars ? String(d.stars) : "",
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

      <Wipe circles={circles} students={students} onChanged={onChanged} />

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


/** ما يُمسح، ولكلٍّ وصفٌ يقول ما يذهب */
const WIPES = [
  { key: "attendance", label: "التحضير", hint: "الحضورُ والغياب في كل يوم" },
  { key: "recite", label: "سجلّ التسميع", hint: "ما حفظ وما راجع، ونجومُه وملاحظاته" },
  { key: "assign", label: "واجبات الغد", hint: "ما كُتب لهم ليستعدّوا له" },
  { key: "plans", label: "الخطط", hint: "خططُ الطلّاب بسجلّها كلّه" },
  { key: "students", label: "الأسماء", hint: "الطلّاب أنفسهم — ويذهب معهم كلُّ ما سبق" },
] as const;

type WipeKey = (typeof WIPES)[number]["key"];

/**
 * مسحُ سجلّ الحلقة.
 *
 * سنةٌ تنتهي فيبدأ غيرُها بالأسماء نفسِها، أو حلقةٌ تُسلَّم
 * لمعلّمٍ آخر. فيُمسح ما يُراد وحده: التحضيرُ دون التسميع، أو
 * الخططُ دون الأسماء — ولا يُمسح شيءٌ حتى يُؤكَّد.
 */
function Wipe({
  circles,
  students,
  onChanged,
}: {
  circles: Circle[];
  students: Student[];
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [circleId, setCircleId] = useState<string>(circles[0]?.id ?? "");
  const [picked, setPicked] = useState<WipeKey[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const ids = students.filter((s) => s.circle_id === circleId).map((s) => s.id);
  const has = (k: WipeKey) => picked.includes(k);
  const flip = (k: WipeKey) => {
    setConfirming(false);
    setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  };

  const wipe = async () => {
    setBusy(true);
    try {
      if (has("students")) {
        await dropRows("hal_students", "id", ids);
      } else {
        if (has("plans")) await dropRows("hal_plans", "student_id", ids);

        /** مُسح اليومُ كلُّه، فلا يبقى صفٌّ فارغ */
        if (has("attendance") && has("recite") && has("assign")) {
          await dropRows("hal_days", "student_id", ids);
        } else {
          const values: Record<string, unknown> = {};
          if (has("attendance")) values.attendance = null;
          if (has("recite")) {
            Object.assign(
              values,
              { kind: null, stars: null, notes: null },
              rangeValues("mem", false, EMPTY),
              rangeValues("rev", false, EMPTY),
            );
          }
          if (has("assign")) {
            Object.assign(values, rangeValues("mem", true, EMPTY), rangeValues("rev", true, EMPTY));
          }
          if (Object.keys(values).length) await clearDays(ids, values);
        }
      }

      setPicked([]);
      setConfirming(false);
      setDone(true);
      window.setTimeout(() => setDone(false), 3000);
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="flex flex-col gap-3">
      <button onClick={() => setOpen((v) => !v)} className="flex items-center gap-2 text-start">
        <svg
          viewBox="0 0 24 24"
          className="size-4 shrink-0 text-q-danger"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 7h16M10 7V5h4v2M6 7l1 13h10l1-13M10 11v6M14 11v6" />
        </svg>
        <span className="flex-1 text-xs font-semibold text-q-dim">مسح سجلّ الحلقة</span>
        <span className="text-[11px] text-q-faint">{open ? "أخفِ" : "افتح"}</span>
      </button>

      {open && (
        <>
          {circles.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {circles.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setCircleId(c.id);
                    setConfirming(false);
                  }}
                  className={qOption(circleId === c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}

          <p className="text-[11px] leading-relaxed text-q-faint">
            اختر ما يُمسح من <span className="mark">{num(ids.length)}</span> طالبًا في هذه الحلقة.
            وما يُمسح لا يعود — فإن أردتَ نسخةً فصدّرها أوّلًا.
          </p>

          <div className="flex flex-col gap-1.5">
            {WIPES.map((w) => (
              <button
                key={w.key}
                onClick={() => flip(w.key)}
                className={
                  "flex items-start gap-2 rounded-xl border px-3 py-2 text-start transition-colors " +
                  (has(w.key)
                    ? "border-q-danger bg-q-danger/5"
                    : "border-q-line bg-q-surface hover:bg-q-raised")
                }
              >
                <span
                  className={
                    "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border text-[10px] " +
                    (has(w.key) ? "border-q-danger bg-q-danger text-white" : "border-q-line")
                  }
                >
                  {has(w.key) ? "✓" : ""}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-xs font-medium">{w.label}</span>
                  <span className="text-[10px] leading-relaxed text-q-faint">{w.hint}</span>
                </span>
              </button>
            ))}
          </div>

          {confirming ? (
            <div className="flex items-center gap-2 rounded-xl bg-q-danger/10 p-3">
              <span className="flex-1 text-[11px] leading-relaxed text-q-danger">
                يُمسح {picked.map((k) => WIPES.find((w) => w.key === k)?.label).join(" و")} من هذه
                الحلقة. لا رجعةَ فيه.
              </span>
              <button onClick={() => void wipe()} disabled={busy} className={qDanger}>
                {busy ? "…" : "امسح"}
              </button>
              <button onClick={() => setConfirming(false)} className={qQuiet}>
                لا
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirming(true)}
              disabled={!picked.length || !ids.length}
              className={`${qGhost} self-start border-q-danger/40 text-q-danger disabled:opacity-40`}
            >
              امسح المختار
            </button>
          )}

          {done && <p className="text-center text-xs text-q-ok">مُسح</p>}
        </>
      )}
    </Card>
  );
}
