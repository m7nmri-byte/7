"use client";

import { useMemo, useState } from "react";
import type { Income, Skill, Source, SourceSkill, Step } from "../types";
import { STATUS, STATUS_TONE } from "../types";
import { patch, save } from "../db";
import {
  byMonth,
  earnedBySkill,
  earnedBySource,
  isOverdue,
  nudges,
  sortSources,
  stepsOf,
  sumIncome,
} from "../core";
import { fmtDate, money, monthKey, num, today } from "../money";
import { Card, Empty, rField, rGhost, rPrimary } from "../ui";
import type { SectionKey } from "../nav";

/**
 * الخريطة لوحُ عملٍ لا تقرير.
 *
 * كانت أرقامًا ورسومًا، وهي مع دفترٍ في أوّله أصفارٌ وشريطٌ رماديّ
 * لا تقول شيئًا ولا يُفعل بها شيء. وصاحب الموارد يفتح هذا ليعمل:
 * يُعلّم خطوةً أنجزها، ويكتب التالية، ويرى أين وصل في كلّ جانب.
 * فالعمل أوّلًا، والتحليل بعده — ولا يظهر التحليل إلّا حين يكون
 * تحته رقمٌ يحلَّل.
 */
export function Map({
  sources,
  skills,
  links,
  income,
  steps,
  onOpenSource,
  onChanged,
  go,
}: {
  sources: Source[];
  skills: Skill[];
  links: SourceSkill[];
  income: Income[];
  steps: Step[];
  onOpenSource: (s: Source) => void;
  onChanged: () => void;
  go: (s: SectionKey) => void;
}) {
  const earned = useMemo(() => earnedBySource(income), [income]);
  const months = useMemo(() => byMonth(income), [income]);
  const skillEarn = useMemo(() => earnedBySkill(income, links), [income, links]);
  const todo = useMemo(() => nudges(sources, steps, income), [sources, steps, income]);

  /** الحيّة وحدها على اللوح — والمصروف عنه لا يُعمل عليه */
  const board = useMemo(
    () => sortSources(sources.filter((s) => s.status !== "dropped"), earned),
    [sources, earned],
  );

  const thisMonth = months.get(monthKey(today())) ?? 0;
  const allTime = sumIncome(income);

  const tally = useMemo(() => {
    const done = steps.filter((s) => s.done).length;
    return { done, total: steps.length };
  }, [steps]);

  const ranked = useMemo(
    () =>
      sources
        .map((s) => ({ source: s, got: earned.get(s.id) ?? 0 }))
        .filter((r) => r.got > 0)
        .sort((a, b) => b.got - a.got)
        .slice(0, 6),
    [sources, earned],
  );

  const topSkills = useMemo(
    () =>
      skills
        .map((k) => ({ skill: k, got: skillEarn.get(k.id) ?? 0 }))
        .filter((r) => r.got > 0)
        .sort((a, b) => b.got - a.got)
        .slice(0, 4),
    [skills, skillEarn],
  );

  if (sources.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4">
        <Empty
          title="الخريطة فارغة"
          hint="ابدأ بذكر كل ما قد يأتيك منه دخل — ولو كان فكرةً لم تبدأ بعد. ثم اكتب تحت كلٍّ خطوته التالية."
        />
        <button onClick={() => go("sources")} className={rGhost}>
          أضف أوّل مورد
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* ===== سطرٌ واحد يجمع ما يهمّ ===== */}
      <section className="flex flex-wrap items-baseline gap-x-5 gap-y-1.5 rounded-2xl border border-r-line bg-r-surface px-4 py-3 text-xs shadow-r-sm">
        <span className="flex items-baseline gap-1.5">
          <span className="text-r-faint">هذا الشهر</span>
          <span className="mark font-bold text-r-brand">{money(thisMonth)}</span>
        </span>
        <span className="flex items-baseline gap-1.5">
          <span className="text-r-faint">منذ البداية</span>
          <span className="mark font-semibold">{money(allTime)}</span>
        </span>
        <span className="flex items-baseline gap-1.5">
          <span className="text-r-faint">الخطوات</span>
          <span className="mark font-semibold">
            {num(tally.done)}/{num(tally.total)}
          </span>
        </span>
        <span className="flex-1" />
        <button onClick={() => go("sources")} className="text-[11px] font-semibold text-r-brand">
          + مورد
        </button>
      </section>

      {/* ===== ما يحتاج التفاتًا ===== */}
      {todo.length > 0 && (
        <section className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-2xl border border-r-warn/30 bg-r-warn/5 px-4 py-2.5">
          <span className="text-[11px] font-semibold text-r-warn">يحتاج التفاتًا</span>
          {todo.slice(0, 4).map((n) => (
            <button
              key={`${n.kind}:${n.source.id}`}
              onClick={() => onOpenSource(n.source)}
              className="text-[11px] text-r-dim transition-colors hover:text-r-brand"
            >
              {n.source.name}
              <span className="text-r-faint">
                {" — "}
                {n.kind === "overdue" && `تأخّرت ${num(n.days ?? 0)} يومًا`}
                {n.kind === "quiet" && `سكت ${num(n.days ?? 0)} يومًا`}
                {n.kind === "no-step" && "لا خطوة تالية"}
                {n.kind === "stale" && `لم تُمسّ ${num(n.days ?? 0)} يومًا`}
              </span>
            </button>
          ))}
        </section>
      )}

      {/* ===== اللوح: كل مورد وخطواته ===== */}
      <div className="grid items-start gap-4 xl:grid-cols-2">
        {board.map((s) => (
          <BoardCard
            key={s.id}
            source={s}
            steps={steps}
            earned={earned.get(s.id) ?? 0}
            onOpen={() => onOpenSource(s)}
            onChanged={onChanged}
          />
        ))}
      </div>

      {/* ===== التحليل — لا يظهر إلّا حين يكون تحته رقم ===== */}
      {ranked.length > 0 && (
        <div className="grid items-start gap-4 xl:grid-cols-2">
          <Card className="flex flex-col gap-3">
            <h3 className="text-xs font-semibold text-r-dim">من أين يأتي</h3>
            <div className="flex flex-col gap-2.5">
              {ranked.map(({ source: s, got }) => (
                <button
                  key={s.id}
                  onClick={() => onOpenSource(s)}
                  className="flex items-center gap-3 text-start"
                >
                  <span className="w-28 shrink-0 truncate text-xs">{s.name}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-r-raised">
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${(got / ranked[0].got) * 100}%`,
                        backgroundColor: STATUS_TONE[s.status],
                      }}
                    />
                  </span>
                  <span className="mark w-24 shrink-0 text-end text-[11px] text-r-dim">
                    {money(got)}
                  </span>
                </button>
              ))}
            </div>
          </Card>

          {topSkills.length > 0 && (
            <Card className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-semibold text-r-dim">أثمرُ مهاراتك</h3>
                <button onClick={() => go("skills")} className="text-[11px] text-r-brand">
                  الكل ←
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {topSkills.map(({ skill, got }) => (
                  <span
                    key={skill.id}
                    className="flex items-baseline gap-2 rounded-xl bg-r-brand-soft px-3 py-2"
                  >
                    <span className="text-xs font-medium text-r-brand">{skill.name}</span>
                    <span className="mark text-[11px] text-r-brand/70">{money(got)}</span>
                  </span>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * بطاقة مورد على اللوح: حالُه، وما أدخله، وخطواته مفتوحةً
 * تُعلَّم في مكانها، وسطرٌ يُكتب فيه ما بعدها.
 *
 * والإضافة والتعليم هنا لا في نافذةٍ تُفتح: من يفتح هذه الشاشة
 * ليعمل، لا ليقرأ ثمّ ينقر نقرتين ليعمل.
 */
function BoardCard({
  source,
  steps,
  earned,
  onOpen,
  onChanged,
}: {
  source: Source;
  steps: Step[];
  earned: number;
  onOpen: () => void;
  onChanged: () => void;
}) {
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const mine = useMemo(() => stepsOf(source.id, steps), [source.id, steps]);
  const open = mine.filter((s) => !s.done);
  const done = mine.length - open.length;
  const pct = mine.length ? (done / mine.length) * 100 : 0;

  const add = async () => {
    const t = title.trim();
    if (!t) return;
    setBusy(true);
    try {
      await save("mor_steps", {
        source_id: source.id,
        title: t,
        sort_order: mine.length,
      });
      setTitle("");
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const tick = async (s: Step) => {
    await patch("mor_steps", s.id, { done: true, done_on: today() });
    onChanged();
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <button onClick={onOpen} className="flex min-w-0 flex-col gap-0.5 text-start">
          <span className="truncate text-sm font-bold transition-colors hover:text-r-brand">
            {source.name}
          </span>
          <span className="flex items-center gap-1.5 text-[11px] text-r-faint">
            <span
              className="inline-block size-1.5 rounded-full"
              style={{ backgroundColor: STATUS_TONE[source.status] }}
            />
            {STATUS[source.status]}
          </span>
        </button>
        <span className="mark shrink-0 text-sm font-bold text-r-brand">{money(earned)}</span>
      </div>

      {mine.length > 0 && (
        <div className="flex items-center gap-2">
          <span className="h-1 flex-1 overflow-hidden rounded-full bg-r-raised">
            <span
              className="block h-full rounded-full bg-r-brand/70 transition-[width] duration-500"
              style={{ width: `${pct}%` }}
            />
          </span>
          <span className="mark shrink-0 text-[10px] text-r-faint">
            {num(done)}/{num(mine.length)}
          </span>
        </div>
      )}

      {open.length > 0 ? (
        <div className="flex flex-col divide-y divide-r-line">
          {open.slice(0, 5).map((s) => (
            <div key={s.id} className="flex items-start gap-2.5 py-2">
              <button
                onClick={() => void tick(s)}
                aria-label="أنجزتها"
                title="أنجزتها"
                className="mt-0.5 size-4 shrink-0 rounded-full border-2 transition-colors hover:bg-r-ok/20"
                style={{ borderColor: isOverdue(s) ? "var(--r-danger)" : "var(--r-line)" }}
              />
              <span className="min-w-0 flex-1 text-xs">{s.title}</span>
              {s.due_date && (
                <span
                  className="mark shrink-0 text-[10px]"
                  style={{ color: isOverdue(s) ? "var(--r-danger)" : "var(--r-faint)" }}
                >
                  {fmtDate(s.due_date)}
                </span>
              )}
            </div>
          ))}

          {open.length > 5 && (
            <button
              onClick={onOpen}
              className="py-2 text-start text-[11px] text-r-faint transition-colors hover:text-r-brand"
            >
              وغيرها {num(open.length - 5)} ←
            </button>
          )}
        </div>
      ) : (
        <p className="text-[11px] text-r-faint">
          {mine.length > 0 ? "أُنجزت خطواته كلّها — ما الذي بعده؟" : "لا خطوات بعد"}
        </p>
      )}

      <div className="flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void add()}
          placeholder="الخطوة التالية…"
          className={`${rField} py-2 text-xs`}
        />
        {title.trim() && (
          <button onClick={() => void add()} disabled={busy} className={`${rPrimary} shrink-0 py-2`}>
            أضف
          </button>
        )}
      </div>
    </Card>
  );
}
