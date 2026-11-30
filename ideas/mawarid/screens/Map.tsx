"use client";

import { useMemo } from "react";
import type { Income, Skill, Source, SourceSkill, Step } from "../types";
import { STATUS, STATUS_ORDER, STATUS_TONE } from "../types";
import {
  byMonth,
  earnedBySkill,
  earnedBySource,
  nudges,
  potentialTotal,
  sumIncome,
} from "../core";
import { money, monthKey, num, today } from "../money";
import { Card, Empty, rGhost } from "../ui";
import type { SectionKey } from "../nav";

export function Map({
  sources,
  skills,
  links,
  income,
  steps,
  onOpenSource,
  go,
}: {
  sources: Source[];
  skills: Skill[];
  links: SourceSkill[];
  income: Income[];
  steps: Step[];
  onOpenSource: (s: Source) => void;
  go: (s: SectionKey) => void;
}) {
  const months = useMemo(() => byMonth(income), [income]);
  const earned = useMemo(() => earnedBySource(income), [income]);
  const skillEarn = useMemo(() => earnedBySkill(income, links), [income, links]);
  const todo = useMemo(() => nudges(sources, steps, income), [sources, steps, income]);

  const now = monthKey(today());
  const prevDate = new Date();
  prevDate.setMonth(prevDate.getMonth() - 1);
  const prev = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;

  const year = today().slice(0, 4);
  const thisMonth = months.get(now) ?? 0;
  const lastMonth = months.get(prev) ?? 0;
  const thisYear = sumIncome(income.filter((i) => i.earned_on.startsWith(year)));
  const allTime = sumIncome(income);
  const potential = potentialTotal(sources);

  /** ترتيب الموارد بما أدخلت — الستّة الأولى تكفي لتعرف أين المال */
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
        .slice(0, 3),
    [skills, skillEarn],
  );

  const spread = useMemo(() => {
    const live = sources.filter((s) => s.status !== "dropped");
    return STATUS_ORDER.filter((k) => k !== "dropped").map((k) => ({
      key: k,
      n: live.filter((s) => s.status === k).length,
      total: live.length,
    }));
  }, [sources]);

  if (sources.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4">
        <Empty
          title="الخريطة فارغة"
          hint="ابدأ بذكر كل ما قد يأتيك منه دخل — ولو كان فكرةً لم تبدأ بعد. ثم اربط كلًّا منها بمهاراتك وخطواتها."
        />
        <button onClick={() => go("sources")} className={rGhost}>
          أضف أوّل مورد
        </button>
      </div>
    );
  }

  const delta = thisMonth - lastMonth;

  return (
    <div className="flex flex-col gap-5">
      {/* ===== الرقم الذي يتصدّر ===== */}
      <Card>
        <div className="flex flex-col gap-1">
          <span className="text-xs text-r-dim">دخل هذا الشهر</span>
          <span className="mark text-4xl font-bold tabular-nums">{money(thisMonth)}</span>
          {lastMonth > 0 && (
            <span
              className="text-xs"
              style={{ color: delta >= 0 ? "var(--r-ok)" : "var(--r-danger)" }}
            >
              {delta >= 0 ? "أعلى من" : "أقلّ من"} الشهر الماضي بـ
              <span className="mark"> {money(Math.abs(delta))}</span>
            </span>
          )}
        </div>

        <div className="mt-4 grid max-w-3xl grid-cols-2 border-t border-r-line pt-4 sm:grid-cols-4">
          <Figure label="الشهر الماضي" value={money(lastMonth)} />
          <Figure label={`سنة ${year}`} value={money(thisYear)} divider />
          <Figure label="منذ البداية" value={money(allTime)} divider />
          <Figure label="مقدَّر شهريًّا" value={money(potential)} divider faint />
        </div>
      </Card>

      {/**
       * اللوحات الأربع في شبكةٍ لا في أشرطةٍ متتابعة.
       * الشريط الممتدّ عبر شاشةٍ عريضة يضع طرفيه بعيدين وبينهما
       * فراغ، فيُقرأ مفكّكًا. والشبكة تملأ العرض بما يفيد.
       */}
      <div className="grid items-start gap-5 xl:grid-cols-2">
      {/* ===== ما يحتاج التفاتًا ===== */}
      {todo.length > 0 && (
        <Card className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold text-r-dim">ما يحتاج التفاتًا</h3>
            <span className="mark text-[11px] text-r-faint">{num(todo.length)}</span>
          </div>

          <div className="flex flex-col divide-y divide-r-line">
            {todo.slice(0, 5).map((n) => (
              <button
                key={`${n.kind}:${n.source.id}`}
                onClick={() => onOpenSource(n.source)}
                className="flex items-center gap-3 py-2.5 text-start transition-colors hover:text-r-brand"
              >
                <span
                  className="size-1.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      n.kind === "overdue"
                        ? "var(--r-danger)"
                        : n.kind === "quiet"
                          ? "var(--r-info)"
                          : n.kind === "no-step"
                            ? "var(--r-warn)"
                            : "var(--r-faint)",
                  }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium">{n.source.name}</span>
                  <span className="block truncate text-[11px] text-r-faint">
                    {n.kind === "overdue" &&
                      `${n.step?.title} — تأخّرت ${num(n.days ?? 0)} يومًا`}
                    {n.kind === "quiet" &&
                      `حالُه (يدرّ) ولم يدخل منه شيء منذ ${num(n.days ?? 0)} يومًا`}
                    {n.kind === "no-step" && "لا خطوة تالية — ما الذي بعده؟"}
                    {n.kind === "stale" && `فكرةٌ لم تُمسّ منذ ${num(n.days ?? 0)} يومًا`}
                  </span>
                </span>
              </button>
            ))}
          </div>

          {todo.length > 5 && (
            <button onClick={() => go("steps")} className="self-start text-[11px] text-r-brand">
              وبقيّتها في الخطوات ←
            </button>
          )}
        </Card>
      )}

      {/* ===== أين يأتي المال ===== */}
      {ranked.length > 0 && (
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
      )}

      {/* ===== أين تقف مواردك ===== */}
      <Card className="flex flex-col gap-3">
        <h3 className="text-xs font-semibold text-r-dim">أين تقف مواردك</h3>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-r-raised">
          {spread.map(
            (s) =>
              s.n > 0 && (
                <span
                  key={s.key}
                  title={`${STATUS[s.key]} · ${num(s.n)}`}
                  style={{
                    width: `${(s.n / Math.max(1, s.total)) * 100}%`,
                    backgroundColor: STATUS_TONE[s.key],
                  }}
                />
              ),
          )}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {spread.map((s) => (
            <span key={s.key} className="flex items-baseline gap-1.5 text-[11px] text-r-dim">
              <span
                className="inline-block size-1.5 rounded-full"
                style={{ backgroundColor: STATUS_TONE[s.key] }}
              />
              {STATUS[s.key]}
              <span className="mark text-r-faint">{num(s.n)}</span>
            </span>
          ))}
        </div>
      </Card>

      {/* ===== أثمرُ مهاراتك ===== */}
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
    </div>
  );
}

function Figure({
  label,
  value,
  divider,
  faint,
}: {
  label: string;
  value: string;
  divider?: boolean;
  faint?: boolean;
}) {
  return (
    <div
      className={
        "flex min-w-0 flex-col gap-0.5 px-4 first:ps-0 " + (divider ? "border-s border-r-line" : "")
      }
    >
      <span
        className="mark truncate text-sm font-bold tabular-nums"
        style={{ color: faint ? "var(--r-faint)" : "var(--r-text)" }}
      >
        {value}
      </span>
      <span className="truncate text-[11px] text-r-dim">{label}</span>
    </div>
  );
}
