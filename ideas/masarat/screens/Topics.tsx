"use client";

import { useMemo, useState } from "react";
import type { Note, Task, Topic } from "../types";
import { patch, save } from "../db";
import { excerpt, isOverdue, normalize, num, since, words } from "../format";
import { Card, Empty, sField, sGhost, sOption, sPrimary } from "../ui";
import { TopicForm } from "./TopicForm";

/**
 * المسارات: لوحٌ لا فهرس.
 *
 * المهامّ تظهر تحت الموضوع من خارجه — فالذي يفتح الكرّاس يريد أن
 * يرى ما عليه في كل مسارٍ دفعةً واحدة، لا أن يدخل مسارًا مسارًا
 * ليعرف أين وقف. والرئيسة وحدها تُعرض هنا، وتحتها عدد فروعها؛
 * أمّا تفصيلها فداخل المسار.
 */
export function Topics({
  topics,
  notes,
  tasks,
  onOpen,
  onChanged,
}: {
  topics: Topic[];
  notes: Note[];
  tasks: Task[];
  onOpen: (t: Topic) => void;
  onChanged: () => void;
}) {
  const [q, setQ] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [draft, setDraft] = useState<Partial<Topic> | null>(null);

  const list = useMemo(() => {
    const needle = normalize(q.trim());
    return topics.filter((t) => {
      if (!showArchived && t.is_archived) return false;
      if (showArchived && !t.is_archived) return false;
      if (!needle) return true;
      return normalize(`${t.title} ${t.summary ?? ""}`).includes(needle);
    });
  }, [topics, q, showArchived]);

  const archived = topics.filter((t) => t.is_archived).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث في المسارات"
          spellCheck={false}
          className={`${sField} max-w-64`}
        />

        {archived > 0 && (
          <button onClick={() => setShowArchived((v) => !v)} className={sOption(showArchived)}>
            المطويّة <span className="mark">{num(archived)}</span>
          </button>
        )}

        <button onClick={() => setDraft({})} className={`${sPrimary} ms-auto`}>
          + مسار
        </button>
      </div>

      {list.length === 0 ? (
        <Empty
          title={
            topics.length === 0
              ? "لا مسارات بعد"
              : showArchived
                ? "لا مطويّ"
                : "لا شيء يطابق"
          }
          hint={
            topics.length === 0
              ? "المسار موضوعٌ تكتب فيه على مهلٍ وتضع تحته مهامّه — فكرةٌ تنضج، أو مشروعٌ يمشي، أو بابٌ من العلم تقرأ فيه."
              : undefined
          }
        />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {list.map((t) => (
            <TopicCard
              key={t.id}
              topic={t}
              notes={notes}
              tasks={tasks}
              onOpen={() => onOpen(t)}
              onChanged={onChanged}
            />
          ))}
        </div>
      )}

      <TopicForm
        draft={draft}
        onChange={setDraft}
        onClose={() => setDraft(null)}
        onSaved={onChanged}
      />
    </div>
  );
}

function TopicCard({
  topic,
  notes,
  tasks,
  onOpen,
  onChanged,
}: {
  topic: Topic;
  notes: Note[];
  tasks: Task[];
  onOpen: () => void;
  onChanged: () => void;
}) {
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const mine = useMemo(() => notes.filter((n) => n.topic_id === topic.id), [notes, topic.id]);
  const last = mine[0] ?? null;
  const written = mine.reduce((s, n) => s + words(n.body), 0);

  const all = useMemo(() => tasks.filter((t) => t.topic_id === topic.id), [tasks, topic.id]);
  const main = useMemo(
    () => all.filter((t) => !t.parent_id).sort((a, b) => a.sort_order - b.sort_order),
    [all],
  );
  const done = all.filter((t) => t.done).length;
  const pct = all.length ? (done / all.length) * 100 : 0;
  const open = main.filter((t) => !t.done);

  const subOf = (id: string) => all.filter((t) => t.parent_id === id);

  const add = async () => {
    const t = title.trim();
    if (!t) return;
    setBusy(true);
    try {
      await save("msr_tasks", {
        topic_id: topic.id,
        title: t,
        sort_order: main.length,
      });
      setTitle("");
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const tick = async (id: string, next: boolean) => {
    await patch("msr_tasks", id, {
      done: next,
      done_on: next ? new Date().toISOString().slice(0, 10) : null,
    });
    onChanged();
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <button onClick={onOpen} className="flex min-w-0 flex-col gap-0.5 text-start">
          <span className="flex items-center gap-2">
            {topic.is_pinned && <span className="shrink-0 text-[10px] text-s-brand">●</span>}
            <span className="truncate text-sm font-bold transition-colors hover:text-s-brand">
              {topic.title}
            </span>
          </span>
          {topic.summary && (
            <span className="truncate text-[11px] text-s-faint">{topic.summary}</span>
          )}
        </button>

        <span className="shrink-0 text-end text-[10px] text-s-faint">
          <span className="mark">{num(mine.length)}</span> كتابة
          {written > 0 && (
            <>
              <br />
              <span className="mark">{num(written)}</span> كلمة
            </>
          )}
        </span>
      </div>

      {all.length > 0 && (
        <div className="flex items-center gap-2">
          <span className="h-1 flex-1 overflow-hidden rounded-full bg-s-raised">
            <span
              className="block h-full rounded-full bg-s-brand/70 transition-[width] duration-500"
              style={{ width: `${pct}%` }}
            />
          </span>
          <span className="mark shrink-0 text-[10px] text-s-faint">
            {num(done)}/{num(all.length)}
          </span>
        </div>
      )}

      {/* ===== المهامّ الرئيسة ظاهرةً من خارج المسار ===== */}
      {open.length > 0 ? (
        <div className="flex flex-col divide-y divide-s-line">
          {open.slice(0, 4).map((t) => {
            const subs = subOf(t.id);
            const subsDone = subs.filter((x) => x.done).length;
            const openSubs = subs.filter((x) => !x.done);
            return (
              <div key={t.id} className="flex flex-col gap-1.5 py-2">
                <div className="flex items-start gap-2.5">
                  <button
                    onClick={() => void tick(t.id, true)}
                    aria-label="أنجزتها"
                    title="أنجزتها"
                    className="mt-0.5 size-4 shrink-0 rounded-full border-2 transition-colors hover:bg-s-ok/20"
                    style={{
                      borderColor: isOverdue(t.due_date, t.done)
                        ? "var(--s-danger)"
                        : "var(--s-line)",
                    }}
                  />
                  <span className="min-w-0 flex-1 text-xs">
                    {t.title}
                    {subs.length > 0 && (
                      <span className="mark ms-1.5 text-[10px] text-s-faint">
                        {num(subsDone)}/{num(subs.length)}
                      </span>
                    )}
                  </span>
                </div>

                {/* الفروع تُنجَز من اللوح كأمّهاتها — ولا يُشترط فتح المسار */}
                {openSubs.map((x) => (
                  <div key={x.id} className="flex items-start gap-2.5 ps-6">
                    <button
                      onClick={() => void tick(x.id, true)}
                      aria-label="أنجزتها"
                      title="أنجزتها"
                      className="mt-0.5 size-3.5 shrink-0 rounded-full border-2 border-s-line transition-colors hover:bg-s-ok/20"
                    />
                    <span className="min-w-0 flex-1 text-[11px] text-s-dim">{x.title}</span>
                  </div>
                ))}
              </div>
            );
          })}

          {open.length > 4 && (
            <button
              onClick={onOpen}
              className="py-2 text-start text-[11px] text-s-faint transition-colors hover:text-s-brand"
            >
              وغيرها {num(open.length - 4)} ←
            </button>
          )}
        </div>
      ) : (
        <p className="text-[11px] text-s-faint">
          {all.length > 0 ? "أُنجزت مهامّه كلّها" : "لا مهامّ بعد"}
        </p>
      )}

      <div className="flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void add()}
          placeholder="مهمّة رئيسة…"
          spellCheck={false}
          className={`${sField} py-2 text-xs`}
        />
        {title.trim() && (
          <button onClick={() => void add()} disabled={busy} className={`${sPrimary} shrink-0 py-2`}>
            أضف
          </button>
        )}
      </div>

      {last ? (
        <button
          onClick={onOpen}
          className="flex flex-col gap-1 border-t border-s-line pt-3 text-start"
        >
          <span className="text-[10px] text-s-faint">آخر كتابة · {since(last.created_at)}</span>
          <span className="s-write line-clamp-2 text-xs leading-relaxed text-s-dim">
            {excerpt(last.body, 150)}
          </span>
        </button>
      ) : (
        <button onClick={onOpen} className={`${sGhost} w-full py-2 text-xs`}>
          افتح واكتب فيه
        </button>
      )}
    </Card>
  );
}
