"use client";

import { useMemo, useState } from "react";
import type { Income, Skill, Source, SourceSkill, SourceStatus, Step } from "../types";
import { KINDS, STATUS, STATUS_ORDER, STATUS_TONE } from "../types";
import { earnedBySource, nextStep, sortSources, stepProgress } from "../core";
import { money, num } from "../money";
import { Card, Empty, Pips, Tag, rOption, rPrimary } from "../ui";
import { SourceForm } from "./SourceForm";

export function Sources({
  sources,
  skills,
  links,
  income,
  steps,
  onOpen,
  onChanged,
}: {
  sources: Source[];
  skills: Skill[];
  links: SourceSkill[];
  income: Income[];
  steps: Step[];
  onOpen: (s: Source) => void;
  onChanged: () => void;
}) {
  const [filter, setFilter] = useState<SourceStatus | "all">("all");
  const [draft, setDraft] = useState<Partial<Source> | null>(null);

  const earned = useMemo(() => earnedBySource(income), [income]);
  const ordered = useMemo(() => sortSources(sources, earned), [sources, earned]);

  const counts = useMemo(() => {
    const out = new Map<SourceStatus, number>();
    for (const s of sources) out.set(s.status, (out.get(s.status) ?? 0) + 1);
    return out;
  }, [sources]);

  const list = filter === "all" ? ordered : ordered.filter((s) => s.status === filter);

  const skillName = (id: string) => skills.find((k) => k.id === id)?.name ?? "";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setFilter("all")} className={rOption(filter === "all")}>
          الكل <span className="mark">{num(sources.length)}</span>
        </button>
        {STATUS_ORDER.map((s) => {
          const n = counts.get(s) ?? 0;
          if (n === 0 && filter !== s) return null;
          return (
            <button key={s} onClick={() => setFilter(s)} className={rOption(filter === s)}>
              {STATUS[s]} <span className="mark">{num(n)}</span>
            </button>
          );
        })}

        <button
          onClick={() => setDraft({ status: "idea", kind: "service", effort: 3 })}
          className={`${rPrimary} ms-auto`}
        >
          + مورد
        </button>
      </div>

      {list.length === 0 ? (
        <Empty
          title={sources.length === 0 ? "لا موارد بعد" : "لا شيء في هذا الحال"}
          hint={
            sources.length === 0
              ? "اكتب كل ما قد يأتيك منه دخل — ولو كان فكرةً لم تبدأ"
              : "غيّر التصفية"
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {list.map((s) => {
            const got = earned.get(s.id) ?? 0;
            const next = nextStep(s.id, steps);
            const prog = stepProgress(s.id, steps);
            const mySkills = links
              .filter((l) => l.source_id === s.id)
              .map((l) => skillName(l.skill_id))
              .filter(Boolean);

            return (
              <button key={s.id} onClick={() => onOpen(s)} className="text-start">
                <Card className="flex h-full flex-col gap-3 transition-colors hover:bg-r-raised/50">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate text-sm font-bold">{s.name}</span>
                      <span className="truncate text-[11px] text-r-faint">
                        {KINDS[s.kind] ?? s.kind}
                        {s.summary ? ` · ${s.summary}` : ""}
                      </span>
                    </div>
                    <Tag tone={STATUS_TONE[s.status]}>{STATUS[s.status]}</Tag>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <span className="mark text-base font-bold text-r-brand">{money(got)}</span>
                    {Number(s.potential_monthly) > 0 && (
                      <span className="text-[10px] text-r-faint">
                        مُقدَّر <span className="mark">{money(s.potential_monthly)}</span>/شهر
                      </span>
                    )}
                  </div>

                  {prog.total > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="h-1 flex-1 overflow-hidden rounded-full bg-r-raised">
                        <span
                          className="block h-full rounded-full bg-r-brand/70"
                          style={{ width: `${prog.pct}%` }}
                        />
                      </span>
                      <span className="mark shrink-0 text-[10px] text-r-faint">
                        {num(prog.done)}/{num(prog.total)}
                      </span>
                    </div>
                  )}

                  <div className="mt-auto flex flex-col gap-1.5">
                    {next ? (
                      <span className="truncate text-[11px] text-r-dim">
                        التالي: {next.title}
                      </span>
                    ) : (
                      s.status !== "dropped" && (
                        <span className="text-[11px] text-r-warn">لا خطوة تالية</span>
                      )
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[10px] text-r-faint">
                        {mySkills.length ? mySkills.join(" · ") : "بلا مهارة مرتبطة"}
                      </span>
                      <span className="flex shrink-0 items-center gap-1 text-[10px] text-r-faint">
                        جهد
                        <Pips value={s.effort} tone="var(--r-accent)" />
                      </span>
                    </div>
                  </div>
                </Card>
              </button>
            );
          })}
        </div>
      )}

      <SourceForm
        draft={draft}
        skills={skills}
        links={links}
        onChange={setDraft}
        onClose={() => setDraft(null)}
        onSaved={onChanged}
      />
    </div>
  );
}
