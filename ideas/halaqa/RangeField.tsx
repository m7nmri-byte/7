"use client";

import { useRef, useState } from "react";
import { ayahCount, fmtRange, surahName, valid } from "./quran";
import type { Spot } from "./quran";
import type { Range } from "./range";
import { sameRange, sameSpot, suggestFrom } from "./range";
import { SurahBox } from "./SurahBox";
import { qField } from "./ui";

/**
 * مدًى يُكتب باليد، والمقترحُ يُعرض ولا يُفرض.
 *
 * تكتب «واق» فتُقترح الواقعة، وتكتب الآية رقمًا. وما يُكتب يبقى
 * في الحقل حتى تُغادر الحقول كلّها، فيُرفع مرّةً واحدة — ولا
 * يُرسَل كلُّ حرفٍ فيعود ليمحو ما تحت يدك.
 *
 * و«إلى» تُملأ بنفس «من» بالضبط حين تُكتب: فأكثرُ الوِرد في
 * سورةٍ واحدة، والغالبُ أن يُعدَّل رقمُ الآية وحده. فإن حرّرتَها
 * بيدك لم تَعُد تتبع «من» — ما حرّرتَه لك لا يُنتزع منك.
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
  /** آخرُ موضعٍ بلغه في هذا الجانب — منه يُبنى المقترح وعليه تُظلَّل القائمة */
  stop: Spot | null;
  onChange: (next: Range) => void;
  compact?: boolean;
}) {
  /**
   * ما في الحقول الآن. يبدأ ممّا في السجلّ، ثمّ هو وحده المرجع
   * حتى يُرفع. وإن تبدّل المدى من خارج الحقل رُكِّب الحقلُ من
   * جديد بمفتاحه، فيبدأ ممّا صار.
   */
  const [range, setRange] = useState<Range>(value);
  const sent = useRef<Range>(value);

  const { from, to } = range;
  const size = compact ? "py-1.5 text-xs" : "py-2 text-sm";

  /** يُرفع ما كُتب إن كان قد تبدّل — لا مع كل حرف */
  const flush = () => {
    if (sameRange(sent.current, range)) return;
    sent.current = range;
    onChange(range);
  };

  /** زرُّ مقترَحٍ أو مسحٍ: يُكتب ويُرفع في الحال، فلا انتظار لمغادرة */
  const commit = (next: Range) => {
    setRange(next);
    sent.current = next;
    onChange(next);
  };

  /** «من» تجرّ «إلى» ما دامت تابعةً لها ولم تُحرَّر بيدٍ */
  const setFrom = (next: Spot | null) =>
    setRange((r) => ({
      from: next,
      to: !r.to || sameSpot(r.to, r.from) ? next : r.to,
    }));

  const suggestion = suggestFrom(stop);
  const canContinue = !valid(from);
  const atEnd = Boolean(from?.s && to?.s === from.s && to.a === ayahCount(from.s));

  return (
    <div
      className="flex flex-col gap-1.5"
      onBlur={(e) => {
        // مغادرةُ الحقول كلّها لا الانتقال بينها
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) flush();
      }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[11px] text-q-dim">{label}</span>

        {valid(from) ? (
          <span className="text-[11px] font-medium text-q-brand">{fmtRange(from, to)}</span>
        ) : (
          canContinue && (
            <Hint
              onClick={() => commit({ from: suggestion, to: suggestion })}
              text={stop ? `تابِع من ${surahName(suggestion.s)} ${suggestion.a}` : "ابدأ من الفاتحة 1"}
            />
          )
        )}
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <SurahBox
          placeholder="من سورة"
          size={size}
          value={from?.s ?? null}
          hint={stop?.s ?? null}
          onPick={(s) => setFrom(s ? { s, a: from?.a ?? 0 } : null)}
        />
        <AyahBox
          placeholder="آية"
          size={size}
          surah={from?.s ?? null}
          ayah={from?.a ?? null}
          onPick={(a) => setFrom(from?.s ? { s: from.s, a: a ?? 0 } : from)}
        />
        <SurahBox
          placeholder="إلى سورة"
          size={size}
          value={to?.s ?? null}
          hint={from?.s ?? null}
          onPick={(s) => setRange({ from, to: s ? { s, a: to?.a ?? 0 } : null })}
        />
        <AyahBox
          placeholder="آية"
          size={size}
          surah={to?.s ?? null}
          ayah={to?.a ?? null}
          onPick={(a) => setRange({ from, to: to?.s ? { s: to.s, a: a ?? 0 } : to })}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {from?.s && !atEnd && (
          <Hint
            onClick={() => commit({ from, to: { s: from.s, a: ayahCount(from.s) } })}
            text={`إلى آخر ${surahName(from.s)} (${ayahCount(from.s)})`}
          />
        )}

        {(from || to) && (
          <button
            onClick={() => commit({ from: null, to: null })}
            className="text-[10px] text-q-faint transition-colors hover:text-q-danger"
          >
            امسح
          </button>
        )}
      </div>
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
 * رقمُ آية.
 *
 * ويُحتفظ بما كُتب نصًّا لا رقمًا: فمن يمسح ليُعيد الكتابة يجد
 * الحقلَ فارغًا كما تركه، لا صفرًا يُزاحم أصابعه.
 */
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
  const [typed, setTyped] = useState<string | null>(null);
  const shown = typed ?? (ayah ? String(ayah) : "");
  const max = surah ? ayahCount(surah) : undefined;
  const over = Boolean(ayah && max && ayah > max);

  return (
    <input
      type="number"
      inputMode="numeric"
      min={1}
      max={max}
      value={shown}
      placeholder={max ? `${placeholder} 1–${max}` : placeholder}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        const v = e.target.value;
        setTyped(v);
        const n = Number(v);
        onPick(v.trim() && Number.isFinite(n) && n > 0 ? n : null);
      }}
      onBlur={() => setTyped(null)}
      className={`${qField} ${size} mark min-w-0 ${over ? "border-q-warn" : ""}`}
      aria-label={placeholder}
    />
  );
}
