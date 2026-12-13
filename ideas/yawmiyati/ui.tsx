"use client";

import { clearWrite, readCause, useFailures } from "@/lib/failures";
import { fmtDay, fmtWeekday, today } from "./format";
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
    /**
     * الحجم متغيّرٌ على الغلاف لا صنفٌ على كل عنصر.
     *
     * أصنافُ تيلويند وصنفُ سطح الكتابة متساويان في الأولويّة، فلو
     * وُضع الحجم في ملف الأنماط لحسمه ترتيبُ القواعد لا ترتيبُ
     * الكلمات — وهو عطبٌ وقع في هذا الموقع من قبل. والمتغيّر
     * يُقرأ في النمط المباشر فيغلب دائمًا.
     */
    <div
      data-yom
      data-read={readFont}
      style={{ "--y-size": `${readSize}px` } as React.CSSProperties}
      className="flex min-h-dvh flex-col bg-y-bg text-y-text"
    >
      {children}
    </div>
  );
}

export function TopBar({
  section,
  onGo,
  writerName,
}: {
  section: SectionKey;
  onGo: (s: SectionKey) => void;
  writerName: string;
}) {
  const iso = today();
  return (
    <header className="sticky top-0 z-30 border-b border-y-line bg-y-bg/85 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-2 px-6 pb-2 pt-3">
        <div className="flex items-baseline justify-between gap-3">
          <button
            onClick={() => onGo("write")}
            className="flex items-baseline gap-2 text-start"
          >
            <span className="text-sm font-bold tracking-wide text-y-accent">يومياتي</span>
            {writerName && (
              <span className="truncate text-[11px] text-y-faint">{writerName}</span>
            )}
          </button>

          <span className="shrink-0 text-[11px] text-y-faint">
            {fmtWeekday(iso)} · <span className="mark">{fmtDay(iso)}</span>
          </span>
        </div>

        <nav className="-mx-1 flex gap-0.5 overflow-x-auto">
          {SECTIONS.map((s) => (
            <button
              key={s.key}
              onClick={() => onGo(s.key)}
              className={
                "shrink-0 rounded-lg px-2.5 py-1.5 text-xs transition-colors " +
                (section === s.key
                  ? "bg-y-accent-soft font-semibold text-y-accent"
                  : "text-y-dim hover:text-y-text")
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
  const { reads, write } = useFailures("yawmiyati");
  if (reads.length === 0 && !write) return null;
  return (
    <div className="border-b border-y-danger/30 bg-y-danger/10">
      <div className="mx-auto w-full max-w-[1600px] px-6 py-2">
        {write && (
          <button
            onClick={() => clearWrite("yawmiyati")}
            className="flex w-full items-start gap-2 text-start"
          >
            <span className="flex-1 text-xs font-semibold text-y-danger">
              تعذّر الحفظ — {write}
            </span>
            <span className="shrink-0 text-xs text-y-danger/70">×</span>
          </button>
        )}

        {reads.length > 0 && (
          <>
            <>
              <p className="text-xs font-semibold text-y-danger">
                {readCause(reads[0]?.message ?? "")?.title ??
                  `تعذّر جلب ${reads.length === 1 ? "جدول" : `${reads.length} جداول`}`}
              </p>
              {readCause(reads[0]?.message ?? "") && (
                <p className="text-[11px] leading-relaxed text-y-danger/80">
                  {readCause(reads[0]!.message)!.fix}
                </p>
              )}
            </>
            {reads.map((r) => (
              <p key={r.key} className="truncate text-[10px] text-y-danger/80">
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

export const yBtn =
  "rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-40";
export const yPrimary = `${yBtn} bg-y-accent text-[#15121d] hover:brightness-110`;
export const yGhost = `${yBtn} border border-y-line bg-y-surface text-y-text hover:bg-y-raised`;
export const yQuiet = `${yBtn} text-y-dim hover:bg-y-raised hover:text-y-text`;
export const yDanger = `${yBtn} text-y-danger hover:bg-y-danger/10`;

/**
 * زرّ خيار: مختارٌ أو لا.
 * أساسه بلا لون حدٍّ ولا لون نصّ عمدًا — فجمعُهما مع لون المختار
 * يجعل الفائزَ ترتيبَ القواعد في ملف الأنماط لا ترتيب الكلمات.
 */
export const yOption = (on: boolean) =>
  "rounded-xl border px-3 py-2 text-xs font-medium transition-colors " +
  (on
    ? "border-y-accent bg-y-accent/15 text-y-accent"
    : "border-y-line bg-y-surface text-y-dim hover:bg-y-raised hover:text-y-text");

export const yField =
  "w-full rounded-xl border border-y-line bg-y-surface px-3 py-2.5 text-sm text-y-text outline-none transition-colors placeholder:text-y-faint focus:border-y-accent/60";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-y-line bg-y-surface p-4 ${className}`}>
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
    <div className="flex flex-col gap-1 rounded-2xl border border-y-line bg-y-surface p-4">
      <span
        className="mark text-xl font-bold tabular-nums"
        style={{ color: tone ?? "var(--y-text)" }}
      >
        {value}
      </span>
      <span className="text-xs text-y-dim">{label}</span>
      {hint && <span className="text-[10px] text-y-faint">{hint}</span>}
    </div>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 py-16 text-center">
      <p className="text-sm font-medium text-y-dim">{title}</p>
      {hint && <p className="max-w-xs text-xs leading-relaxed text-y-faint">{hint}</p>}
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex items-center justify-center py-16">
      <span className="size-6 animate-spin rounded-full border-2 border-y-line border-t-y-accent" />
    </div>
  );
}
