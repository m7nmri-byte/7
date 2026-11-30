"use client";

import { useMemo, useState } from "react";
import type { Income, Skill, Source, SourceSkill } from "../types";
import { LEVELS } from "../types";
import { patch, remove, save } from "../db";
import { earnedBySkill, idleSkills, sourcesOfSkill } from "../core";
import { money, num } from "../money";
import { Modal } from "../Modal";
import { Card, Empty, Pips, rDanger, rField, rGhost, rOption, rPrimary, rQuiet } from "../ui";

export function Skills({
  skills,
  sources,
  links,
  income,
  onOpenSource,
  onChanged,
}: {
  skills: Skill[];
  sources: Source[];
  links: SourceSkill[];
  income: Income[];
  onOpenSource: (s: Source) => void;
  onChanged: () => void;
}) {
  const [draft, setDraft] = useState<Partial<Skill> | null>(null);

  const earned = useMemo(() => earnedBySkill(income, links), [income, links]);

  const rows = useMemo(
    () =>
      skills
        .map((k) => {
          const ids = sourcesOfSkill(k.id, links);
          return {
            skill: k,
            sources: sources.filter((s) => ids.has(s.id)),
            earned: earned.get(k.id) ?? 0,
          };
        })
        .sort((a, b) => b.earned - a.earned || b.skill.level - a.skill.level ||
          a.skill.name.localeCompare(b.skill.name, "ar")),
    [skills, sources, links, earned],
  );

  const idle = useMemo(() => idleSkills(skills, links), [skills, links]);
  const top = rows[0]?.earned ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-lg text-xs leading-relaxed text-r-dim">
          المهارة لا تُقاس بشهادةٍ بل بما أثمرت. ودخل المورد يُقسَم على مهاراته
          بالسويّة — فلا يُنسب كاملًا لكلٍّ منها ويصير المجموع أضعاف الحقيقة.
        </p>
        <button onClick={() => setDraft({ level: 3, years: 0 })} className={rPrimary}>
          + مهارة
        </button>
      </div>

      {rows.length === 0 ? (
        <Empty title="لا مهارات بعد" hint="اكتب ما تُحسنه، ثم اربطه بالموارد التي يخدمها" />
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {rows.map(({ skill: k, sources: used, earned: got }) => (
            <Card key={k.id} className="flex flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <button
                  onClick={() => setDraft(k)}
                  className="flex min-w-0 flex-col gap-1 text-start"
                >
                  <span className="truncate text-sm font-bold">{k.name}</span>
                  <span className="flex items-center gap-2 text-[11px] text-r-faint">
                    <Pips value={k.level} />
                    {LEVELS[k.level]}
                    {Number(k.years) > 0 && (
                      <>
                        · <span className="mark">{num(k.years)}</span> سنة
                      </>
                    )}
                  </span>
                </button>

                <div className="flex flex-col items-end gap-0.5">
                  <span className="mark text-sm font-bold text-r-brand">{money(got)}</span>
                  <span className="text-[10px] text-r-faint">
                    {used.length ? (
                      <>
                        في <span className="mark">{num(used.length)}</span> مورد
                      </>
                    ) : (
                      "بلا مورد"
                    )}
                  </span>
                </div>
              </div>

              {top > 0 && (
                <span className="h-1 overflow-hidden rounded-full bg-r-raised">
                  <span
                    className="block h-full rounded-full bg-r-brand/60"
                    style={{ width: `${(got / top) * 100}%` }}
                  />
                </span>
              )}

              {used.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {used.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => onOpenSource(s)}
                      className="rounded-full bg-r-raised px-2.5 py-1 text-[11px] text-r-dim transition-colors hover:text-r-brand"
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              )}

              {k.notes && <p className="text-[11px] leading-relaxed text-r-faint">{k.notes}</p>}
            </Card>
          ))}
        </div>
      )}

      {idle.length > 0 && (
        <p className="rounded-xl bg-r-warn/10 px-4 py-3 text-xs leading-relaxed text-r-warn">
          <span className="mark">{num(idle.length)}</span>{" "}
          {idle.length === 1 ? "مهارة لا يقوم عليها مورد" : "مهارة لا يقوم عليها مورد"}:{" "}
          {idle.map((k) => k.name).join("، ")} — طاقةٌ معطّلة، أو بابٌ لم يُفتح بعد.
        </p>
      )}

      <SkillForm
        draft={draft}
        onChange={setDraft}
        onClose={() => setDraft(null)}
        onSaved={onChanged}
      />
    </div>
  );
}

function SkillForm({
  draft,
  onChange,
  onClose,
  onSaved,
}: {
  draft: Partial<Skill> | null;
  onChange: (d: Partial<Skill> | null) => void;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (!draft) return null;

  const set = (p: Partial<Skill>) => onChange({ ...draft, ...p });

  const submit = async () => {
    const name = (draft.name ?? "").trim();
    if (!name) return;
    setBusy(true);
    try {
      if (draft.id) {
        await patch("mor_skills", draft.id, {
          name,
          level: Number(draft.level) || 3,
          years: Number(draft.years) || 0,
          notes: (draft.notes ?? "").trim() || null,
        });
      } else {
        await save("mor_skills", {
          name,
          level: Number(draft.level) || 3,
          years: Number(draft.years) || 0,
          notes: (draft.notes ?? "").trim() || null,
        });
      }
      onChange(null);
      onSaved();
    } finally {
      setBusy(false);
    }
  };

  const drop = async () => {
    if (!draft.id) return;
    setBusy(true);
    try {
      await remove("mor_skills", draft.id);
      onChange(null);
      onSaved();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={<h2 className="text-sm font-semibold">{draft.id ? "تعديل مهارة" : "مهارة جديدة"}</h2>}
      footer={
        confirming ? (
          <div className="flex items-center gap-2">
            <span className="flex-1 text-xs text-r-dim">تُحذف المهارة وتُفكّ عن مواردها.</span>
            <button onClick={() => void drop()} disabled={busy} className={rDanger}>
              احذف
            </button>
            <button onClick={() => setConfirming(false)} className={rQuiet}>
              لا
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => void submit()}
              disabled={busy || !(draft.name ?? "").trim()}
              className={`${rPrimary} flex-1`}
            >
              {busy ? "جارٍ الحفظ…" : "احفظ"}
            </button>
            {draft.id && (
              <button onClick={() => setConfirming(true)} className={rDanger}>
                احذف
              </button>
            )}
            <button onClick={onClose} className={rGhost}>
              إلغاء
            </button>
          </div>
        )
      }
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-r-dim">المهارة</span>
        <input
          autoFocus
          value={draft.name ?? ""}
          onChange={(e) => set({ name: e.target.value })}
          placeholder="تصميم، كتابة، برمجة، تفاوض…"
          className={rField}
        />
      </label>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-r-dim">المستوى — {LEVELS[Number(draft.level) || 3]}</span>
        <div className="flex flex-wrap gap-1.5">
          {[1, 2, 3, 4, 5].map((v) => (
            <button key={v} onClick={() => set({ level: v })} className={rOption(draft.level === v)}>
              {LEVELS[v]}
            </button>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-r-dim">سنوات الممارسة</span>
        <input
          type="number"
          min={0}
          step="0.5"
          value={draft.years ?? 0}
          onChange={(e) => set({ years: Number(e.target.value) || 0 })}
          className={`${rField} mark max-w-32`}
        />
      </label>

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
