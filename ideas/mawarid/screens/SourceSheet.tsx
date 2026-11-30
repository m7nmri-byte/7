"use client";

import { useMemo, useState } from "react";
import type { Income, Skill, Source, SourceSkill, Step } from "../types";
import { EFFORTS, KINDS, STATUS, STATUS_TONE } from "../types";
import { patch, remove, save } from "../db";
import {
  actualMonthly,
  firstIncomeOf,
  isOverdue,
  lastIncomeOf,
  skillsOfSource,
  stepProgress,
  stepsOf,
  sumIncome,
} from "../core";
import { daysBetween, fmtDate, money, num, today } from "../money";
import { Modal } from "../Modal";
import { Empty, Pips, Tag, rDanger, rField, rGhost, rPrimary, rQuiet } from "../ui";

type Tab = "look" | "steps" | "money";

export function SourceSheet({
  source,
  skills,
  links,
  income,
  steps,
  onClose,
  onEdit,
  onChanged,
}: {
  source: Source;
  skills: Skill[];
  links: SourceSkill[];
  income: Income[];
  steps: Step[];
  onClose: () => void;
  onEdit: () => void;
  onChanged: () => void;
}) {
  const [tab, setTab] = useState<Tab>("look");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const [stepTitle, setStepTitle] = useState("");
  const [stepDue, setStepDue] = useState("");
  const [amount, setAmount] = useState("");
  const [earnedOn, setEarnedOn] = useState(today());
  const [note, setNote] = useState("");

  const mine = useMemo(() => income.filter((i) => i.source_id === source.id), [income, source.id]);
  const total = sumIncome(mine);
  const firstGot = firstIncomeOf(mine).get(source.id) ?? null;
  const lastGot = lastIncomeOf(mine).get(source.id) ?? null;
  const mySteps = useMemo(() => stepsOf(source.id, steps), [source.id, steps]);
  const prog = stepProgress(source.id, steps);
  const mySkills = useMemo(() => {
    const ids = skillsOfSource(source.id, links);
    return skills.filter((k) => ids.has(k.id));
  }, [source.id, links, skills]);

  const perMonth = actualMonthly(source.id, income);
  const estimate = Number(source.potential_monthly) || 0;

  const addStep = async () => {
    const t = stepTitle.trim();
    if (!t) return;
    setBusy(true);
    try {
      await save("mor_steps", {
        source_id: source.id,
        title: t,
        due_date: stepDue || null,
        sort_order: mySteps.length,
      });
      setStepTitle("");
      setStepDue("");
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const toggleStep = async (s: Step) => {
    await patch("mor_steps", s.id, {
      done: !s.done,
      done_on: !s.done ? today() : null,
    });
    onChanged();
  };

  const dropStep = async (id: string) => {
    await remove("mor_steps", id);
    onChanged();
  };

  const addIncome = async () => {
    const v = Number(amount);
    if (!v) return;
    setBusy(true);
    try {
      await save("mor_income", {
        source_id: source.id,
        amount: v,
        earned_on: earnedOn,
        note: note.trim() || null,
      });
      setAmount("");
      setNote("");
      /** أوّل دخلٍ ينقل الحال إلى (يدرّ) — فالواقع يسبق التصنيف */
      if (source.status !== "earning") {
        await patch("mor_sources", source.id, { status: "earning" });
      }
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const dropIncome = async (id: string) => {
    await remove("mor_income", id);
    onChanged();
  };

  const dropSource = async () => {
    setBusy(true);
    try {
      await remove("mor_sources", source.id);
      onChanged();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const TABS: [Tab, string][] = [
    ["look", "نظرة"],
    ["steps", `الخطوات ${prog.total ? `(${num(prog.done)}/${num(prog.total)})` : ""}`],
    ["money", `الدخل ${mine.length ? `(${num(mine.length)})` : ""}`],
  ];

  return (
    <Modal
      open
      onClose={onClose}
      title={
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate text-sm font-bold">{source.name}</h2>
            <Tag tone={STATUS_TONE[source.status]}>{STATUS[source.status]}</Tag>
          </div>
          <span className="truncate text-[11px] text-r-faint">
            {KINDS[source.kind] ?? source.kind}
            {source.summary ? ` · ${source.summary}` : ""}
          </span>
        </div>
      }
      footer={
        confirming ? (
          <div className="flex items-center gap-2">
            <span className="flex-1 text-xs text-r-dim">
              يُحذف المورد وخطواته وسجلّ دخله كلّه.
            </span>
            <button onClick={() => void dropSource()} disabled={busy} className={rDanger}>
              احذف
            </button>
            <button onClick={() => setConfirming(false)} className={rQuiet}>
              لا
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button onClick={onEdit} className={rGhost}>
              عدّل
            </button>
            <button onClick={() => setConfirming(true)} className={`${rDanger} ms-auto`}>
              احذف
            </button>
          </div>
        )
      }
    >
      <div className="flex gap-1 rounded-xl border border-r-line bg-r-raised/50 p-1">
        {TABS.map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={
              "flex-1 rounded-lg px-3 py-1.5 text-xs transition-colors " +
              (tab === k ? "bg-r-surface font-semibold text-r-brand shadow-r-sm" : "text-r-dim")
            }
          >
            {label}
          </button>
        ))}
      </div>

      {/* ===================== نظرة ===================== */}
      {tab === "look" && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-0.5 rounded-xl bg-r-raised px-4 py-3">
              <span className="mark text-lg font-bold text-r-brand">{money(total)}</span>
              <span className="text-[11px] text-r-dim">دخلَ منه</span>
            </div>
            <div className="flex flex-col gap-0.5 rounded-xl bg-r-raised px-4 py-3">
              <span className="mark text-lg font-bold">{money(perMonth)}</span>
              <span className="text-[11px] text-r-dim">في الشهر فعلًا</span>
            </div>
          </div>

          {estimate > 0 && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between text-[11px]">
                <span className="text-r-dim">الفعليّ من المقدَّر</span>
                <span className="mark text-r-faint">
                  {money(perMonth)} من {money(estimate)}
                </span>
              </div>
              <span className="h-1.5 overflow-hidden rounded-full bg-r-raised">
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: `${Math.min(100, (perMonth / estimate) * 100)}%`,
                    backgroundColor:
                      perMonth >= estimate ? "var(--r-ok)" : "var(--r-brand)",
                  }}
                />
              </span>
              <p className="text-[10px] leading-relaxed text-r-faint">
                المقارنة على الأشهر التي مرّت منذ أوّل دخل، لا منذ الفكرة — وإلّا ظهر
                كل موردٍ جديد فاشلًا.
              </p>
            </div>
          )}

          <dl className="flex flex-col gap-2 text-xs">
            <Row label="الجهد">
              <span className="flex items-center gap-2">
                <Pips value={source.effort} tone="var(--r-accent)" />
                <span className="text-r-dim">{EFFORTS[source.effort]}</span>
              </span>
            </Row>
            <Row label="البدء">
              <span className="mark text-r-dim">{fmtDate(source.started_on)}</span>
            </Row>
            {firstGot && (
              <Row label="أوّل دخل">
                <span className="mark text-r-dim">{fmtDate(firstGot)}</span>
              </Row>
            )}
            {lastGot && (
              <Row label="آخر دخل">
                <span
                  className="mark"
                  style={{
                    color:
                      daysBetween(lastGot, today()) >= 60
                        ? "var(--r-info)"
                        : "var(--r-dim)",
                  }}
                >
                  {fmtDate(lastGot)}
                </span>
              </Row>
            )}
            {source.started_on && (
              <Row label="منذ">
                <span className="text-r-dim">
                  <span className="mark">{num(daysBetween(source.started_on, today()))}</span> يومًا
                </span>
              </Row>
            )}
            <Row label="المهارات">
              {mySkills.length ? (
                <span className="flex flex-wrap justify-end gap-1">
                  {mySkills.map((k) => (
                    <span
                      key={k.id}
                      className="rounded-full bg-r-brand-soft px-2 py-0.5 text-[11px] text-r-brand"
                    >
                      {k.name}
                    </span>
                  ))}
                </span>
              ) : (
                <span className="text-r-faint">بلا مهارة مرتبطة</span>
              )}
            </Row>
          </dl>

          {source.notes && (
            <p className="whitespace-pre-wrap rounded-xl bg-r-raised p-3 text-xs leading-relaxed text-r-dim">
              {source.notes}
            </p>
          )}
        </div>
      )}

      {/* ===================== الخطوات ===================== */}
      {tab === "steps" && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <input
              value={stepTitle}
              onChange={(e) => setStepTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void addStep()}
              placeholder="الخطوة التالية"
              className={`${rField} min-w-40 flex-1`}
            />
            <input
              type="date"
              value={stepDue}
              onChange={(e) => setStepDue(e.target.value)}
              className={`${rField} mark max-w-40`}
            />
            <button onClick={() => void addStep()} disabled={busy || !stepTitle.trim()} className={rPrimary}>
              أضف
            </button>
          </div>

          {mySteps.length === 0 ? (
            <Empty title="لا خطوات" hint="اكتب أصغر خطوةٍ تُقرّبك — لا الخطّة كلّها" />
          ) : (
            <div className="flex flex-col divide-y divide-r-line">
              {mySteps.map((s) => (
                <div key={s.id} className="flex items-start gap-3 py-2.5">
                  <button
                    onClick={() => void toggleStep(s)}
                    aria-label={s.done ? "أرجعها" : "أنجزها"}
                    className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors"
                    style={{
                      borderColor: s.done
                        ? "var(--r-ok)"
                        : isOverdue(s)
                          ? "var(--r-danger)"
                          : "var(--r-line)",
                      backgroundColor: s.done ? "var(--r-ok)" : "transparent",
                    }}
                  >
                    {s.done && (
                      <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="#fff" strokeWidth="2.4">
                        <path d="m4 8.4 2.6 2.6L12 5.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>

                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className={`text-xs ${s.done ? "text-r-faint line-through" : ""}`}>
                      {s.title}
                    </span>
                    {(s.due_date || s.done_on) && (
                      <span
                        className="mark text-[10px]"
                        style={{
                          color: isOverdue(s) ? "var(--r-danger)" : "var(--r-faint)",
                        }}
                      >
                        {s.done
                          ? `أُنجزت ${fmtDate(s.done_on)}`
                          : isOverdue(s)
                            ? `فات موعدها ${fmtDate(s.due_date)}`
                            : fmtDate(s.due_date)}
                      </span>
                    )}
                  </span>

                  <button
                    onClick={() => void dropStep(s.id)}
                    aria-label="احذف"
                    className="shrink-0 px-1 text-r-faint hover:text-r-danger"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================== الدخل ===================== */}
      {tab === "money" && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="المبلغ"
              className={`${rField} mark max-w-32`}
            />
            <input
              type="date"
              value={earnedOn}
              onChange={(e) => setEarnedOn(e.target.value)}
              className={`${rField} mark max-w-40`}
            />
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ملاحظة"
              className={`${rField} min-w-32 flex-1`}
            />
            <button onClick={() => void addIncome()} disabled={busy || !Number(amount)} className={rPrimary}>
              سجّل
            </button>
          </div>

          {mine.length === 0 ? (
            <Empty title="لم يدخل منه شيء بعد" hint="سجّل أوّل مبلغ حين يأتي — ولو كان صغيرًا" />
          ) : (
            <>
              <div className="flex items-baseline justify-between rounded-xl bg-r-raised px-4 py-2.5">
                <span className="text-xs text-r-dim">المجموع</span>
                <span className="mark text-sm font-bold text-r-brand">{money(total)}</span>
              </div>

              <div className="flex flex-col divide-y divide-r-line">
                {mine.map((i) => (
                  <div key={i.id} className="flex items-center gap-3 py-2.5">
                    <span className="mark w-24 shrink-0 text-xs text-r-faint">
                      {fmtDate(i.earned_on)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-xs text-r-dim">
                      {i.note ?? ""}
                    </span>
                    <span className="mark shrink-0 text-xs font-semibold">{money(i.amount)}</span>
                    <button
                      onClick={() => void dropIncome(i.id)}
                      aria-label="احذف"
                      className="shrink-0 px-1 text-r-faint hover:text-r-danger"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="shrink-0 text-r-faint">{label}</dt>
      <dd className="min-w-0 text-end">{children}</dd>
    </div>
  );
}
