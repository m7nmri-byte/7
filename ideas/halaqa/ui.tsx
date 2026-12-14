"use client";

import { useState } from "react";
import { clearWrite, readCause, useFailures } from "@/lib/failures";
import { SECTIONS, type SectionKey } from "./nav";

/**
 * مجلسُ قراءةٍ قبل أن يكون نظامًا.
 *
 * ترويسةٌ تحمل الحلقة واليوم، وتحتها ألسنةٌ مسطورة. والمعلّم
 * يفتح هذا ليُحضّر لا ليقرأ تقريرًا، فالتحضير أوّل ما يُفتح.
 */
export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div data-hal className="flex min-h-dvh flex-col bg-q-bg text-q-text">
      {children}
    </div>
  );
}

export function TopBar({
  section,
  onGo,
  headline,
  caption,
}: {
  section: SectionKey;
  onGo: (s: SectionKey) => void;
  headline: string;
  caption: string;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-q-line bg-q-surface/95 backdrop-blur-md">
      {/*
       * ترويسةٌ تنكمش في الجوال.
       *
       * كانت سطرًا للاسم بخطٍّ كبير، وسطرًا للعدد، وسطرًا
       * للألسنة — ثلاثةٌ تأخذ ربعَ الشاشة قبل أن يُرى طالب.
       * فصار الاسمُ والعددُ في سطرٍ واحد، والخطُّ على قدره.
       */}
      <div className="mx-auto w-full max-w-[1600px] px-4 pt-2.5 sm:px-6 sm:pt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="shrink-0 text-[10px] font-semibold tracking-widest text-q-brand">
              حلقتي
            </span>
            <span className="mark truncate text-base font-bold tabular-nums sm:text-2xl">
              {headline}
            </span>
          </div>
          <span className="shrink-0 text-[11px] text-q-dim">{caption}</span>
        </div>

        <nav className="-mx-1 mt-1.5 flex gap-0.5 overflow-x-auto sm:mt-3 sm:gap-1">
          {SECTIONS.map((s) => (
            <button
              key={s.key}
              onClick={() => onGo(s.key)}
              className={
                "shrink-0 border-b-2 px-2.5 pb-2 pt-1 text-[11px] transition-colors sm:px-3 sm:pb-2.5 sm:text-xs " +
                (section === s.key
                  ? "border-q-brand font-semibold text-q-brand"
                  : "border-transparent text-q-dim hover:text-q-text")
              }
            >
              {s.title}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function Body({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-3 sm:px-6 sm:py-6">{children}</main>
  );
}

/** شريط يعترف بما تعذّر — فلا تظهر شاشةٌ ممنوعة كشاشةٍ فارغة */
export function FailureBar() {
  const { reads, write } = useFailures("halaqa");
  if (reads.length === 0 && !write) return null;
  return (
    <div className="border-b border-q-danger/30 bg-q-danger/10">
      <div className="mx-auto w-full max-w-[1600px] px-6 py-2">
        {write && (
          <button
            onClick={() => clearWrite("halaqa")}
            className="flex w-full items-start gap-2 text-start"
          >
            <span className="flex-1 text-xs font-semibold text-q-danger">
              تعذّر الحفظ — {write}
            </span>
            <span className="shrink-0 text-xs text-q-danger/70">×</span>
          </button>
        )}

        {reads.length > 0 && (
          <>
            <>
              <p className="text-xs font-semibold text-q-danger">
                {readCause(reads[0]?.message ?? "")?.title ??
                  `تعذّر جلب ${reads.length === 1 ? "جدول" : `${reads.length} جداول`}`}
              </p>
              {readCause(reads[0]?.message ?? "") && (
                <p className="text-[11px] leading-relaxed text-q-danger/80">
                  {readCause(reads[0]!.message)!.fix}
                </p>
              )}
            </>
            {reads.map((r) => (
              <p key={r.key} className="truncate text-[10px] text-q-danger/80">
                <span className="mark">{r.key}</span> — {r.message}
              </p>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

/* ===================== عناصر ===================== */

export const qBtn =
  "rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-40";
export const qGhost = `${qBtn} border border-q-line bg-q-surface text-q-text hover:bg-q-raised`;
export const qQuiet = `${qBtn} text-q-dim hover:bg-q-raised hover:text-q-text`;
export const qDanger = `${qBtn} text-q-danger hover:bg-q-danger/10`;

/**
 * زرّ خيار: مختارٌ أو لا.
 * أساسه بلا لون حدٍّ ولا لون نصّ عمدًا — فجمعُهما مع لون المختار
 * يجعل الفائزَ ترتيبَ القواعد في ملف الأنماط لا ترتيب الكلمات.
 */
export const qOption = (on: boolean) =>
  "rounded-xl border px-3 py-2 text-xs font-medium transition-colors " +
  (on
    ? "border-q-brand bg-q-brand/10 text-q-brand"
    : "border-q-line bg-q-surface text-q-dim hover:bg-q-raised hover:text-q-text");

export const qField =
  "w-full rounded-xl border border-q-line bg-q-surface px-3 py-2.5 text-sm text-q-text outline-none transition-colors placeholder:text-q-faint focus:border-q-brand/60";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-q-line bg-q-surface p-4 shadow-q-sm ${className}`}>
      {children}
    </div>
  );
}

/**
 * سطرُ إضافة.
 *
 * حقلٌ واحد في ذيل القائمة: يُكتب الاسمُ ويُضغط Enter فيُضاف،
 * ويبقى الحقلُ مكانه للذي يليه. وزرُّ «أضف» لا يظهر حتى يُكتب
 * شيء — فلا يُزاحم الحقلَ وهو فارغ.
 */
export function AddRow({
  placeholder,
  onAdd,
}: {
  placeholder: string;
  onAdd: (value: string) => Promise<void>;
}) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  const add = async () => {
    const v = value.trim();
    if (!v) return;
    setBusy(true);
    try {
      await onAdd(v);
      setValue("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-2 rounded-xl border border-dashed border-q-line bg-q-surface/60 px-3 py-2">
      <span className="shrink-0 text-sm text-q-faint">+</span>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && void add()}
        placeholder={placeholder}
        spellCheck={false}
        className="min-w-0 flex-1 bg-transparent text-sm text-q-text outline-none placeholder:text-q-faint"
      />
      {value.trim() && (
        <button
          onClick={() => void add()}
          disabled={busy}
          className="shrink-0 rounded-lg bg-q-brand px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-q-brand-deep disabled:opacity-40"
        >
          {busy ? "…" : "أضف"}
        </button>
      )}
    </div>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 py-14 text-center">
      <p className="text-sm font-medium text-q-dim">{title}</p>
      {hint && <p className="max-w-xs text-xs leading-relaxed text-q-faint">{hint}</p>}
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex items-center justify-center py-14">
      <span className="size-6 animate-spin rounded-full border-2 border-q-line border-t-q-brand" />
    </div>
  );
}
