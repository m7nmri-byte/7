"use client";

import { useState } from "react";
import type { Entry, Settings } from "../types";
import { saveSettings } from "../db";
import { MOODS, fmtDay, fmtTime, num, today, words } from "../format";
import { Card, yField, yGhost, yOption, yPrimary } from "../ui";
import { LockCard } from "./LockCard";

/**
 * خطوط القراءة. الذوق لا يُحزَر، فالاختيار لصاحب الدفتر —
 * وكلٌّ يُعرض بخطّه نفسه، إذ لا يُعرف الخطّ من اسمه.
 */
/** أحجام خطّ الكتابة بالبكسل */
const SIZES = [
  { v: 14, label: "صغير" },
  { v: 15, label: "عاديّ" },
  { v: 17, label: "مريح" },
  { v: 19, label: "كبير" },
  { v: 22, label: "أكبر" },
];

const FONTS = [
  {
    v: "amiri",
    label: "أميري",
    hint: "نسخٌ كتابيّ — كصفحةٍ من كتاب",
    css: "var(--font-amiri), serif",
  },
  {
    v: "naskh",
    label: "نسخ",
    hint: "نسخٌ معاصر — واضحٌ ومتّزن",
    css: 'var(--font-naskh), "Noto Naskh Arabic", serif',
  },
  {
    v: "plex",
    label: "بلكس",
    hint: "حديثٌ مرتّب — حوافّ هادئة",
    css: "var(--font-plex), sans-serif",
  },
  {
    v: "tajawal",
    label: "تجوال",
    hint: "حديثٌ بسيط — خفيفٌ على العين",
    css: "var(--font-tajawal), sans-serif",
  },
  {
    v: "readex",
    label: "ريدكس",
    hint: "حديثٌ واسع — مسافاتٌ مريحة",
    css: "var(--font-readex), sans-serif",
  },
  {
    v: "sans",
    label: "خطّ النظام",
    hint: "ما يستعمله جهازك — بلا تنزيل",
    css: "var(--font-sans)",
  },
];

export function SettingsScreen({
  settings,
  entries,
  onChanged,
}: {
  settings: Settings | null;
  entries: Entry[];
  onChanged: () => void;
}) {
  const [name, setName] = useState(settings?.writer_name ?? "");
  const [goal, setGoal] = useState(String(settings?.daily_goal ?? 0));
  const [font, setFont] = useState(settings?.read_font ?? "sans");
  const [size, setSize] = useState(Number(settings?.read_size) || 15);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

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
   * التصدير: الدفتر ملكُ صاحبه.
   * ملفٌ نصّيّ واحد مرتَّبٌ بالأيام، يُقرأ بلا هذا النظام ولا
   * شبكة — فلا يصير ما كتبته رهينةَ خدمة.
   */
  const exportAll = () => {
    const sorted = [...entries].sort(
      (a, b) => a.entry_date.localeCompare(b.entry_date) || a.created_at.localeCompare(b.created_at),
    );

    const lines: string[] = ["# يومياتي", ""];
    let lastDay = "";
    for (const e of sorted) {
      if (e.entry_date !== lastDay) {
        lines.push("", `## ${fmtDay(e.entry_date)}`, "");
        lastDay = e.entry_date;
      }
      const face = MOODS.find((m) => m.v === e.mood);
      lines.push(`### ${e.title?.trim() || fmtTime(e.created_at)}${face ? ` ${face.face}` : ""}`);
      lines.push("");
      lines.push(e.body);
      lines.push("");
    }

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `yawmiyati-${today()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalWords = entries.reduce((s, e) => s + words(e.body), 0);

  return (
    <div className="flex flex-col gap-5">
      <Card className="flex flex-col gap-4">
        <h3 className="text-xs font-semibold text-y-dim">الدفتر وصاحبه</h3>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-y-dim">الاسم</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => name !== (settings?.writer_name ?? "") && void commit({ writer_name: name })}
            placeholder="يظهر في الترويسة وحدها"
            className={yField}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-y-dim">هدف الكلمات في اليوم</span>
          <input
            type="number"
            min={0}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            onBlur={() => void commit({ daily_goal: Number(goal) || 0 })}
            className={`${yField} mark max-w-32`}
          />
          <span className="text-[11px] text-y-faint">
            صفرٌ يعني لا هدف ولا شريط تقدّم — وبعض الأيام لا تُقاس بالكلمات.
          </span>
        </label>
      </Card>

      <Card className="flex flex-col gap-3">
        <h3 className="text-xs font-semibold text-y-dim">خطّ الكتابة والقراءة</h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {FONTS.map((f) => (
            <button
              key={f.v}
              onClick={() => {
                setFont(f.v);
                void commit({ read_font: f.v });
              }}
              className={yOption(font === f.v) + " flex flex-col items-center gap-1 py-3"}
            >
              <span className="text-lg" style={{ fontFamily: f.css }}>
                بسم الله الرحمن الرحيم
              </span>
              <span className="text-[11px] opacity-70">{f.label}</span>
            </button>
          ))}
        </div>
        <p className="text-center text-[11px] text-y-faint">
          {FONTS.find((f) => f.v === font)?.hint}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-1.5 border-t border-y-line pt-3">
          <span className="me-1 text-[11px] text-y-faint">الحجم</span>
          {SIZES.map((s) => (
            <button
              key={s.v}
              onClick={() => {
                setSize(s.v);
                void commit({ read_size: s.v });
              }}
              className={yOption(size === s.v)}
              style={{ fontSize: `${Math.min(s.v, 17)}px` }}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p
          className="y-write rounded-xl bg-y-raised p-5 leading-loose text-y-dim"
          style={{ fontFamily: FONTS.find((f) => f.v === font)?.css, fontSize: `${size}px` }}
        >
          وكان في الليل متّسعٌ لما لم يتّسع له النهار، فكتبتُ ما لم أقله لأحد.
        </p>
      </Card>

      <LockCard settings={settings} onChanged={onChanged} />

      <Card className="flex flex-col gap-3">
        <h3 className="text-xs font-semibold text-y-dim">نسخةٌ بين يديك</h3>
        <p className="text-[11px] leading-relaxed text-y-faint">
          <span className="mark">{num(entries.length)}</span> كتابة و
          <span className="mark"> {num(totalWords)} </span>كلمة. تُصدَّر في ملفٍّ واحد مرتَّبٍ
          بالأيام، يُفتح بأيّ محرّر.
        </p>
        <button onClick={exportAll} disabled={entries.length === 0} className={`${yGhost} self-start`}>
          صدّر الدفتر
        </button>
      </Card>

      {(busy || saved) && (
        <p className={`text-center text-xs ${saved ? "text-y-ok" : "text-y-faint"}`}>
          {saved ? "حُفظ" : "جارٍ الحفظ…"}
        </p>
      )}

      <button
        onClick={() =>
          void commit({
            writer_name: name,
            daily_goal: Number(goal) || 0,
            read_font: font,
            read_size: size,
          })
        }
        disabled={busy}
        className={`${yPrimary} self-center`}
      >
        احفظ الإعدادات
      </button>
    </div>
  );
}
