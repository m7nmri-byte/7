"use client";

import { useState } from "react";
import type { Note, Settings, Task, Topic } from "../types";
import { saveSettings } from "../db";
import { fmtDate, fmtStamp, num, today, words } from "../format";
import { Card, sField, sGhost, sOption, sPrimary } from "../ui";
import { LockCard } from "./LockCard";

/**
 * خطوط القراءة — كلٌّ يُعرض بخطّه نفسه، إذ لا يُعرف الخطّ من اسمه.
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
  { v: "amiri", label: "أميري", hint: "نسخٌ كتابيّ — كصفحةٍ من كتاب", css: "var(--font-amiri), serif" },
  {
    v: "naskh",
    label: "نسخ",
    hint: "نسخٌ معاصر — واضحٌ ومتّزن",
    css: 'var(--font-naskh), "Noto Naskh Arabic", serif',
  },
  { v: "plex", label: "بلكس", hint: "حديثٌ مرتّب", css: "var(--font-plex), sans-serif" },
  { v: "tajawal", label: "تجوال", hint: "حديثٌ بسيط", css: "var(--font-tajawal), sans-serif" },
  { v: "readex", label: "ريدكس", hint: "حديثٌ واسع", css: "var(--font-readex), sans-serif" },
  { v: "sans", label: "خطّ النظام", hint: "ما يستعمله جهازك", css: "var(--font-sans)" },
];

export function SettingsScreen({
  settings,
  topics,
  notes,
  tasks,
  onChanged,
}: {
  settings: Settings | null;
  topics: Topic[];
  notes: Note[];
  tasks: Task[];
  onChanged: () => void;
}) {
  const [name, setName] = useState(settings?.owner_name ?? "");
  const [font, setFont] = useState(settings?.read_font ?? "amiri");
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

  /** التصدير: الكرّاس ملكُ صاحبه — مسارٌ مسار، بكتابته ومهامّه */
  const exportAll = () => {
    const lines: string[] = ["# مسارات", "", `صُدِّر في ${fmtDate(today())}`, ""];

    for (const t of topics) {
      lines.push("", `## ${t.title}${t.is_archived ? " (مطويّ)" : ""}`, "");
      if (t.summary) lines.push(t.summary, "");

      const mine = tasks.filter((x) => x.topic_id === t.id);
      const main = mine.filter((x) => !x.parent_id);
      if (main.length) {
        lines.push("### المهامّ", "");
        for (const m of main) {
          lines.push(`- [${m.done ? "x" : " "}] ${m.title}`);
          for (const s of mine.filter((x) => x.parent_id === m.id)) {
            lines.push(`  - [${s.done ? "x" : " "}] ${s.title}`);
          }
        }
        lines.push("");
      }

      const written = notes
        .filter((n) => n.topic_id === t.id)
        .sort((a, b) => a.created_at.localeCompare(b.created_at));
      if (written.length) {
        lines.push("### ما كُتب", "");
        for (const n of written) {
          lines.push(`**${fmtStamp(n.created_at)}**`, "", n.body, "");
        }
      }
    }

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `masarat-${today()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalWords = notes.reduce((s, n) => s + words(n.body), 0);

  return (
    <div className="flex flex-col gap-5">
      <Card className="flex flex-col gap-4">
        <h3 className="text-xs font-semibold text-s-dim">الكرّاس وصاحبه</h3>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-s-dim">الاسم</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => name !== (settings?.owner_name ?? "") && void commit({ owner_name: name })}
            placeholder="يظهر في الترويسة وحدها"
            spellCheck={false}
            className={sField}
          />
        </label>
      </Card>

      <Card className="flex flex-col gap-3">
        <h3 className="text-xs font-semibold text-s-dim">خطّ الكتابة والقراءة</h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {FONTS.map((f) => (
            <button
              key={f.v}
              onClick={() => {
                setFont(f.v);
                void commit({ read_font: f.v });
              }}
              className={sOption(font === f.v) + " flex flex-col items-center gap-1 py-3"}
            >
              <span className="text-lg" style={{ fontFamily: f.css }}>
                بسم الله الرحمن الرحيم
              </span>
              <span className="text-[11px] opacity-70">{f.label}</span>
            </button>
          ))}
        </div>
        <p className="text-center text-[11px] text-s-faint">
          {FONTS.find((f) => f.v === font)?.hint}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-1.5 border-t border-s-line pt-3">
          <span className="me-1 text-[11px] text-s-faint">الحجم</span>
          {SIZES.map((z) => (
            <button
              key={z.v}
              onClick={() => {
                setSize(z.v);
                void commit({ read_size: z.v });
              }}
              className={sOption(size === z.v)}
              style={{ fontSize: `${Math.min(z.v, 17)}px` }}
            >
              {z.label}
            </button>
          ))}
        </div>

        <p
          className="s-write rounded-xl bg-s-raised p-5 leading-loose text-s-dim"
          style={{ fontFamily: FONTS.find((f) => f.v === font)?.css, fontSize: `${size}px` }}
        >
          وكان في الليل متّسعٌ لما لم يتّسع له النهار، فكتبتُ ما لم أقله لأحد.
        </p>
      </Card>

      <LockCard settings={settings} onChanged={onChanged} />

      <Card className="flex flex-col gap-3">
        <h3 className="text-xs font-semibold text-s-dim">نسخةٌ بين يديك</h3>
        <p className="text-[11px] leading-relaxed text-s-faint">
          <span className="mark">{num(topics.length)}</span> مسارًا و
          <span className="mark"> {num(notes.length)} </span>كتابة و
          <span className="mark"> {num(totalWords)} </span>كلمة و
          <span className="mark"> {num(tasks.length)} </span>مهمّة — في ملفٍّ واحد مرتَّبٍ
          بالمسارات.
        </p>
        <button onClick={exportAll} disabled={topics.length === 0} className={`${sGhost} self-start`}>
          صدّر الكرّاس
        </button>
      </Card>

      {(busy || saved) && (
        <p className={`text-center text-xs ${saved ? "text-s-ok" : "text-s-faint"}`}>
          {saved ? "حُفظ" : "جارٍ الحفظ…"}
        </p>
      )}

      <button
        onClick={() => void commit({ owner_name: name, read_font: font, read_size: size })}
        disabled={busy}
        className={`${sPrimary} self-center`}
      >
        احفظ الإعدادات
      </button>
    </div>
  );
}
