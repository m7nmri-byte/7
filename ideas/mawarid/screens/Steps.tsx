"use client";

import { useMemo, useState } from "react";
import type { Source, Step } from "../types";
import { STATUS_TONE } from "../types";
import { patch, remove } from "../db";
import { isOverdue } from "../core";
import { daysBetween, fmtDate, num, today } from "../money";
import { Empty, rOption } from "../ui";

type Scope = "open" | "overdue" | "soon" | "done";

const SCOPES: [Scope, string][] = [
  ["open", "المفتوحة"],
  ["overdue", "فات موعدها"],
  ["soon", "هذا الأسبوع"],
  ["done", "المنجزة"],
];

/**
 * لوحُ الخطوات عبر الموارد كلّها.
 *
 * داخل كل مورد ترى خطواته، وهنا ترى ما عليك اليوم مهما تفرّقت
 * موارده — فالعمل يُنجَز بالوقت لا بالتصنيف.
 */
export function Steps({
  steps,
  sources,
  onOpenSource,
  onChanged,
}: {
  steps: Step[];
  sources: Source[];
  onOpenSource: (s: Source) => void;
  onChanged: () => void;
}) {
  const [scope, setScope] = useState<Scope>("open");

  const sourceOf = useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);
  const now = today();

  const counts = useMemo(() => {
    const open = steps.filter((s) => !s.done);
    return {
      open: open.length,
      overdue: open.filter(isOverdue).length,
      soon: open.filter(
        (s) => s.due_date && s.due_date >= now && daysBetween(now, s.due_date) <= 7,
      ).length,
      done: steps.filter((s) => s.done).length,
    };
  }, [steps, now]);

  const list = useMemo(() => {
    const open = steps.filter((s) => !s.done);
    const pick =
      scope === "done"
        ? steps.filter((s) => s.done)
        : scope === "overdue"
          ? open.filter(isOverdue)
          : scope === "soon"
            ? open.filter(
                (s) => s.due_date && s.due_date >= now && daysBetween(now, s.due_date) <= 7,
              )
            : open;

    /**
     * المؤرَّخ أسبقُ من غيره، والأقرب موعدًا أسبقُ من الأبعد.
     * وما لا موعد له يأتي بعدهما بترتيبه داخل مورده.
     */
    return [...pick].sort((a, b) => {
      if (scope === "done") return (b.done_on ?? "").localeCompare(a.done_on ?? "");
      if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date);
      if (a.due_date) return -1;
      if (b.due_date) return 1;
      return a.sort_order - b.sort_order;
    });
  }, [steps, scope, now]);

  const toggle = async (s: Step) => {
    await patch("mor_steps", s.id, { done: !s.done, done_on: !s.done ? today() : null });
    onChanged();
  };

  const drop = async (id: string) => {
    await remove("mor_steps", id);
    onChanged();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-1.5">
        {SCOPES.map(([k, label]) => (
          <button key={k} onClick={() => setScope(k)} className={rOption(scope === k)}>
            {label} <span className="mark">{num(counts[k])}</span>
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Empty
          title={scope === "done" ? "لم يُنجز شيء بعد" : "لا خطوات هنا"}
          hint="الخطوات تُضاف من داخل كل مورد"
        />
      ) : (
        <div className="flex flex-col divide-y divide-r-line rounded-2xl border border-r-line bg-r-surface px-4 shadow-r-sm">
          {list.map((s) => {
            const src = sourceOf.get(s.source_id);
            const late = isOverdue(s);
            return (
              <div key={s.id} className="flex items-start gap-3 py-3">
                <button
                  onClick={() => void toggle(s)}
                  aria-label={s.done ? "أرجعها" : "أنجزها"}
                  className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors"
                  style={{
                    borderColor: s.done
                      ? "var(--r-ok)"
                      : late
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
                  <span className={`text-sm ${s.done ? "text-r-faint line-through" : ""}`}>
                    {s.title}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-r-faint">
                    {src && (
                      <button
                        onClick={() => onOpenSource(src)}
                        className="transition-colors hover:text-r-brand"
                        style={{ color: STATUS_TONE[src.status] }}
                      >
                        {src.name}
                      </button>
                    )}
                    {s.done ? (
                      s.done_on && <span className="mark">أُنجزت {fmtDate(s.done_on)}</span>
                    ) : s.due_date ? (
                      <span
                        className="mark"
                        style={{ color: late ? "var(--r-danger)" : undefined }}
                      >
                        {late
                          ? `تأخّرت ${num(daysBetween(s.due_date, now))} يومًا`
                          : fmtDate(s.due_date)}
                      </span>
                    ) : (
                      <span>بلا موعد</span>
                    )}
                  </span>
                </span>

                <button
                  onClick={() => void drop(s.id)}
                  aria-label="احذف"
                  className="shrink-0 px-1 text-r-faint hover:text-r-danger"
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
