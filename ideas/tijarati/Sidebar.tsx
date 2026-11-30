"use client";

import { useState, useSyncExternalStore } from "react";
import type { Settings } from "./types";
import { NAV, type SectionKey } from "./nav";

function Glyph({ path }: { path: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={path} />
    </svg>
  );
}

const OPEN_KEY = "tij.nav.open";

/**
 * القسم المفتوح — واحدٌ لا أكثر، أكورديون.
 * مخزنٌ خارجي لا حالةُ مكوّن: قراءة التخزين المحلي في مُهيّئ الحالة
 * تجري على الخادم أيضًا فتعود فارغة، ثم يقرأ المتصفّح غيرها —
 * فتختلف الصفحة المبنيّة مسبقًا عمّا يُرسم بعد الترطيب.
 * و"" تعني «طويتُ الكلّ عمدًا» تمييزًا لها عن «لم أختر بعد».
 */
let cached: string | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function readOpen(): string | null {
  if (!loaded) {
    try {
      cached = localStorage.getItem(OPEN_KEY);
    } catch {
      cached = null;
    }
    loaded = true;
  }
  return cached;
}

function writeOpen(next: string | null) {
  cached = next;
  loaded = true;
  try {
    if (next === null) localStorage.removeItem(OPEN_KEY);
    else localStorage.setItem(OPEN_KEY, next);
  } catch {
    /* لا بأس */
  }
  for (const fn of listeners) fn();
}

const useStoredOpen = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    readOpen,
    () => null,
  );

const groupOf = (key: string): string | null =>
  NAV.find((g) => g.label && g.items.some((i) => i.key === key))?.label ?? null;

export function Sidebar({
  section,
  onGo,
  settings,
  badges,
}: {
  section: SectionKey;
  onGo: (s: SectionKey) => void;
  settings: Settings | null;
  badges: Partial<Record<SectionKey, number>>;
}) {
  const [open, setOpen] = useState(false);
  const stored = useStoredOpen();
  const openGroup = stored === null ? groupOf(section) : stored === "" ? null : stored;

  const toggleFold = (label: string) => writeOpen(openGroup === label ? "" : label);

  const list = (
    <>
      <div className="flex items-center gap-2.5 border-b border-t-line px-4 py-4">
        {/* أيقونة الصندوق نفسها التي يُثبَّت بها التطبيق، فالهوية واحدة */}
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-t-brand text-white">
          <svg
            viewBox="0 0 24 24"
            aria-hidden
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3.5 8.2 12 4l8.5 4.2v7.6L12 20l-8.5-4.2zM3.5 8.2 12 12.4l8.5-4.2M12 12.4V20" />
          </svg>
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold">
            {settings?.business_name || "تجارتي"}
          </span>
          <span className="block truncate text-[10px] text-t-faint">
            مخزون ومبيعات وتكلفة
          </span>
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {NAV.map((g) => {
          const shut = Boolean(g.label) && g.label !== openGroup;
          const hidden = shut ? g.items.reduce((n, it) => n + (badges[it.key] ?? 0), 0) : 0;

          return (
            <div
              key={g.label || "top"}
              className={"mb-1.5 rounded-xl " + (g.label && !shut ? "bg-t-raised/50 pb-1.5" : "")}
            >
              {g.label && (
                <button
                  onClick={() => toggleFold(g.label)}
                  aria-expanded={!shut}
                  className={
                    "flex w-full items-center gap-1.5 rounded-xl px-3 py-2.5 text-start text-[11px] font-bold tracking-[0.08em] transition-colors " +
                    (shut ? "text-t-faint hover:text-t-dim" : "text-t-brand")
                  }
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden
                    className={
                      "size-3 shrink-0 opacity-70 transition-transform " + (shut ? "-rotate-90" : "")
                    }
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                  <span className="flex-1">{g.label}</span>
                  {hidden > 0 && (
                    <span className="mark rounded-full bg-t-warn/15 px-1.5 text-[10px] font-bold text-t-warn">
                      {hidden}
                    </span>
                  )}
                </button>
              )}

              <div className={g.label && !shut ? "ms-4 me-1.5 border-s border-t-line ps-2" : ""}>
                {!shut &&
                  g.items.map((it) => {
                    const on = section === it.key;
                    const n = badges[it.key] ?? 0;
                    return (
                      <button
                        key={it.key}
                        onClick={() => {
                          onGo(it.key);
                          setOpen(false);
                        }}
                        className={
                          "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[13px] transition-colors " +
                          (on
                            ? "bg-t-brand font-semibold text-white shadow-t-sm"
                            : "text-t-dim hover:bg-t-surface hover:text-t-text")
                        }
                      >
                        <Glyph path={it.icon} />
                        <span className="flex-1 truncate">{it.label}</span>
                        {n > 0 && (
                          <span className="mark shrink-0 rounded-full bg-t-warn/15 px-1.5 text-[10px] font-bold text-t-warn">
                            {n}
                          </span>
                        )}
                      </button>
                    );
                  })}
              </div>
            </div>
          );
        })}
      </nav>
    </>
  );

  return (
    <>
      <aside className="hidden w-60 shrink-0 flex-col border-e border-t-line bg-t-surface lg:flex">
        {list}
      </aside>

      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-4 end-4 z-30 grid size-12 place-items-center rounded-full bg-t-brand text-white shadow-t-md lg:hidden"
        aria-label="القائمة"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {open && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button onClick={() => setOpen(false)} className="absolute inset-0 bg-black/40" aria-label="إغلاق" />
          <aside className="relative flex w-64 flex-col border-e border-t-line bg-t-surface">{list}</aside>
        </div>
      )}
    </>
  );
}
