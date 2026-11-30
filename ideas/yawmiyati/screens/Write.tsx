"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Entry, Settings } from "../types";
import { addEntry } from "../db";
import { clearDraft, draftSnapshot, serverDraft, subscribeDraft, writeDraft } from "../draft";
import type { Draft } from "../draft";
import {
  MOODS,
  excerpt,
  fmtDay,
  fmtTime,
  fmtWeekday,
  moodOf,
  num,
  onThisDay,
  relDay,
  tagsOf,
  today,
  words,
} from "../format";
import { Empty, yField, yPrimary, yQuiet } from "../ui";

/**
 * بدايات حين تقف الصفحة بيضاء.
 * ليست أسئلةً تُملى، بل مفاتيح — ومن له ما يكتبه تجاوزها.
 */
const OPENERS = [
  "ما الذي شغل بالك اليوم أكثر من غيره؟",
  "شيءٌ صغير سرّك ولم تخبر به أحدًا.",
  "ما الذي تعلّمته اليوم ولو كان تافهًا؟",
  "لو أعدت يومك، ما الذي تغيّره؟",
  "من الذي خطر على قلبك اليوم؟",
  "ما الذي تؤجّله منذ أسبوع؟",
  "اكتب ما أنت ممتنٌّ له الآن.",
  "صف مكانك في هذه اللحظة بثلاث جمل.",
];

export function Write({
  entries,
  settings,
  onSaved,
  onOpen,
}: {
  entries: Entry[];
  settings: Settings | null;
  onSaved: () => void;
  onOpen: (e: Entry) => void;
}) {
  /**
   * ما في السطح: أصلُه المسوّدة المحفوظة، وما كتبه صاحبه يعلوها.
   * ولا تأثير يزامن الاثنين — المخزن يُقرأ مباشرةً في التصيير.
   */
  const stored = useSyncExternalStore(subscribeDraft, draftSnapshot, serverDraft);
  const blank = useMemo<Draft>(() => ({ date: today(), title: "", body: "", mood: null }), []);
  const [edited, setEdited] = useState<Draft | null>(null);
  const form = edited ?? stored ?? blank;

  const [dateOpen, setDateOpen] = useState(false);
  const [titleOpen, setTitleOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [kept, setKept] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);

  const set = (patch: Partial<Draft>) => {
    const next = { ...form, ...patch };
    setEdited(next);
    writeDraft(next);
  };

  /** السطح ينمو بالنصّ، فلا شريط تمرير داخل شريط تمرير */
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(el.scrollHeight, 320)}px`;
  }, [form.body]);

  const opener = useMemo(() => {
    /** فاتحةٌ ثابتة لليوم الواحد، فلا تتبدّل كلّما ارتدّ التصيير */
    const seed = [...form.date].reduce((s, c) => s + c.charCodeAt(0), 0);
    return OPENERS[seed % OPENERS.length];
  }, [form.date]);

  const count = words(form.body);
  const goal = Number(settings?.daily_goal) || 0;

  const dayEntries = useMemo(
    () =>
      entries
        .filter((e) => e.entry_date === form.date)
        .sort((a, b) => a.created_at.localeCompare(b.created_at)),
    [entries, form.date],
  );

  const dayWords = dayEntries.reduce((s, e) => s + words(e.body), 0) + count;
  const past = useMemo(() => onThisDay(entries, form.date), [entries, form.date]);
  const tags = useMemo(() => tagsOf(form.body), [form.body]);

  const isToday = form.date === today();
  const showDate = dateOpen || !isToday;
  const showTitle = titleOpen || form.title.length > 0;

  const save = async () => {
    if (!form.body.trim()) return;
    setBusy(true);
    try {
      await addEntry({
        entry_date: form.date,
        title: form.title.trim() || null,
        body: form.body.trim(),
        mood: form.mood,
      });
      clearDraft();
      setEdited(null);
      setTitleOpen(false);
      setDateOpen(false);
      setKept(true);
      window.setTimeout(() => setKept(false), 2200);
      onSaved();
      area.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void save();
    }
  };

  const wipe = () => {
    clearDraft();
    setEdited(null);
    setTitleOpen(false);
  };

  return (
    /**
     * عمودان على الشاشة العريضة: الكتابة، وإلى جانبها ما حولها.
     * فالشاشة تُملأ بما يفيد، ولا يمتدّ السطر حتى يتعب تتبّعه.
     */
    <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-5">
        {/* ===== اليوم الذي تُنسب إليه الكتابة ===== */}
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <h2 className="text-lg font-bold">{isToday ? "اليوم" : relDay(form.date)}</h2>
            <span className="text-xs text-y-faint">
              {fmtWeekday(form.date)} · <span className="mark">{fmtDay(form.date)}</span>
            </span>
          </div>

          <button
            onClick={() => setDateOpen((v) => !v)}
            className="text-xs text-y-dim transition-colors hover:text-y-accent"
          >
            {showDate ? "إخفاء" : "اكتب ليومٍ مضى"}
          </button>
        </div>

        {showDate && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              max={today()}
              value={form.date}
              onChange={(e) => e.target.value && set({ date: e.target.value })}
              className={`${yField} mark max-w-48`}
            />
            {!isToday && (
              <button onClick={() => set({ date: today() })} className={yQuiet}>
                عُد إلى اليوم
              </button>
            )}
          </div>
        )}

        {/* ===== سطح الكتابة ===== */}
        <div className="flex flex-col gap-3 rounded-2xl border border-y-line bg-y-surface p-6">
          {showTitle ? (
            <input
              value={form.title}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="عنوان، إن شئت"
              spellCheck={false}
              className="y-write border-0 bg-transparent px-0 text-lg font-bold text-y-text outline-none placeholder:text-y-faint/50"
            />
          ) : (
            <button
              onClick={() => setTitleOpen(true)}
              className="self-start text-[11px] text-y-faint transition-colors hover:text-y-dim"
            >
              + عنوان
            </button>
          )}

          <textarea
            ref={area}
            value={form.body}
            onChange={(e) => set({ body: e.target.value })}
            onKeyDown={onKey}
            placeholder={opener}
            spellCheck={false}
            style={{ fontSize: "var(--y-size)" }}
          className="y-write min-h-80 w-full resize-none border-0 bg-transparent px-0 text-y-text outline-none placeholder:text-y-faint/50"
          />

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-y-raised px-2 py-0.5 text-[11px] text-y-dim"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}

          {/* ===== المزاج والحفظ ===== */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-y-line pt-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="me-1 text-[11px] text-y-faint">كيف كان؟</span>
              {MOODS.map((m) => (
                <button
                  key={m.v}
                  onClick={() => set({ mood: form.mood === m.v ? null : m.v })}
                  title={m.label}
                  aria-pressed={form.mood === m.v}
                  className={
                    "rounded-lg px-2 py-1 text-base leading-none transition-colors " +
                    (form.mood === m.v
                      ? "bg-y-accent/15 ring-1 ring-y-accent/50"
                      : "opacity-40 hover:opacity-90")
                  }
                >
                  {m.face}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {form.body.trim() && (
                <button onClick={wipe} className={yQuiet}>
                  امسح
                </button>
              )}
              <button
                onClick={() => void save()}
                disabled={busy || !form.body.trim()}
                className={yPrimary}
              >
                {busy ? "جارٍ الحفظ…" : "احفظ في يومه"}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-baseline gap-2 text-[11px] text-y-faint">
            <span className="mark">{num(count)}</span>
            <span>كلمة</span>
            {goal > 0 && (
              <>
                <span className="text-y-line">·</span>
                <span>
                  هدف اليوم <span className="mark">{num(Math.min(dayWords, goal))}</span>/
                  <span className="mark">{num(goal)}</span>
                </span>
              </>
            )}
            {kept && <span className="text-y-ok">حُفظ في يومه</span>}
          </div>

          {goal > 0 && (
            <div className="h-1 w-full overflow-hidden rounded-full bg-y-raised">
              <div
                className="h-full rounded-full bg-y-accent transition-[width] duration-500"
                style={{ width: `${Math.min(100, (dayWords / goal) * 100)}%` }}
              />
            </div>
          )}
        </div>
      </div>

      {/* ===== ما حول الكتابة ===== */}
      <aside className="flex min-w-0 flex-col gap-6">
        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold text-y-dim">
            {dayEntries.length === 0
              ? "لم يُكتب في هذا اليوم بعد"
              : `كُتب في هذا اليوم · ${num(dayEntries.length)}`}
          </h3>

          {dayEntries.length === 0 ? (
            <Empty title="الصفحة بيضاء" hint="اكتب سطرًا واحدًا. الدفتر لا يُحاسبك على الطول." />
          ) : (
            <div className="flex flex-col gap-1.5">
              {dayEntries.map((e) => (
                <button
                  key={e.id}
                  onClick={() => onOpen(e)}
                  className="flex flex-col gap-1 rounded-xl border border-y-line bg-y-surface p-3 text-start transition-colors hover:bg-y-raised"
                >
                  <span className="flex items-baseline gap-2">
                    <span className="mark shrink-0 text-[10px] text-y-faint">
                      {fmtTime(e.created_at)}
                    </span>
                    {e.title && <span className="truncate text-xs font-semibold">{e.title}</span>}
                    {e.mood !== null && (
                      <span className="shrink-0 text-xs">{moodOf(e.mood)?.face}</span>
                    )}
                  </span>
                  <span className="y-write line-clamp-2 text-xs leading-relaxed text-y-dim">
                    {excerpt(e.body, 160)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {past.length > 0 && (
          <section className="flex flex-col gap-2 border-t border-y-line pt-5">
            <h3 className="text-xs font-semibold text-y-dim">في مثل هذا اليوم</h3>
            <div className="flex flex-col gap-1.5">
              {past.slice(0, 4).map((e) => (
                <button
                  key={e.id}
                  onClick={() => onOpen(e)}
                  className="flex flex-col gap-1 rounded-xl border border-y-line/60 p-3 text-start transition-colors hover:bg-y-surface"
                >
                  <span className="mark text-[10px] text-y-accent">{fmtDay(e.entry_date)}</span>
                  <span className="y-write line-clamp-2 text-xs leading-relaxed text-y-dim">
                    {excerpt(e.body, 160)}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </aside>
    </div>
  );
}
