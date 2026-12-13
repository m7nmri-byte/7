"use client";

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
      <div className="mx-auto w-full max-w-[1600px] px-6 pt-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] font-semibold tracking-widest text-q-brand">حلقتي</span>
            <span className="mark text-2xl font-bold tabular-nums">{headline}</span>
          </div>
          <span className="pb-1 text-[11px] text-q-dim">{caption}</span>
        </div>

        <nav className="-mx-1 mt-3 flex gap-1 overflow-x-auto">
          {SECTIONS.map((s) => (
            <button
              key={s.key}
              onClick={() => onGo(s.key)}
              className={
                "shrink-0 border-b-2 px-3 pb-2.5 pt-1 text-xs transition-colors " +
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
  return <main className="mx-auto w-full max-w-[1600px] flex-1 px-6 py-6">{children}</main>;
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
export const qPrimary = `${qBtn} bg-q-brand text-white hover:bg-q-brand-deep`;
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

export function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: string;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-q-line bg-q-surface p-4 shadow-q-sm">
      <span
        className="mark truncate text-lg font-bold tabular-nums"
        style={{ color: tone ?? "var(--q-text)" }}
      >
        {value}
      </span>
      <span className="text-xs text-q-dim">{label}</span>
      {hint && <span className="text-[10px] text-q-faint">{hint}</span>}
    </div>
  );
}

export function Tag({ children, tone }: { children: React.ReactNode; tone?: string }) {
  return (
    <span
      className="inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] font-medium"
      style={{
        color: tone ?? "var(--q-dim)",
        backgroundColor: tone ? `color-mix(in oklab, ${tone} 13%, transparent)` : "var(--q-raised)",
      }}
    >
      {children}
    </span>
  );
}

/** مقياسٌ من خمس درجات — للمهارة والجهد */
export function Pips({ value, max = 5, tone }: { value: number; max?: number; tone?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-hidden>
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i}
          className="size-1.5 rounded-full"
          style={{
            backgroundColor: i < value ? (tone ?? "var(--q-brand)") : "var(--q-line)",
          }}
        />
      ))}
    </span>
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
