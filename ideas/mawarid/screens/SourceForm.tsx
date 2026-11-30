"use client";

import { useState } from "react";
import type { Skill, Source, SourceSkill, SourceStatus } from "../types";
import { EFFORTS, KINDS, STATUS, STATUS_ORDER } from "../types";
import { save, setSourceSkills } from "../db";
import { skillsOfSource } from "../core";
import { today } from "../money";
import { Modal } from "../Modal";
import { rField, rGhost, rOption, rPrimary } from "../ui";

/**
 * نافذة المورد — إنشاءً وتحريرًا.
 *
 * المهارات تُحفظ بعد المورد لا معه: الربط يحتاج معرّفًا، والمورد
 * الجديد لا معرّف له حتى يُكتب.
 */
export function SourceForm({
  draft,
  skills,
  links,
  onChange,
  onClose,
  onSaved,
}: {
  draft: Partial<Source> | null;
  skills: Skill[];
  links: SourceSkill[];
  onChange: (d: Partial<Source> | null) => void;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<Set<string> | null>(null);

  if (!draft) return null;

  const chosen = picked ?? (draft.id ? skillsOfSource(draft.id, links) : new Set<string>());

  const set = (p: Partial<Source>) => onChange({ ...draft, ...p });

  const toggleSkill = (id: string) => {
    const next = new Set(chosen);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPicked(next);
  };

  const close = () => {
    setPicked(null);
    onClose();
  };

  const submit = async () => {
    const name = (draft.name ?? "").trim();
    if (!name) return;
    setBusy(true);
    try {
      const row = (await save("mor_sources", {
        ...(draft.id ? { id: draft.id } : {}),
        name,
        kind: draft.kind ?? "service",
        status: draft.status ?? "idea",
        summary: (draft.summary ?? "").trim() || null,
        potential_monthly: Number(draft.potential_monthly) || 0,
        effort: Number(draft.effort) || 3,
        started_on: draft.started_on || null,
        notes: (draft.notes ?? "").trim() || null,
        sort_order: Number(draft.sort_order) || 0,
      })) as { id: string };

      await setSourceSkills(row.id, [...chosen]);
      setPicked(null);
      onChange(null);
      onSaved();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={close}
      title={<h2 className="text-sm font-semibold">{draft.id ? "تعديل مورد" : "مورد جديد"}</h2>}
      footer={
        <div className="flex gap-2">
          <button
            onClick={() => void submit()}
            disabled={busy || !(draft.name ?? "").trim()}
            className={`${rPrimary} flex-1`}
          >
            {busy ? "جارٍ الحفظ…" : "احفظ"}
          </button>
          <button onClick={close} className={rGhost}>
            إلغاء
          </button>
        </div>
      }
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-r-dim">الاسم</span>
        <input
          autoFocus
          value={draft.name ?? ""}
          onChange={(e) => set({ name: e.target.value })}
          placeholder="تصميم هويّات، بيع قوالب، تدريب…"
          className={rField}
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-r-dim">سطرٌ يعرّفه</span>
        <input
          value={draft.summary ?? ""}
          onChange={(e) => set({ summary: e.target.value })}
          placeholder="ما هو بالضبط، ولمن"
          className={rField}
        />
      </label>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-r-dim">النوع</span>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(KINDS).map(([k, label]) => (
            <button key={k} onClick={() => set({ kind: k })} className={rOption(draft.kind === k)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-r-dim">الحال</span>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_ORDER.map((s) => (
            <button
              key={s}
              onClick={() =>
                set({
                  status: s as SourceStatus,
                  /** أوّل ما يصير قيد التجهيز يُؤرَّخ بدؤه، إن لم يكن مؤرَّخًا */
                  started_on:
                    draft.started_on || (s === "preparing" || s === "earning" ? today() : null),
                })
              }
              className={rOption(draft.status === s)}
            >
              {STATUS[s]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-r-dim">تقديرٌ شهريّ</span>
          <input
            type="number"
            min={0}
            value={draft.potential_monthly ?? 0}
            onChange={(e) => set({ potential_monthly: Number(e.target.value) || 0 })}
            className={`${rField} mark`}
          />
          <span className="text-[10px] text-r-faint">كم قد يدرّ لو قام — تقديرٌ لا وعد</span>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-r-dim">البدء</span>
          <input
            type="date"
            value={draft.started_on ?? ""}
            onChange={(e) => set({ started_on: e.target.value || null })}
            className={`${rField} mark`}
          />
        </label>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-r-dim">
          الجهد — {EFFORTS[Number(draft.effort) || 3]}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {[1, 2, 3, 4, 5].map((v) => (
            <button key={v} onClick={() => set({ effort: v })} className={rOption(draft.effort === v)}>
              {EFFORTS[v]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-r-dim">المهارات التي يقوم عليها</span>
        {skills.length === 0 ? (
          <p className="text-[11px] text-r-faint">
            لا مهارات مسجّلة بعد — سجّلها في شاشة المهارات ليُعرف أيّها يُثمر.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {skills.map((k) => (
              <button key={k.id} onClick={() => toggleSkill(k.id)} className={rOption(chosen.has(k.id))}>
                {k.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-r-dim">ملاحظات</span>
        <textarea
          rows={3}
          value={draft.notes ?? ""}
          onChange={(e) => set({ notes: e.target.value })}
          className={`${rField} resize-y`}
        />
      </label>
    </Modal>
  );
}
