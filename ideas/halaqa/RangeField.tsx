"use client";

import { useState } from "react";
import { SURAHS, ayahCount, findSurah, fmtRange, surahName, valid } from "./quran";
import type { Spot } from "./quran";
import type { Range } from "./range";
import { suggestFrom } from "./range";
import { qField } from "./ui";

/**
 * مدًى يُكتب باليد، والمقترحُ يُعرض ولا يُفرض.
 *
 * كانت قوائمَ منسدلة تملأ نفسها: تختار السورة فتضع لك الآية
 * الأولى وآخر السورة. وذلك يُسرع من يوافقه ويُعنت من يخالفه —
 * ومئةٌ وأربع عشرة سورةً في قائمةٍ تُمرَّر عنتٌ وحده.
 *
 * فصارت حقولًا فارغةً تُكتب: تكتب «واق» فتُقترح الواقعة، وتكتب
 * الآية رقمًا. ولا يُملأ حقلٌ من تلقائه. وما كان يُفرض صار
 * زرًّا بجانبه: «إلى آخرها» و«تابِع من حيث وقف».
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
  /** آخرُ موضعٍ بلغه في هذا الجانب — منه يُبنى المقترح */
  stop: Spot | null;
  onChange: (next: Range) => void;
  compact?: boolean;
}) {
  const { from, to } = value;
  const size = compact ? "py-1.5 text-xs" : "py-2 text-sm";

  const suggestion = suggestFrom(stop);
  const canContinue = !valid(from);
  const canFinish = Boolean(from?.s) && !valid(to);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[11px] text-q-dim">{label}</span>

        {valid(from) ? (
          <span className="text-[11px] font-medium text-q-brand">{fmtRange(from, to)}</span>
        ) : (
          canContinue && (
            <Hint
              onClick={() => onChange({ from: suggestion, to: null })}
              text={stop ? `تابِع من ${surahName(suggestion.s)} ${suggestion.a}` : "ابدأ من الفاتحة ١"}
            />
          )
        )}
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <SurahBox
          placeholder="من سورة"
          size={size}
          surah={from?.s ?? null}
          onPick={(s) => onChange({ from: s ? { s, a: from?.a ?? 0 } : null, to })}
        />
        <AyahBox
          placeholder="آية"
          size={size}
          surah={from?.s ?? null}
          ayah={from?.a ?? null}
          onPick={(a) => onChange({ from: from?.s ? { s: from.s, a: a ?? 0 } : from, to })}
        />
        <SurahBox
          placeholder="إلى سورة"
          size={size}
          surah={to?.s ?? null}
          onPick={(s) => onChange({ from, to: s ? { s, a: to?.a ?? 0 } : null })}
        />
        <AyahBox
          placeholder="آية"
          size={size}
          surah={to?.s ?? null}
          ayah={to?.a ?? null}
          onPick={(a) => onChange({ from, to: to?.s ? { s: to.s, a: a ?? 0 } : to })}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {canFinish && from && (
          <Hint
            onClick={() => onChange({ from, to: { s: from.s, a: ayahCount(from.s) } })}
            text={`إلى آخر ${surahName(from.s)} (${ayahCount(from.s)})`}
          />
        )}

        {(from || to) && (
          <button
            onClick={() => onChange({ from: null, to: null })}
            className="text-[10px] text-q-faint transition-colors hover:text-q-danger"
          >
            امسح
          </button>
        )}
      </div>

      {/* قائمةُ السور تخدم كل الحقول، وتُكتب مرّةً في الصفحة */}
      <datalist id="hal-surahs">
        {SURAHS.map((s) => (
          <option key={s.name} value={s.name} />
        ))}
      </datalist>
    </div>
  );
}

function Hint({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="rounded-md bg-q-raised px-1.5 py-0.5 text-[10px] font-medium text-q-dim transition-colors hover:bg-q-brand-soft hover:text-q-brand"
    >
      {text}
    </button>
  );
}

/**
 * اسمُ سورةٍ يُكتب.
 *
 * ويُحتفظ بما كُتب كما كُتب ما دام يُكتب، فلا يُصحَّح الحرفُ تحت
 * اليد. فإذا فُرغ منه حُوّل إلى رقمه إن عُرف، وإلّا بقي النصّ
 * وعليه علامةٌ أنّه لم يُعرف.
 */
function SurahBox({
  placeholder,
  size,
  surah,
  onPick,
}: {
  placeholder: string;
  size: string;
  surah: number | null;
  onPick: (s: number | null) => void;
}) {
  const [typed, setTyped] = useState<string | null>(null);
  const shown = typed ?? (surah ? surahName(surah) : "");
  const unknown = typed !== null && typed.trim() !== "" && findSurah(typed) === null;

  return (
    <input
      list="hal-surahs"
      value={shown}
      placeholder={placeholder}
      spellCheck={false}
      onChange={(e) => {
        const v = e.target.value;
        setTyped(v);
        const hit = findSurah(v);
        if (hit) {
          if (hit !== surah) onPick(hit);
        } else if (!v.trim()) {
          onPick(null);
        }
      }}
      onBlur={() => {
        // ما عُرف يُعرض باسمه التامّ، وما لم يُعرف يبقى كما كُتب وعليه العلامة
        if (typed !== null && (!typed.trim() || findSurah(typed))) setTyped(null);
      }}
      className={`${qField} ${size} min-w-0 ${unknown ? "border-q-warn" : ""}`}
      aria-label={placeholder}
    />
  );
}

function AyahBox({
  placeholder,
  size,
  surah,
  ayah,
  onPick,
}: {
  placeholder: string;
  size: string;
  surah: number | null;
  ayah: number | null;
  onPick: (a: number | null) => void;
}) {
  const max = surah ? ayahCount(surah) : undefined;
  const over = Boolean(ayah && max && ayah > max);

  return (
    <input
      type="number"
      inputMode="numeric"
      min={1}
      max={max}
      value={ayah ? String(ayah) : ""}
      placeholder={max ? `${placeholder} ١–${max}` : placeholder}
      onChange={(e) => {
        const n = Number(e.target.value);
        onPick(Number.isFinite(n) && n > 0 ? n : null);
      }}
      className={`${qField} ${size} mark min-w-0 ${over ? "border-q-warn" : ""}`}
      aria-label={placeholder}
    />
  );
}
