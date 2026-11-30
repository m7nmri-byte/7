"use client";

import { useState } from "react";
import type { Task } from "./types";
import { patch, remove, save } from "./db";
import { childrenOf, descendants, progressOf } from "./tasks";
import { fmtDate, isOverdue, num, today } from "./format";
import { sField, sPrimary } from "./ui";

/**
 * شجرةُ المهامّ — واحدةٌ تُستعمل في اللوح وداخل المسار معًا.
 *
 * ولو كُتبت مرّتين لافترقتا بعد حين: يُصلَح عطبٌ في إحداهما
 * ويبقى في الأخرى، ويُزاد عمقٌ هنا ولا يُزاد هناك. وقد وقع ذلك
 * فعلًا: كان اللوح لا يعرض إلّا الرئيسة ولا يُضاف منه فرع.
 */

type Mode = "board" | "full";

export function TaskTree({
  topicId,
  tasks,
  parent = null,
  depth = 0,
  mode,
  onChanged,
}: {
  topicId: string;
  /** مهامّ هذا المسار وحده */
  tasks: Task[];
  parent?: string | null;
  depth?: number;
  mode: Mode;
  onChanged: () => void;
}) {
  /** اللوح يعرض ما لم يُنجَز — المنجَز يُرى داخل المسار */
  const kids = childrenOf(tasks, parent).filter((t) => (mode === "board" ? !t.done : true));
  if (kids.length === 0) return null;

  return (
    <div className={depth > 0 ? "flex flex-col gap-1.5 ps-5" : "flex flex-col gap-1.5"}>
      {kids.map((t) => (
        <TaskNode
          key={t.id}
          topicId={topicId}
          task={t}
          tasks={tasks}
          depth={depth}
          mode={mode}
          onChanged={onChanged}
        />
      ))}
    </div>
  );
}

function TaskNode({
  topicId,
  task,
  tasks,
  depth,
  mode,
  onChanged,
}: {
  topicId: string;
  task: Task;
  tasks: Task[];
  depth: number;
  mode: Mode;
  onChanged: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const prog = progressOf(tasks, task.id);
  /** المؤشّر لمن تحته أكثر من فرعٍ واحد — والواحدُ يُقرأ بلا مؤشّر */
  const showBar = prog.total > 1;
  const late = isOverdue(task.due_date, task.done);

  /**
   * الإنجاز ينزل إلى الفروع كلّها.
   * مهمّةٌ أُنجزت وتحتها فروعٌ معلّقة تناقضٌ ظاهر. وأمّا الرجوع
   * فيخصّ صاحبَه وحده: من أعاد فتح مهمّةٍ لا يُراد منه أن يُعيد
   * فتح ما تحتها كلّه.
   */
  const tick = async (next: boolean) => {
    const stamp = next ? today() : null;
    setBusy(true);
    try {
      await patch("msr_tasks", task.id, { done: next, done_on: stamp });
      if (next) {
        for (const d of descendants(tasks, task.id).filter((x) => !x.done)) {
          await patch("msr_tasks", d.id, { done: true, done_on: stamp });
        }
      }
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const addChild = async () => {
    const t = title.trim();
    if (!t) return;
    setBusy(true);
    try {
      await save("msr_tasks", {
        topic_id: topicId,
        parent_id: task.id,
        title: t,
        sort_order: childrenOf(tasks, task.id).length,
      });
      setTitle("");
      setAdding(false);
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const drop = async () => {
    await remove("msr_tasks", task.id);
    onChanged();
  };

  const size = depth === 0 ? "text-xs" : "text-[11px]";
  const dot = depth === 0 ? "size-4" : "size-3.5";

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-start gap-2.5">
        <button
          onClick={() => void tick(!task.done)}
          disabled={busy}
          aria-label={task.done ? "أرجعها" : "أنجزتها"}
          title={task.done ? "أرجعها" : "أنجزتها"}
          className={`mt-0.5 grid ${dot} shrink-0 place-items-center rounded-full border-2 transition-colors hover:bg-s-ok/20`}
          style={{
            borderColor: task.done ? "var(--s-ok)" : late ? "var(--s-danger)" : "var(--s-line)",
            backgroundColor: task.done ? "var(--s-ok)" : "transparent",
          }}
        >
          {task.done && (
            <svg viewBox="0 0 16 16" className="size-2.5" fill="none" stroke="#fff" strokeWidth="2.8">
              <path d="m4 8.4 2.6 2.6L12 5.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>

        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span
            className={`${size} ${task.done ? "text-s-faint line-through" : depth === 0 ? "" : "text-s-dim"}`}
          >
            {task.title}
          </span>

          {/* مؤشّرُ إنجازٍ خاصٌّ بهذه المهمّة — من فروعها كلّها */}
          {showBar && (
            <span className="flex items-center gap-2">
              <span className="h-1 max-w-40 flex-1 overflow-hidden rounded-full bg-s-raised">
                <span
                  className="block h-full rounded-full bg-s-brand/60 transition-[width] duration-500"
                  style={{ width: `${(prog.done / prog.total) * 100}%` }}
                />
              </span>
              <span className="mark shrink-0 text-[10px] text-s-faint">
                {num(prog.done)}/{num(prog.total)}
              </span>
            </span>
          )}

          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-s-faint">
            {task.due_date && (
              <span className="mark" style={{ color: late ? "var(--s-danger)" : undefined }}>
                {fmtDate(task.due_date)}
              </span>
            )}
            <button
              onClick={() => {
                setAdding((v) => !v);
                setTitle("");
              }}
              className="rounded-md bg-s-raised px-1.5 py-0.5 font-medium text-s-dim transition-colors hover:bg-s-brand-soft hover:text-s-brand"
            >
              + فرع
            </button>
            {mode === "full" && (
              <button onClick={() => void drop()} className="transition-colors hover:text-s-danger">
                احذف
              </button>
            )}
          </span>
        </span>
      </div>

      {adding && (
        <div className="flex gap-2 ps-6">
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void addChild();
              if (e.key === "Escape") setAdding(false);
            }}
            placeholder={`فرعٌ تحت «${task.title}»…`}
            spellCheck={false}
            className={`${sField} py-1.5 text-[11px]`}
          />
          <button
            onClick={() => void addChild()}
            disabled={busy || !title.trim()}
            className={`${sPrimary} shrink-0 px-3 py-1.5 text-[11px]`}
          >
            أضف
          </button>
        </div>
      )}

      {/* الإزاحة تقف عند حدٍّ، فلا يضيق السطر بعمق الشجرة */}
      <TaskTree
        topicId={topicId}
        tasks={tasks}
        parent={task.id}
        depth={Math.min(depth + 1, 3)}
        mode={mode}
        onChanged={onChanged}
      />
    </div>
  );
}
