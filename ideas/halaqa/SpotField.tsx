"use client";

import { SURAHS, ayahCount, fmtSpot, valid } from "./quran";
import type { Spot } from "./quran";
import { qField } from "./ui";

/**
 * موضعٌ واحد في المصحف — سورةٌ وآية.
 *
 * يُستعمل لِما ليس مدًى: أين وصل حفظُ الطالب قبل أن يدخل النظام.
 */
export function SpotField({
  value,
  onChange,
  label,
}: {
  value: Spot | null;
  onChange: (next: Spot | null) => void;
  label: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs text-q-dim">{label}</span>
        {valid(value) && (
          <span className="text-[11px] font-medium text-q-brand">{fmtSpot(value)}</span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <select
          value={value?.s ?? ""}
          onChange={(e) => onChange(e.target.value ? { s: Number(e.target.value), a: 1 } : null)}
          className={`${qField} py-2 text-sm`}
          aria-label={`${label} — السورة`}
        >
          <option value="">السورة…</option>
          {SURAHS.map((s, i) => (
            <option key={s.name} value={i + 1}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={value?.a ?? ""}
          disabled={!value}
          onChange={(e) => value && onChange({ s: value.s, a: Number(e.target.value) })}
          className={`${qField} mark py-2 text-sm`}
          aria-label={`${label} — الآية`}
        >
          <option value="">آية</option>
          {value &&
            Array.from({ length: ayahCount(value.s) }, (_, i) => i + 1).map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
        </select>
      </div>
    </div>
  );
}
