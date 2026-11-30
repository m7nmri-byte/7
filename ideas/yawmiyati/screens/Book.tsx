"use client";

import { useMemo, useState } from "react";
import type { Entry } from "../types";
import {
  MOODS,
  excerpt,
  fmtDay,
  fmtTime,
  fmtWeekday,
  normalize,
  num,
  relDay,
  tagsOf,
  words,
} from "../format";
import { Empty, yField, yGhost, yOption } from "../ui";

const PAGE = 30;

export function Book({
  entries,
  tag,
  onTag,
  onOpen,
}: {
  entries: Entry[];
  tag: string | null;
  onTag: (t: string | null) => void;
  onOpen: (e: Entry) => void;
}) {
  const [q, setQ] = useState("");
  const [mood, setMood] = useState<number | null>(null);
  const [pinnedOnly, setPinnedOnly] = useState(false);

  /**
   * حدّ العرض مربوطٌ بالتصفية التي فُتح عليها.
   *
   * فإن تبدّلت التصفية عاد العرض إلى صفحته الأولى من غير تأثيرٍ
   * يُعيد التصيير بعد كل ورود — إذ الحدّ هنا مشتقٌّ لا مُزامَن.
   */
  const sig = `${q}|${mood}|${pinnedOnly}|${tag}`;
  const [page, setPage] = useState<{ sig: string; n: number }>({ sig, n: PAGE });
  const shown = page.sig === sig ? page.n : PAGE;

  /** الوسوم كلّها مرتّبةً بالأكثر ورودًا */
  const tags = useMemo(() => {
    const count = new Map<string, number>();
    for (const e of entries) {
      for (const t of tagsOf(e.body)) count.set(t, (count.get(t) ?? 0) + 1);
    }
    return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [entries]);

  const found = useMemo(() => {
    const needle = normalize(q.trim());
    return entries.filter((e) => {
      if (pinnedOnly && !e.is_pinned) return false;
      if (mood !== null && e.mood !== mood) return false;
      if (tag && !tagsOf(e.body).includes(tag)) return false;
      if (!needle) return true;
      return normalize(`${e.title ?? ""} ${e.body}`).includes(needle);
    });
  }, [entries, q, mood, pinnedOnly, tag]);

  /** التجميع بالأيام يحفظ شكل الدفتر: يومٌ ثم ما كُتب فيه */
  const groups = useMemo(() => {
    const page = found.slice(0, shown);
    const out: { date: string; list: Entry[] }[] = [];
    for (const e of page) {
      const last = out[out.length - 1];
      if (last && last.date === e.entry_date) last.list.push(e);
      else out.push({ date: e.entry_date, list: [e] });
    }
    return out;
  }, [found, shown]);

  const filtering = Boolean(q.trim()) || mood !== null || pinnedOnly || Boolean(tag);

  return (
    <div className="flex flex-col gap-5">
      {/* ===== البحث والتصفية ===== */}
      <div className="flex flex-col gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث في الدفتر كلّه"
          className={yField}
        />

        <div className="flex flex-wrap items-center gap-1.5">
          <button onClick={() => setPinnedOnly((v) => !v)} className={yOption(pinnedOnly)}>
            المعلَّم
          </button>

          {MOODS.map((m) => (
            <button
              key={m.v}
              onClick={() => setMood((cur) => (cur === m.v ? null : m.v))}
              title={m.label}
              className={yOption(mood === m.v) + " px-2.5"}
            >
              {m.face}
            </button>
          ))}

          {filtering && (
            <button
              onClick={() => {
                setQ("");
                setMood(null);
                setPinnedOnly(false);
                onTag(null);
              }}
              className="ms-auto text-xs text-y-dim hover:text-y-accent"
            >
              امسح التصفية
            </button>
          )}
        </div>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.slice(0, 18).map(([t, n]) => (
              <button
                key={t}
                onClick={() => onTag(tag === t ? null : t)}
                className={
                  "flex items-baseline gap-1 rounded-full px-2.5 py-1 text-[11px] transition-colors " +
                  (tag === t
                    ? "bg-y-accent/20 font-semibold text-y-accent"
                    : "bg-y-raised text-y-dim hover:text-y-text")
                }
              >
                <span>#{t}</span>
                <span className="mark opacity-60">{num(n)}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ===== الحصيلة ===== */}
      <p className="text-[11px] text-y-faint">
        {filtering ? (
          <>
            <span className="mark">{num(found.length)}</span> من{" "}
            <span className="mark">{num(entries.length)}</span> كتابة
          </>
        ) : (
          <>
            <span className="mark">{num(entries.length)}</span> كتابة في الدفتر
          </>
        )}
      </p>

      {/* ===== الكتابات ===== */}
      {found.length === 0 ? (
        <Empty
          title={filtering ? "لا شيء يطابق" : "الدفتر فارغ"}
          hint={filtering ? "وسّع البحث أو امسح التصفية" : "اكتب أوّل سطرٍ من شاشة (اكتب)"}
        />
      ) : (
        <div className="flex flex-col gap-5">
          {groups.map((g) => (
            <section key={g.date} className="flex flex-col gap-2">
              <div className="flex items-baseline gap-2 border-b border-y-line pb-1.5">
                <h3 className="text-xs font-semibold text-y-accent">{relDay(g.date)}</h3>
                <span className="text-[10px] text-y-faint">
                  {fmtWeekday(g.date)} · <span className="mark">{fmtDay(g.date)}</span>
                </span>
              </div>

              {g.list.map((e) => (
                <button
                  key={e.id}
                  onClick={() => onOpen(e)}
                  className="flex flex-col gap-1 rounded-xl border border-y-line bg-y-surface p-3.5 text-start transition-colors hover:bg-y-raised"
                >
                  <span className="flex items-baseline gap-2">
                    <span className="mark shrink-0 text-[10px] text-y-faint">
                      {fmtTime(e.created_at)}
                    </span>
                    {e.title && <span className="truncate text-xs font-semibold">{e.title}</span>}
                    {e.mood !== null && (
                      <span className="shrink-0 text-xs">
                        {MOODS.find((m) => m.v === e.mood)?.face}
                      </span>
                    )}
                    {e.is_pinned && <span className="shrink-0 text-[10px] text-y-accent">●</span>}
                    <span className="mark ms-auto shrink-0 text-[10px] text-y-faint">
                      {num(words(e.body))}
                    </span>
                  </span>
                  <span className="y-write line-clamp-3 text-xs leading-relaxed text-y-dim">
                    {excerpt(e.body, 240)}
                  </span>
                </button>
              ))}
            </section>
          ))}

          {shown < found.length && (
            <button onClick={() => setPage({ sig, n: shown + PAGE })} className={`${yGhost} self-center`}>
              أظهر المزيد · <span className="mark">{num(found.length - shown)}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
