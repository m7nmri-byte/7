"use client";

import { useState } from "react";
import type { Income, Settings, Skill, Source, SourceSkill, Step } from "../types";
import { KINDS, LEVELS, STATUS } from "../types";
import { saveSettings } from "../db";
import { earnedBySource, skillsOfSource, stepProgress } from "../core";
import { fmtDate, money, num, today } from "../money";
import { Card, rField, rGhost, rPrimary } from "../ui";

export function SettingsScreen({
  settings,
  sources,
  skills,
  links,
  income,
  steps,
  onChanged,
}: {
  settings: Settings | null;
  sources: Source[];
  skills: Skill[];
  links: SourceSkill[];
  income: Income[];
  steps: Step[];
  onChanged: () => void;
}) {
  const [name, setName] = useState(settings?.owner_name ?? "");
  const [currency, setCurrency] = useState(settings?.currency ?? "\u20C1");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const commit = async () => {
    setBusy(true);
    try {
      await saveSettings({ owner_name: name.trim(), currency: currency.trim() || "\u20C1" });
      onChanged();
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    } finally {
      setBusy(false);
    }
  };

  /**
   * التصدير: الخريطة ملكُ صاحبها.
   * ملفٌ واحد يجمع الموارد ومهاراتها وخطواتها وما دخل منها،
   * يُقرأ بلا هذا النظام ولا شبكة.
   */
  const exportAll = () => {
    const earned = earnedBySource(income);
    const skillName = (id: string) => skills.find((k) => k.id === id)?.name ?? id;

    const lines: string[] = ["# موارد", "", `صُدِّر في ${fmtDate(today())}`, ""];

    lines.push("## المهارات", "");
    for (const k of skills) {
      lines.push(`- ${k.name} — ${LEVELS[k.level]}${Number(k.years) ? `، ${num(k.years)} سنة` : ""}`);
    }

    lines.push("", "## الموارد", "");
    for (const s of sources) {
      lines.push(`### ${s.name}`);
      lines.push("");
      lines.push(`- الحال: ${STATUS[s.status]} · النوع: ${KINDS[s.kind] ?? s.kind}`);
      lines.push(`- دخلَ منه: ${money(earned.get(s.id) ?? 0)}`);
      if (Number(s.potential_monthly) > 0) {
        lines.push(`- تقديرٌ شهريّ: ${money(s.potential_monthly)}`);
      }
      if (s.started_on) lines.push(`- البدء: ${fmtDate(s.started_on)}`);

      const mySkills = [...skillsOfSource(s.id, links)].map(skillName);
      if (mySkills.length) lines.push(`- المهارات: ${mySkills.join("، ")}`);

      const prog = stepProgress(s.id, steps);
      const mine = steps.filter((x) => x.source_id === s.id);
      if (mine.length) {
        lines.push(`- الخطوات: ${num(prog.done)} من ${num(prog.total)}`);
        lines.push("");
        for (const x of mine) {
          lines.push(`  - [${x.done ? "x" : " "}] ${x.title}${x.due_date ? ` (${fmtDate(x.due_date)})` : ""}`);
        }
      }
      if (s.summary) lines.push("", s.summary);
      if (s.notes) lines.push("", s.notes);
      lines.push("");
    }

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mawarid-${today()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-5">
      <Card className="flex flex-col gap-4">
        <h3 className="text-xs font-semibold text-r-dim">الخريطة وصاحبها</h3>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-r-dim">الاسم</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="اختياريّ"
            className={rField}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-r-dim">العملة</span>
          <input
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            placeholder="⃁"
            className={`${rField} max-w-32`}
          />
          <span className="text-[11px] text-r-faint">تظهر بعد الرقم في كل موضع.</span>
        </label>

        <button onClick={() => void commit()} disabled={busy} className={`${rPrimary} self-start`}>
          {busy ? "جارٍ الحفظ…" : "احفظ"}
        </button>

        {saved && <p className="text-xs text-r-ok">حُفظ</p>}
      </Card>

      <Card className="flex flex-col gap-3">
        <h3 className="text-xs font-semibold text-r-dim">نسخةٌ بين يديك</h3>
        <p className="text-[11px] leading-relaxed text-r-faint">
          <span className="mark">{num(sources.length)}</span> موردًا و
          <span className="mark"> {num(skills.length)} </span>مهارة و
          <span className="mark"> {num(steps.length)} </span>خطوة و
          <span className="mark"> {num(income.length)} </span>قيد دخل — في ملفٍّ واحد يُفتح
          بأيّ محرّر.
        </p>
        <button onClick={exportAll} disabled={sources.length === 0} className={`${rGhost} self-start`}>
          صدّر الخريطة
        </button>
      </Card>

      <Card className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold text-r-dim">كيف تُقرأ الأرقام</h3>
        <ul className="flex list-disc flex-col gap-1.5 ps-5 text-[11px] leading-relaxed text-r-faint">
          <li>
            «التقدير الشهريّ» رأيك أنت فيما قد يدرّه المورد لو قام — لا وعدٌ ولا التزام.
          </li>
          <li>
            «في الشهر فعلًا» يُقاس على الأشهر التي مرّت منذ أوّل دخلٍ للمورد، لا منذ
            الفكرة؛ وإلّا ظهر كل موردٍ جديد فاشلًا.
          </li>
          <li>
            دخل المورد يُقسَم على مهاراته بالسويّة، فلا يُنسب كاملًا لكلٍّ منها ويصير
            المجموع أضعاف الحقيقة.
          </li>
          <li>أوّل مبلغٍ يُسجَّل لمورد ينقل حاله إلى «يدرّ دخلًا» — فالواقع يسبق التصنيف.</li>
        </ul>
      </Card>
    </div>
  );
}
