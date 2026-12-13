"use client";

import { clearWrite, readCause, useFailures } from "@/lib/failures";
import { SECTIONS, type SectionKey } from "./nav";

/**
 * خريطةٌ لا لوحةُ تحكّم ولا دفتر.
 *
 * ترويسةٌ تحمل الرقم الذي يهمّ دائمًا — ما دخل فعلًا — وتحتها
 * ألسنةٌ مسطورة. فصاحب الموارد يفتح هذا ليوازن بين جوانبه، لا
 * ليُدخل قيدًا؛ والرقم الثابت فوق الشاشة يُبقي الموازنة حاضرة.
 */
export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div data-mor className="flex min-h-dvh flex-col bg-r-bg text-r-text">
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
    <header className="sticky top-0 z-30 border-b border-r-line bg-r-surface/95 backdrop-blur-md">
      <div className="mx-auto w-full max-w-[1600px] px-6 pt-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] font-semibold tracking-widest text-r-brand">موارد</span>
            <span className="mark text-2xl font-bold tabular-nums">{headline}</span>
          </div>
          <span className="pb-1 text-[11px] text-r-dim">{caption}</span>
        </div>

        <nav className="-mx-1 mt-3 flex gap-1 overflow-x-auto">
          {SECTIONS.map((s) => (
            <button
              key={s.key}
              onClick={() => onGo(s.key)}
              className={
                "shrink-0 border-b-2 px-3 pb-2.5 pt-1 text-xs transition-colors " +
                (section === s.key
                  ? "border-r-brand font-semibold text-r-brand"
                  : "border-transparent text-r-dim hover:text-r-text")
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
  const { reads, write } = useFailures("mawarid");
  if (reads.length === 0 && !write) return null;
  return (
    <div className="border-b border-r-danger/30 bg-r-danger/10">
      <div className="mx-auto w-full max-w-[1600px] px-6 py-2">
        {write && (
          <button
            onClick={() => clearWrite("mawarid")}
            className="flex w-full items-start gap-2 text-start"
          >
            <span className="flex-1 text-xs font-semibold text-r-danger">
              تعذّر الحفظ — {write}
            </span>
            <span className="shrink-0 text-xs text-r-danger/70">×</span>
          </button>
        )}

        {reads.length > 0 && (
          <>
            <>
              <p className="text-xs font-semibold text-r-danger">
                {readCause(reads[0]?.message ?? "")?.title ??
                  `تعذّر جلب ${reads.length === 1 ? "جدول" : `${reads.length} جداول`}`}
              </p>
              {readCause(reads[0]?.message ?? "") && (
                <p className="text-[11px] leading-relaxed text-r-danger/80">
                  {readCause(reads[0]!.message)!.fix}
                </p>
              )}
            </>
            {reads.map((r) => (
              <p key={r.key} className="truncate text-[10px] text-r-danger/80">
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

export const rBtn =
  "rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-40";
export const rPrimary = `${rBtn} bg-r-brand text-white hover:bg-r-brand-deep`;
export const rGhost = `${rBtn} border border-r-line bg-r-surface text-r-text hover:bg-r-raised`;
export const rQuiet = `${rBtn} text-r-dim hover:bg-r-raised hover:text-r-text`;
export const rDanger = `${rBtn} text-r-danger hover:bg-r-danger/10`;

/**
 * زرّ خيار: مختارٌ أو لا.
 * أساسه بلا لون حدٍّ ولا لون نصّ عمدًا — فجمعُهما مع لون المختار
 * يجعل الفائزَ ترتيبَ القواعد في ملف الأنماط لا ترتيب الكلمات.
 */
export const rOption = (on: boolean) =>
  "rounded-xl border px-3 py-2 text-xs font-medium transition-colors " +
  (on
    ? "border-r-brand bg-r-brand/10 text-r-brand"
    : "border-r-line bg-r-surface text-r-dim hover:bg-r-raised hover:text-r-text");

export const rField =
  "w-full rounded-xl border border-r-line bg-r-surface px-3 py-2.5 text-sm text-r-text outline-none transition-colors placeholder:text-r-faint focus:border-r-brand/60";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-r-line bg-r-surface p-4 shadow-r-sm ${className}`}>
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
    <div className="flex flex-col gap-1 rounded-2xl border border-r-line bg-r-surface p-4 shadow-r-sm">
      <span
        className="mark truncate text-lg font-bold tabular-nums"
        style={{ color: tone ?? "var(--r-text)" }}
      >
        {value}
      </span>
      <span className="text-xs text-r-dim">{label}</span>
      {hint && <span className="text-[10px] text-r-faint">{hint}</span>}
    </div>
  );
}

export function Tag({ children, tone }: { children: React.ReactNode; tone?: string }) {
  return (
    <span
      className="inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] font-medium"
      style={{
        color: tone ?? "var(--r-dim)",
        backgroundColor: tone ? `color-mix(in oklab, ${tone} 13%, transparent)` : "var(--r-raised)",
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
            backgroundColor: i < value ? (tone ?? "var(--r-brand)") : "var(--r-line)",
          }}
        />
      ))}
    </span>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 py-14 text-center">
      <p className="text-sm font-medium text-r-dim">{title}</p>
      {hint && <p className="max-w-xs text-xs leading-relaxed text-r-faint">{hint}</p>}
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex items-center justify-center py-14">
      <span className="size-6 animate-spin rounded-full border-2 border-r-line border-t-r-brand" />
    </div>
  );
}
