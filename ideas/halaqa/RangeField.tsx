"use client";

import { SURAHS, ayahCount, fmtRange, valid } from "./quran";
import type { Spot } from "./quran";
import type { Range } from "./range";
import {
  onPickFromAyah,
  onPickFromSurah,
  onPickToAyah,
  onPickToSurah,
  suggestFrom,
  toAyahFloor,
  toSurahFloor,
} from "./range";
import { qField } from "./ui";

/**
 * اختيارُ مدًى من المصحف: أربع قوائم منسدلة لا كتابةٌ حرّة.
 *
 * والقوائم تضيق بعضها ببعض: سورُ «إلى» لا تسبق سورة «من»،
 * وآياتُها لا تسبق آيتها في السورة نفسها. فلا يُكتب مدًى مقلوب
 * أصلًا، ولا يُحتاج إلى تحذيرٍ بعد وقوعه.
 */
export function RangeField({
  label,
  value,
  stop,
  onChange,
  compact,
}: {
  label: string;
  value: Range;
  /** آخرُ موضعٍ بلغه في هذا الجانب — عليه يُبنى الاقتراح */
  stop: Spot | null;
  onChange: (next: Range) => void;
  compact?: boolean;
}) {
  const { from, to } = value;
  const suggestion = suggestFrom(stop);
  const floorS = toSurahFloor(value);
  const floorA = toAyahFloor(value);

  const set = (next: Range) => onChange(next);

  const sel = `${qField} ${compact ? "py-1.5 text-xs" : "py-2 text-sm"} min-w-0`;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[11px] text-q-dim">{label}</span>

        {valid(from) ? (
          <span className="text-[11px] font-medium text-q-brand">{fmtRange(from, to)}</span>
        ) : (
          <button
            onClick={() => set(onPickFromSurah(suggestion.s, stop))}
            className="rounded-md bg-q-raised px-1.5 py-0.5 text-[10px] font-medium text-q-dim transition-colors hover:bg-q-brand-soft hover:text-q-brand"
          >
            {stop ? `تابِع من ${SURAHS[suggestion.s - 1].name}` : "ابدأ من الفاتحة"}
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <select
          value={from?.s ?? ""}
          onChange={(e) =>
            set(e.target.value ? onPickFromSurah(Number(e.target.value), stop) : { from: null, to: null })
          }
          className={sel}
          aria-label={`${label} — سورة البداية`}
        >
          <option value="">من سورة…</option>
          {SURAHS.map((s, i) => (
            <option key={s.name} value={i + 1}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={from?.a ?? ""}
          disabled={!from}
          onChange={(e) => set(onPickFromAyah(value, Number(e.target.value)))}
          className={`${sel} mark`}
          aria-label={`${label} — آية البداية`}
        >
          <option value="">آية</option>
          {from &&
            Array.from({ length: ayahCount(from.s) }, (_, i) => i + 1).map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
        </select>

        <select
          value={to?.s ?? ""}
          disabled={!from}
          onChange={(e) => set(onPickToSurah(value, Number(e.target.value)))}
          className={sel}
          aria-label={`${label} — سورة النهاية`}
        >
          <option value="">إلى سورة…</option>
          {SURAHS.map((s, i) => i + 1).filter((i) => i >= floorS).map((i) => (
            <option key={i} value={i}>
              {SURAHS[i - 1].name}
            </option>
          ))}
        </select>

        <select
          value={to?.a ?? ""}
          disabled={!to}
          onChange={(e) => set(onPickToAyah(value, Number(e.target.value)))}
          className={`${sel} mark`}
          aria-label={`${label} — آية النهاية`}
        >
          <option value="">آية</option>
          {to &&
            Array.from({ length: ayahCount(to.s) }, (_, i) => i + 1)
              .filter((a) => a >= floorA)
              .map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
        </select>
      </div>

      {valid(from) && (
        <button
          onClick={() => set({ from: null, to: null })}
          className="self-start text-[10px] text-q-faint transition-colors hover:text-q-danger"
        >
          امسح
        </button>
      )}
    </div>
  );
}
