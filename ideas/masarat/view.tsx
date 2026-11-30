"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { Topic } from "./types";
import { fetchNotes, fetchSettings, fetchTasks, fetchTopics } from "./db";
import { useLive } from "./hooks";
import { Column, FailureBar, Loading, Shell, TopBar } from "./ui";
import type { SectionKey } from "./nav";
import { num } from "./format";
import { Topics } from "./screens/Topics";
import { TopicView } from "./screens/TopicView";
import { TopicForm } from "./screens/TopicForm";
import { AllTasks } from "./screens/AllTasks";
import { SettingsScreen } from "./screens/SettingsScreen";
import { LockScreen } from "./LockScreen";
import { extend, isOpen, openServerSnapshot, openSnapshot, seal, shut, subscribeOpen } from "./lock";

export default function MasaratView() {
  const [section, setSection] = useState<SectionKey>("topics");
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<Topic> | null>(null);

  const settings = useLive("msr_settings", fetchSettings);
  const topics = useLive("msr_topics", fetchTopics);
  const notes = useLive("msr_notes", fetchNotes);
  const tasks = useLive("msr_tasks", fetchTasks);

  const topicList = useMemo(() => topics.data ?? [], [topics.data]);
  const noteList = useMemo(() => notes.data ?? [], [notes.data]);
  const taskList = useMemo(() => tasks.data ?? [], [tasks.data]);

  /** المفتوح يُلتقط من الجلب الأخير، فلا تبقى الشاشة على نسخةٍ قديمة */
  const openTopic = useMemo(
    () => (openId ? (topicList.find((t) => t.id === openId) ?? null) : null),
    [openId, topicList],
  );

  const refresh = useCallback(() => {
    void topics.refresh();
    void notes.refresh();
    void tasks.refresh();
  }, [topics, notes, tasks]);

  /* ===================== القفل ===================== */

  const openStamp = useSyncExternalStore(subscribeOpen, openSnapshot, openServerSnapshot);

  /** الخروج من الكرّاس يختمه — والتنقّل بين الأدوات لا يُعيد تحميل الصفحة */
  useEffect(() => seal, []);

  const hasLock = Boolean(settings.data?.lock_hash && settings.data?.lock_salt);
  const span = Number(settings.data?.lock_minutes) || 0;
  const locked = hasLock && !isOpen(openStamp);

  useEffect(() => {
    if (!hasLock || locked || span <= 0) return;

    let timer = 0;
    const arm = () => {
      if (extend(span) === "expired") {
        shut();
        return;
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => shut(), span * 60_000);
    };

    arm();
    const events = ["pointerdown", "keydown", "visibilitychange"] as const;
    for (const e of events) window.addEventListener(e, arm, { passive: true });
    return () => {
      window.clearTimeout(timer);
      for (const e of events) window.removeEventListener(e, arm);
    };
  }, [hasLock, locked, span]);

  const booting = settings.loading || topics.loading;
  const coreError = settings.error ?? topics.error;

  const openTasks = taskList.filter((t) => !t.done).length;

  return (
    <Shell
      readFont={settings.data?.read_font ?? "amiri"}
      readSize={Number(settings.data?.read_size) || 15}
    >
      {!locked && (
        <TopBar
          section={section}
          onGo={(s) => {
            setOpenId(null);
            setSection(s);
          }}
          writerName={settings.data?.owner_name ?? ""}
          subtitle={`${num(topicList.length)} مسارًا · ${num(openTasks)} مهمّة مفتوحة`}
        />
      )}
      <FailureBar />

      {locked && settings.data ? (
        <LockScreen settings={settings.data} />
      ) : (
        <Column>
          {coreError ? (
            <div className="mx-auto flex max-w-lg flex-col gap-3 rounded-2xl border border-s-danger/30 bg-s-danger/5 p-6">
              <p className="text-sm font-semibold text-s-danger">تعذّر فتح الكرّاس</p>
              <p className="text-xs leading-relaxed text-s-dim">{coreError}</p>
              <p className="text-xs leading-relaxed text-s-faint">
                جداول هذا الكرّاس لم تُنشأ بعد. في محرّر SQL في Supabase شغّل
                <span className="mark"> ideas/masarat/sql/schema.sql </span>ثم
                <span className="mark"> ideas/masarat/sql/grants.sql</span>.
              </p>
            </div>
          ) : booting ? (
            <Loading />
          ) : openTopic ? (
            <TopicView
              key={openTopic.id}
              topic={openTopic}
              notes={noteList}
              tasks={taskList}
              onBack={() => setOpenId(null)}
              onEdit={() => setDraft(openTopic)}
              onChanged={refresh}
            />
          ) : (
            <>
              {section === "topics" && (
                <Topics
                  topics={topicList}
                  notes={noteList}
                  tasks={taskList}
                  onOpen={(t) => setOpenId(t.id)}
                  onChanged={refresh}
                />
              )}

              {section === "tasks" && (
                <AllTasks
                  tasks={taskList}
                  topics={topicList}
                  onOpenTopic={(t) => setOpenId(t.id)}
                  onChanged={refresh}
                />
              )}

              {section === "settings" && (
                <SettingsScreen
                  key={settings.data ? "loaded" : "empty"}
                  settings={settings.data ?? null}
                  topics={topicList}
                  notes={noteList}
                  tasks={taskList}
                  onChanged={settings.refresh}
                />
              )}
            </>
          )}
        </Column>
      )}

      {!locked && (
        <TopicForm
          draft={draft}
          onChange={setDraft}
          onClose={() => setDraft(null)}
          onSaved={() => {
            refresh();
            settings.refresh();
          }}
        />
      )}
    </Shell>
  );
}
