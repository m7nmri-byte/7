"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Note, Task, Topic } from "../types";
import { patch, remove, save } from "../db";
import { fmtDate, fmtStamp, isOverdue, num, since, today, words } from "../format";
import { Card, Empty, sField, sGhost, sPrimary, sQuiet } from "../ui";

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

/* ===================== المهامّ: رئيسةٌ وفروعها ===================== */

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
  const [subFor, setSubFor] = useState<string | null>(null);
  const [subTitle, setSubTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const main = useMemo(
    () =>
      tasks
        .filter((t) => !t.parent_id)
        .sort((a, b) => {
          if (a.done !== b.done) return a.done ? 1 : -1;
          return a.sort_order - b.sort_order;
        }),
    [tasks],
  );

  const subsOf = (id: string) =>
    tasks
      .filter((t) => t.parent_id === id)
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return a.sort_order - b.sort_order;
      });

  const done = tasks.filter((t) => t.done).length;

  const addMain = async () => {
    const t = title.trim();
    if (!t) return;
    setBusy(true);
    try {
      await save("msr_tasks", { topic_id: topic.id, title: t, sort_order: main.length });
      setTitle("");
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const addSub = async (parentId: string) => {
    const t = subTitle.trim();
    if (!t) return;
    setBusy(true);
    try {
      await save("msr_tasks", {
        topic_id: topic.id,
        parent_id: parentId,
        title: t,
        sort_order: subsOf(parentId).length,
      });
      setSubTitle("");
      setSubFor(null);
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  /**
   * تعليم الرئيسة يُعلّم فروعها.
   * مهمّةٌ أُنجزت وفروعها معلّقة تناقضٌ ظاهر، ولا يُترك للقارئ أن
   * يوفّق بينهما بنفسه.
   */
  const tick = async (t: Task, next: boolean) => {
    const stamp = next ? today() : null;
    await patch("msr_tasks", t.id, { done: next, done_on: stamp });
    if (!t.parent_id && next) {
      for (const s of subsOf(t.id).filter((x) => !x.done)) {
        await patch("msr_tasks", s.id, { done: true, done_on: stamp });
      }
    }
    onChanged();
  };

  const drop = async (id: string) => {
    await remove("msr_tasks", id);
    onChanged();
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-xs font-semibold text-s-dim">المهامّ</h3>
        {tasks.length > 0 && (
          <span className="mark text-[11px] text-s-faint">
            {num(done)}/{num(tasks.length)}
          </span>
        )}
      </div>

      <div className="flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void addMain()}
          placeholder="مهمّة رئيسة…"
          spellCheck={false}
          className={`${sField} py-2 text-xs`}
        />
        {title.trim() && (
          <button onClick={() => void addMain()} disabled={busy} className={`${sPrimary} shrink-0 py-2`}>
            أضف
          </button>
        )}
      </div>

      {main.length === 0 ? (
        <p className="py-2 text-[11px] text-s-faint">لا مهامّ بعد</p>
      ) : (
        <div className="flex flex-col divide-y divide-s-line">
          {main.map((t) => {
            const subs = subsOf(t.id);
            const subsDone = subs.filter((x) => x.done).length;
            return (
              <div key={t.id} className="flex flex-col gap-1.5 py-2.5">
                <div className="flex items-start gap-2.5">
                  <button
                    onClick={() => void tick(t, !t.done)}
                    aria-label={t.done ? "أرجعها" : "أنجزتها"}
                    className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border-2 transition-colors"
                    style={{
                      borderColor: t.done
                        ? "var(--s-ok)"
                        : isOverdue(t.due_date, t.done)
                          ? "var(--s-danger)"
                          : "var(--s-line)",
                      backgroundColor: t.done ? "var(--s-ok)" : "transparent",
                    }}
                  >
                    {t.done && (
                      <svg viewBox="0 0 16 16" className="size-2.5" fill="none" stroke="#fff" strokeWidth="2.6">
                        <path d="m4 8.4 2.6 2.6L12 5.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>

                  <span className="min-w-0 flex-1">
                    <span className={`block text-xs ${t.done ? "text-s-faint line-through" : ""}`}>
                      {t.title}
                    </span>
                    <span className="flex flex-wrap items-center gap-x-2 text-[10px] text-s-faint">
                      {subs.length > 0 && (
                        <span className="mark">
                          {num(subsDone)}/{num(subs.length)}
                        </span>
                      )}
                      {t.due_date && (
                        <span
                          className="mark"
                          style={{
                            color: isOverdue(t.due_date, t.done) ? "var(--s-danger)" : undefined,
                          }}
                        >
                          {fmtDate(t.due_date)}
                        </span>
                      )}
                      <button
                        onClick={() => {
                          setSubFor(subFor === t.id ? null : t.id);
                          setSubTitle("");
                        }}
                        className="rounded-md bg-s-raised px-1.5 py-0.5 font-medium text-s-dim transition-colors hover:bg-s-brand-soft hover:text-s-brand"
                      >
                        + مهمّة فرعيّة
                      </button>
                      <button
                        onClick={() => void drop(t.id)}
                        className="transition-colors hover:text-s-danger"
                      >
                        احذف
                      </button>
                    </span>
                  </span>
                </div>

                {subs.map((s) => (
                  <div key={s.id} className="flex items-start gap-2.5 ps-7">
                    <button
                      onClick={() => void tick(s, !s.done)}
                      aria-label={s.done ? "أرجعها" : "أنجزتها"}
                      title={s.done ? "أرجعها" : "أنجزتها"}
                      className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border-2 transition-colors hover:bg-s-ok/20"
                      style={{
                        borderColor: s.done ? "var(--s-ok)" : "var(--s-line)",
                        backgroundColor: s.done ? "var(--s-ok)" : "transparent",
                      }}
                    >
                      {s.done && (
                        <svg viewBox="0 0 16 16" className="size-2.5" fill="none" stroke="#fff" strokeWidth="2.8">
                          <path d="m4 8.4 2.6 2.6L12 5.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </button>
                    <span
                      className={`min-w-0 flex-1 text-[11px] ${s.done ? "text-s-faint line-through" : "text-s-dim"}`}
                    >
                      {s.title}
                    </span>
                    <button
                      onClick={() => void drop(s.id)}
                      aria-label="احذف"
                      className="shrink-0 text-[10px] text-s-faint transition-colors hover:text-s-danger"
                    >
                      ×
                    </button>
                  </div>
                ))}

                {subFor === t.id && (
                  <div className="flex gap-2 ps-7">
                    <input
                      autoFocus
                      value={subTitle}
                      onChange={(e) => setSubTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void addSub(t.id);
                        if (e.key === "Escape") setSubFor(null);
                      }}
                      placeholder="مهمّة فرعيّة…"
                      spellCheck={false}
                      className={`${sField} py-1.5 text-[11px]`}
                    />
                    {/* زرٌّ ظاهر: لا يُترك الحفظ لمفتاح الإدخال وحده */}
                    <button
                      onClick={() => void addSub(t.id)}
                      disabled={busy || !subTitle.trim()}
                      className={`${sPrimary} shrink-0 px-3 py-1.5 text-[11px]`}
                    >
                      أضف
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
