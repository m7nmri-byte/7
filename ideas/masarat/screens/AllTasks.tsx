"use client";

import { useMemo, useState } from "react";
import type { Task, Topic } from "../types";
import { patch } from "../db";
import { daysBetween, fmtDate, isOverdue, num, today } from "../format";
import { Empty, sOption } from "../ui";

type Scope = "open" | "overdue" | "done";

const SCOPES: [Scope, string][] = [
  ["open", "المفتوحة"],
  ["overdue", "فات موعدها"],
  ["done", "المنجزة"],
];

/**
 * المهامّ عبر المسارات كلّها.
 *
 * داخل المسار ترى مهامّه، وهنا ترى ما عليك اليوم مهما تفرّقت
 * مساراته — فالعمل يُنجَز بالوقت لا بالموضوع.
 */
export function AllTasks({
  tasks,
  topics,
  onOpenTopic,
  onChanged,
}: {
  tasks: Task[];
  topics: Topic[];
  onOpenTopic: (t: Topic) => void;
  onChanged: () => void;
}) {
  const [scope, setScope] = useState<Scope>("open");
  const now = today();

  const topicOf = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics]);
  const parentOf = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);

  const counts = useMemo(() => {
    const open = tasks.filter((t) => !t.done);
    return {
      open: open.length,
      overdue: open.filter((t) => isOverdue(t.due_date, t.done)).length,
      done: tasks.filter((t) => t.done).length,
    };
  }, [tasks]);

  const list = useMemo(() => {
    const pick =
      scope === "done"
        ? tasks.filter((t) => t.done)
        : scope === "overdue"
          ? tasks.filter((t) => isOverdue(t.due_date, t.done))
          : tasks.filter((t) => !t.done);

    return [...pick].sort((a, b) => {
      if (scope === "done") return (b.done_on ?? "").localeCompare(a.done_on ?? "");
      if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date);
      if (a.due_date) return -1;
      if (b.due_date) return 1;
      return a.sort_order - b.sort_order;
    });
  }, [tasks, scope]);

  const tick = async (t: Task) => {
    await patch("msr_tasks", t.id, { done: !t.done, done_on: !t.done ? now : null });
    onChanged();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-1.5">
        {SCOPES.map(([k, label]) => (
          <button key={k} onClick={() => setScope(k)} className={sOption(scope === k)}>
            {label} <span className="mark">{num(counts[k])}</span>
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Empty
          title={scope === "done" ? "لم يُنجز شيء بعد" : "لا مهامّ هنا"}
          hint="المهامّ تُضاف من داخل كل مسار، أو من لوح المسارات"
        />
      ) : (
        <div className="flex flex-col divide-y divide-s-line rounded-2xl border border-s-line bg-s-surface px-4 shadow-s-sm">
          {list.map((t) => {
            const topic = topicOf.get(t.topic_id);
            const parent = t.parent_id ? parentOf.get(t.parent_id) : null;
            const late = isOverdue(t.due_date, t.done);
            return (
              <div key={t.id} className="flex items-start gap-3 py-3">
                <button
                  onClick={() => void tick(t)}
                  aria-label={t.done ? "أرجعها" : "أنجزتها"}
                  className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border-2 transition-colors"
                  style={{
                    borderColor: t.done ? "var(--s-ok)" : late ? "var(--s-danger)" : "var(--s-line)",
                    backgroundColor: t.done ? "var(--s-ok)" : "transparent",
                  }}
                >
                  {t.done && (
                    <svg viewBox="0 0 16 16" className="size-2.5" fill="none" stroke="#fff" strokeWidth="2.6">
                      <path d="m4 8.4 2.6 2.6L12 5.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>

                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={`text-sm ${t.done ? "text-s-faint line-through" : ""}`}>
                    {t.title}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-3 text-[11px] text-s-faint">
                    {topic && (
                      <button
                        onClick={() => onOpenTopic(topic)}
                        className="font-medium text-s-brand/80 transition-colors hover:text-s-brand"
                      >
                        {topic.title}
                      </button>
                    )}
                    {parent && <span>تحت: {parent.title}</span>}
                    {t.done
                      ? t.done_on && <span className="mark">أُنجزت {fmtDate(t.done_on)}</span>
                      : t.due_date && (
                          <span
                            className="mark"
                            style={{ color: late ? "var(--s-danger)" : undefined }}
                          >
                            {late
                              ? `تأخّرت ${num(daysBetween(t.due_date, now))} يومًا`
                              : fmtDate(t.due_date)}
                          </span>
                        )}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
