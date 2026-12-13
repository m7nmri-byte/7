"use client";

import { clearWrite, readCause, useFailures } from "@/lib/failures";
import type { SectionKey } from "./nav";
import { SECTIONS } from "./nav";

/**
 * دفترٌ لا لوحةُ تحكّم.
 *
 * لا قائمة جانبية هنا — عمودٌ واحد في وسط الشاشة كصفحةٍ في كتاب،
 * وترويسةٌ خفيفة فوقه. القائمة الجانبية تُحسن في نظامٍ ذي جداول،
 * وتزاحم الكتابةَ في دفتر.
 */
export function Shell({
  readFont,
  readSize,
  children,
}: {
  readFont: string;
  readSize: number;
  children: React.ReactNode;
}) {
  return (
    /** الحجم متغيّرٌ على الغلاف، يُقرأ في النمط المباشر فيغلب أصناف تيلويند */
    <div
      data-msr
      data-read={readFont}
      style={{ "--s-size": `${readSize}px` } as React.CSSProperties}
      className="flex min-h-dvh flex-col bg-s-bg text-s-text"
    >
      {children}
    </div>
  );
}

export function TopBar({
  section,
  onGo,
  writerName,
  subtitle,
}: {
  section: SectionKey;
  onGo: (s: SectionKey) => void;
  writerName: string;
  subtitle: string;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-s-line bg-s-bg/85 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-2 px-6 pb-2 pt-3">
        <div className="flex items-baseline justify-between gap-3">
          <button
            onClick={() => onGo("topics")}
            className="flex items-baseline gap-2 text-start"
          >
            <span className="text-sm font-bold tracking-wide text-s-brand">مسارات</span>
            {writerName && (
              <span className="truncate text-[11px] text-s-faint">{writerName}</span>
            )}
          </button>

          <span className="shrink-0 text-[11px] text-s-faint">{subtitle}</span>
        </div>

        <nav className="-mx-1 flex gap-0.5 overflow-x-auto">
          {SECTIONS.map((s) => (
            <button
              key={s.key}
              onClick={() => onGo(s.key)}
              className={
                "shrink-0 rounded-lg px-2.5 py-1.5 text-xs transition-colors " +
                (section === s.key
                  ? "bg-s-brand-soft font-semibold text-s-brand"
                  : "text-s-dim hover:text-s-text")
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

/** العمود الذي يُقرأ فيه كل شيء — عرضٌ واحد في كل الشاشات */
export function Column({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[1600px] flex-1 px-6 py-6">{children}</main>
  );
}

/** شريط يعترف بما تعذّر — فلا تظهر شاشةٌ ممنوعة كشاشةٍ فارغة */
export function FailureBar() {
  const { reads, write } = useFailures("masarat");
  if (reads.length === 0 && !write) return null;
  return (
    <div className="border-b border-s-danger/30 bg-s-danger/10">
      <div className="mx-auto w-full max-w-[1600px] px-6 py-2">
        {write && (
          <button
            onClick={() => clearWrite("masarat")}
            className="flex w-full items-start gap-2 text-start"
          >
            <span className="flex-1 text-xs font-semibold text-s-danger">
              تعذّر الحفظ — {write}
            </span>
            <span className="shrink-0 text-xs text-s-danger/70">×</span>
          </button>
        )}

        {reads.length > 0 && (
          <>
            <>
              <p className="text-xs font-semibold text-s-danger">
                {readCause(reads[0]?.message ?? "")?.title ??
                  `تعذّر جلب ${reads.length === 1 ? "جدول" : `${reads.length} جداول`}`}
              </p>
              {readCause(reads[0]?.message ?? "") && (
                <p className="text-[11px] leading-relaxed text-s-danger/80">
                  {readCause(reads[0]!.message)!.fix}
                </p>
              )}
            </>
            {reads.map((r) => (
              <p key={r.key} className="truncate text-[10px] text-s-danger/80">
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

export const sBtn =
  "rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-40";
export const sPrimary = `${sBtn} bg-s-brand text-white hover:bg-s-brand-deep`;
export const sGhost = `${sBtn} border border-s-line bg-s-surface text-s-text hover:bg-s-raised`;
export const sQuiet = `${sBtn} text-s-dim hover:bg-s-raised hover:text-s-text`;
export const sDanger = `${sBtn} text-s-danger hover:bg-s-danger/10`;

/**
 * زرّ خيار: مختارٌ أو لا.
 * أساسه بلا لون حدٍّ ولا لون نصّ عمدًا — فجمعُهما مع لون المختار
 * يجعل الفائزَ ترتيبَ القواعد في ملف الأنماط لا ترتيب الكلمات.
 */
export const sOption = (on: boolean) =>
  "rounded-xl border px-3 py-2 text-xs font-medium transition-colors " +
  (on
    ? "border-s-brand bg-s-brand/10 text-s-brand"
    : "border-s-line bg-s-surface text-s-dim hover:bg-s-raised hover:text-s-text");

export const sField =
  "w-full rounded-xl border border-s-line bg-s-surface px-3 py-2.5 text-sm text-s-text outline-none transition-colors placeholder:text-s-faint focus:border-s-brand/60";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-s-line bg-s-surface p-4 shadow-s-sm ${className}`}>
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
    <div className="flex flex-col gap-1 rounded-2xl border border-s-line bg-s-surface p-4">
      <span
        className="mark text-xl font-bold tabular-nums"
        style={{ color: tone ?? "var(--s-text)" }}
      >
        {value}
      </span>
      <span className="text-xs text-s-dim">{label}</span>
      {hint && <span className="text-[10px] text-s-faint">{hint}</span>}
    </div>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 py-16 text-center">
      <p className="text-sm font-medium text-s-dim">{title}</p>
      {hint && <p className="max-w-xs text-xs leading-relaxed text-s-faint">{hint}</p>}
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex items-center justify-center py-16">
      <span className="size-6 animate-spin rounded-full border-2 border-s-line border-t-s-brand" />
    </div>
  );
}
