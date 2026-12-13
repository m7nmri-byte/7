"use client";

import { useState } from "react";
import { SURAHS, ayahCount, findSurah, fmtSpot, surahName, valid } from "./quran";
import type { Spot } from "./quran";
import { qField } from "./ui";

/**
 * موضعٌ واحد في المصحف — يُكتب كما يُكتب المدى، فارغًا حتى يُملأ.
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
  const [typed, setTyped] = useState<string | null>(null);
  const shown = typed ?? (value?.s ? surahName(value.s) : "");
  const unknown = typed !== null && typed.trim() !== "" && findSurah(typed) === null;
  const max = value?.s ? ayahCount(value.s) : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs text-q-dim">{label}</span>
        {valid(value) && <span className="text-[11px] font-medium text-q-brand">{fmtSpot(value)}</span>}
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <input
          list="hal-surahs"
          value={shown}
          placeholder="السورة"
          spellCheck={false}
          onChange={(e) => {
            const v = e.target.value;
            setTyped(v);
            const hit = findSurah(v);
            if (hit) {
              setTyped(null);
              onChange({ s: hit, a: value?.a ?? 0 });
            } else if (!v.trim()) {
              onChange(null);
            }
          }}
          onBlur={() => {
            if (typed !== null && !findSurah(typed)) {
              if (!typed.trim()) onChange(null);
              setTyped(null);
            }
          }}
          className={`${qField} py-2 text-sm ${unknown ? "border-q-warn" : ""}`}
          aria-label={`${label} — السورة`}
        />

        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={max}
          value={value?.a ? String(value.a) : ""}
          placeholder={max ? `آية ١–${max}` : "آية"}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (!value?.s) return;
            onChange({ s: value.s, a: Number.isFinite(n) && n > 0 ? n : 0 });
          }}
          className={`${qField} mark py-2 text-sm`}
          aria-label={`${label} — الآية`}
        />
      </div>

      <datalist id="hal-surahs">
        {SURAHS.map((s) => (
          <option key={s.name} value={s.name} />
        ))}
      </datalist>
    </div>
  );
}
