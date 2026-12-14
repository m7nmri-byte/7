"use client";

import { useRef, useState } from "react";
import { ayahCount, findSurah, fmtSpot, surahName, valid } from "./quran";
import type { Spot } from "./quran";
import { qField } from "./ui";

const same = (a: Spot | null, b: Spot | null) =>
  (a?.s ?? null) === (b?.s ?? null) && (a?.a ?? null) === (b?.a ?? null);

/**
 * موضعٌ واحد في المصحف — يُكتب كما يُكتب المدى، فارغًا حتى يُملأ.
 *
 * وما يُكتب يبقى في الحقل حتى يُغادَر، ثمّ يُرفع مرّةً. ولو رُفع
 * مع كل حرفٍ لأعادت الشاشةُ رسمَ نفسها قبل أن يعود ما أُرسل،
 * فتعرض الفارغَ الذي كان ويختفي ما كُتب تحت اليد.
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
  const [spot, setSpot] = useState<Spot | null>(value);
  const sent = useRef<Spot | null>(value);

  const [typedSurah, setTypedSurah] = useState<string | null>(null);
  const [typedAyah, setTypedAyah] = useState<string | null>(null);

  const shownSurah = typedSurah ?? (spot?.s ? surahName(spot.s) : "");
  const shownAyah = typedAyah ?? (spot?.a ? String(spot.a) : "");
  const unknown = typedSurah !== null && typedSurah.trim() !== "" && findSurah(typedSurah) === null;
  const max = spot?.s ? ayahCount(spot.s) : undefined;

  const flush = () => {
    if (same(sent.current, spot)) return;
    sent.current = spot;
    onChange(spot);
  };

  return (
    <div
      className="flex flex-col gap-1.5"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) flush();
      }}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs text-q-dim">{label}</span>
        {valid(spot) && <span className="text-[11px] font-medium text-q-brand">{fmtSpot(spot)}</span>}
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <input
          list="hal-surahs"
          value={shownSurah}
          placeholder="السورة"
          spellCheck={false}
          onChange={(e) => {
            const v = e.target.value;
            setTypedSurah(v);
            const hit = findSurah(v);
            if (hit) {
              if (hit !== spot?.s) setSpot({ s: hit, a: spot?.a ?? 0 });
            } else if (!v.trim()) {
              setSpot(null);
            }
          }}
          onBlur={() => {
            if (typedSurah !== null && (!typedSurah.trim() || findSurah(typedSurah)))
              setTypedSurah(null);
          }}
          className={`${qField} py-2 text-sm ${unknown ? "border-q-warn" : ""}`}
          aria-label={`${label} — السورة`}
        />

        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={max}
          value={shownAyah}
          placeholder={max ? `آية 1–${max}` : "آية"}
          onChange={(e) => {
            const v = e.target.value;
            setTypedAyah(v);
            if (!spot?.s) return;
            const n = Number(v);
            setSpot({ s: spot.s, a: v.trim() && Number.isFinite(n) && n > 0 ? n : 0 });
          }}
          onBlur={() => setTypedAyah(null)}
          className={`${qField} mark py-2 text-sm`}
          aria-label={`${label} — الآية`}
        />
      </div>
    </div>
  );
}
