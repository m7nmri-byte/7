"use client";

import { clearWrite, readCause, useFailures } from "@/lib/failures";

/**
 * نظام أرقامٍ يُقرأ على شاشة مكتب في جداول طويلة.
 * فلا إطار جهاز هنا: عرضٌ كامل مع قائمة خاصّة بالنظام.
 */
export function Shell({ nav, children }: { nav: React.ReactNode; children: React.ReactNode }) {
  return (
    <div data-tij className="flex min-h-dvh bg-t-bg text-t-text">
      {nav}
      <main className="flex min-w-0 flex-1 flex-col">{children}</main>
    </div>
  );
}

export function PageHead({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-t-line bg-t-surface px-5 py-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h1 className="truncate text-lg font-bold">{title}</h1>
        {subtitle && <p className="truncate text-xs text-t-dim">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function Body({ children }: { children: React.ReactNode }) {
  return <div className="flex-1 overflow-y-auto p-5">{children}</div>;
}

/** شريط يعترف بما تعذّر — فلا تظهر شاشةٌ ممنوعة كشاشةٍ فارغة */
export function FailureBar() {
  const { reads, write } = useFailures("tijarati");
  if (reads.length === 0 && !write) return null;
  return (
    <div className="shrink-0 border-b border-t-danger/30 bg-t-danger/10 px-5 py-2">
      {write && (
        <button
          onClick={() => clearWrite("tijarati")}
          className="flex w-full items-start gap-2 text-start"
        >
          <span className="flex-1 text-xs font-semibold text-t-danger">
            تعذّر الحفظ — {write}
          </span>
          <span className="shrink-0 text-xs text-t-danger/70">×</span>
        </button>
      )}

      {reads.length > 0 && (
        <>
          <>
              <p className="text-xs font-semibold text-t-danger">
                {readCause(reads[0]?.message ?? "")?.title ??
                  `تعذّر جلب ${reads.length === 1 ? "جدول" : `${reads.length} جداول`}`}
              </p>
              {readCause(reads[0]?.message ?? "") && (
                <p className="text-[11px] leading-relaxed text-t-danger/80">
                  {readCause(reads[0]!.message)!.fix}
                </p>
              )}
            </>
          {reads.map((r) => (
            <p key={r.key} className="truncate text-[10px] text-t-danger/80">
              <span className="mark">{r.key}</span> — {r.message}
            </p>
          ))}
        </>
      )}
    </div>
  );
}

/* ===================== عناصر ===================== */

export const tBtn =
  "rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-40";
export const tPrimary = `${tBtn} bg-t-brand text-white hover:bg-t-brand-deep`;
export const tGhost = `${tBtn} border border-t-line bg-t-surface text-t-text hover:bg-t-raised`;
export const tDanger = `${tBtn} text-t-danger hover:bg-t-danger/10`;

/**
 * زرّ خيار: مختارٌ أو لا.
 * أساسه بلا لون حدٍّ ولا لون نصّ عمدًا — فجمعُهما مع لون المختار
 * يجعل الفائزَ ترتيبَ القواعد في ملف الأنماط لا ترتيب الكلمات.
 */
export const tOption = (on: boolean) =>
  tBtn +
  " border " +
  (on
    ? "border-t-brand bg-t-brand/10 text-t-brand"
    : "border-t-line bg-t-surface text-t-text hover:bg-t-raised");

export const tField =
  "w-full rounded-xl border border-t-line bg-t-surface px-3 py-2.5 text-sm text-t-text outline-none transition-colors placeholder:text-t-faint focus:border-t-brand/60";

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-t-line bg-t-surface p-4 shadow-t-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function Stat({
  label,
  value,
  tone,
  hint,
}: {
  label: string;
  value: string | number;
  tone?: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-t-line bg-t-surface p-4 shadow-t-sm">
      <span
        className="mark text-xl font-bold tabular-nums"
        style={{ color: tone ?? "var(--t-text)" }}
      >
        {value}
      </span>
      <span className="text-xs text-t-dim">{label}</span>
      {hint && <span className="text-[10px] text-t-faint">{hint}</span>}
    </div>
  );
}

export function Tag({ children, tone }: { children: React.ReactNode; tone?: string }) {
  return (
    <span
      className="inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] font-medium"
      style={{
        color: tone ?? "var(--t-dim)",
        backgroundColor: tone ? `color-mix(in oklab, ${tone} 14%, transparent)` : "var(--t-raised)",
      }}
    >
      {children}
    </span>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 py-14 text-center">
      <p className="text-sm font-medium text-t-dim">{title}</p>
      {hint && <p className="max-w-xs text-xs leading-relaxed text-t-faint">{hint}</p>}
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex items-center justify-center py-14">
      <span className="size-6 animate-spin rounded-full border-2 border-t-line border-t-t-brand" />
    </div>
  );
}
