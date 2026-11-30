"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Note, Task, Topic } from "../types";
import { patch, remove, save } from "../db";
import { fmtStamp, num, since, words } from "../format";
import { Card, Empty, sField, sGhost, sPrimary, sQuiet } from "../ui";
import { TaskTree } from "../TaskTree";
import { treeProgress } from "../tasks";

export function TopicView({
  topic,
  notes,
  tasks,
  onBack,
  onEdit,
  onChanged,
}: {
  topic: Topic;
  notes: Note[];
  tasks: Task[];
  onBack: () => void;
  onEdit: () => void;
  onChanged: () => void;
}) {
  const mine = useMemo(
    () =>
      notes
        .filter((n) => n.topic_id === topic.id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [notes, topic.id],
  );

  const all = useMemo(() => tasks.filter((t) => t.topic_id === topic.id), [tasks, topic.id]);
  const written = mine.reduce((s, n) => s + words(n.body), 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <button onClick={onBack} className="self-start text-[11px] text-s-dim hover:text-s-brand">
            → كل المسارات
          </button>
          <h2 className="truncate text-lg font-bold">{topic.title}</h2>
          {topic.summary && <p className="text-xs text-s-faint">{topic.summary}</p>}
          <p className="text-[11px] text-s-faint">
            <span className="mark">{num(mine.length)}</span> كتابة ·{" "}
            <span className="mark">{num(written)}</span> كلمة
            {mine[0] && <> · آخرها {since(mine[0].created_at)}</>}
          </p>
        </div>

        <button onClick={onEdit} className={sGhost}>
          عدّل المسار
        </button>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Stream topic={topic} notes={mine} onChanged={onChanged} />
        <Tasks topic={topic} tasks={all} onChanged={onChanged} />
      </div>
    </div>
  );
}

/* ===================== الكتابة المتّصلة ===================== */

function Stream({
  topic,
  notes,
  onChanged,
}: {
  topic: Topic;
  notes: Note[];
  onChanged: () => void;
}) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);

  /** السطح ينمو بالنصّ، فلا شريط تمرير داخل شريط تمرير */
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(el.scrollHeight, 180)}px`;
  }, [body]);

  const add = async () => {
    if (!body.trim()) return;
    setBusy(true);
    try {
      await save("msr_notes", { topic_id: topic.id, body: body.trim() });
      setBody("");
      onChanged();
      area.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  const commit = async (id: string) => {
    if (!draft.trim()) return;
    await patch("msr_notes", id, { body: draft.trim() });
    setEditing(null);
    onChanged();
  };

  const drop = async (id: string) => {
    await remove("msr_notes", id);
    onChanged();
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-s-line bg-s-surface p-5 shadow-s-sm">
        <textarea
          ref={area}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              void add();
            }
          }}
          placeholder="اكتب في هذا المسار…"
          spellCheck={false}
          style={{ fontSize: "var(--s-size)" }}
          className="s-write min-h-44 w-full resize-none border-0 bg-transparent px-0 text-s-text outline-none placeholder:text-s-faint/60"
        />

        <div className="flex items-center justify-between gap-3 border-t border-s-line pt-3">
          <span className="text-[11px] text-s-faint">
            <span className="mark">{num(words(body))}</span> كلمة
          </span>
          <div className="flex items-center gap-2">
            {body.trim() && (
              <button onClick={() => setBody("")} className={sQuiet}>
                امسح
              </button>
            )}
            <button onClick={() => void add()} disabled={busy || !body.trim()} className={sPrimary}>
              {busy ? "…" : "أضف"}
            </button>
          </div>
        </div>
      </div>

      {notes.length === 0 ? (
        <Empty title="لم يُكتب فيه بعد" hint="اكتب سطرًا واحدًا — والمسار يطول بالقليل المتّصل" />
      ) : (
        <div className="flex flex-col gap-3">
          {notes.map((n) => (
            <article
              key={n.id}
              className="flex flex-col gap-2 rounded-2xl border border-s-line bg-s-surface p-4 shadow-s-sm"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="mark text-[10px] text-s-faint">{fmtStamp(n.created_at)}</span>
                <span className="flex shrink-0 items-center gap-2 text-[10px]">
                  {editing === n.id ? (
                    <>
                      <button
                        onClick={() => void commit(n.id)}
                        className="font-semibold text-s-brand"
                      >
                        احفظ
                      </button>
                      <button onClick={() => setEditing(null)} className="text-s-faint">
                        تراجع
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          setEditing(n.id);
                          setDraft(n.body);
                        }}
                        className="text-s-faint transition-colors hover:text-s-brand"
                      >
                        عدّل
                      </button>
                      <button
                        onClick={() => void drop(n.id)}
                        className="text-s-faint transition-colors hover:text-s-danger"
                      >
                        احذف
                      </button>
                    </>
                  )}
                </span>
              </div>

              {editing === n.id ? (
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={8}
                  spellCheck={false}
                  style={{ fontSize: "var(--s-size)" }}
                  className={`${sField} s-write resize-y`}
                />
              ) : (
                <p style={{ fontSize: "var(--s-size)" }} className="s-write whitespace-pre-wrap text-s-text">
                  {n.body}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

/* ===================== المهامّ: شجرةٌ مفتوحة العمق ===================== */

function Tasks({
  topic,
  tasks,
  onChanged,
}: {
  topic: Topic;
  tasks: Task[];
  onChanged: () => void;
}) {
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const roots = useMemo(() => tasks.filter((t) => !t.parent_id), [tasks]);
  const { done, total } = treeProgress(tasks);

  const addRoot = async () => {
    const t = title.trim();
    if (!t) return;
    setBusy(true);
    try {
      await save("msr_tasks", { topic_id: topic.id, title: t, sort_order: roots.length });
      setTitle("");
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-xs font-semibold text-s-dim">المهامّ</h3>
        {total > 0 && (
          <span className="mark text-[11px] text-s-faint">
            {num(done)}/{num(total)}
          </span>
        )}
      </div>

      {total > 1 && (
        <span className="h-1 overflow-hidden rounded-full bg-s-raised">
          <span
            className="block h-full rounded-full bg-s-brand/70 transition-[width] duration-500"
            style={{ width: `${(done / total) * 100}%` }}
          />
        </span>
      )}

      <div className="flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void addRoot()}
          placeholder="مهمّة رئيسة…"
          spellCheck={false}
          className={`${sField} py-2 text-xs`}
        />
        {title.trim() && (
          <button onClick={() => void addRoot()} disabled={busy} className={`${sPrimary} shrink-0 py-2`}>
            أضف
          </button>
        )}
      </div>

      {roots.length === 0 ? (
        <p className="py-2 text-[11px] text-s-faint">لا مهامّ بعد</p>
      ) : (
        <TaskTree topicId={topic.id} tasks={tasks} mode="full" onChanged={onChanged} />
      )}
    </Card>
  );
}
