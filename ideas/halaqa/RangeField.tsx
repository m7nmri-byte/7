"use client";

import { useRef, useState } from "react";
import { ayahCount } from "./quran";
import type { Spot } from "./quran";
import type { Range } from "./range";
import { EMPTY, sameRange, sameSpot } from "./range";
import { SurahBox } from "./SurahBox";
import { qField } from "./ui";

/**
 * مدًى يُكتب باليد، والمقترحُ يُعرض ولا يُفرض.
 *
 * تكتب «واق» فتُقترح الواقعة، وتكتب الآية رقمًا. وما يُكتب يبقى
 * في الحقل حتى تُغادر الحقول كلّها، فيُرفع مرّةً واحدة — ولا
 * يُرسَل كلُّ حرفٍ فيعود ليمحو ما تحت يدك.
 *
 * ولا أزرارَ معونةٍ تحت الحقول: كانت «تابِع من كذا» و«إلى آخر
 * السورة» و«امسح» — ثلاثةٌ تُقرأ قبل أن يُكتب حرف. والمعونةُ
 * صارت في القائمة نفسها: تُفتح مظلَّلةً على الموضع المرجَّح.
 *
 * و«إلى» تُملأ بنفس «من» بالضبط حين تُكتب: فأكثرُ الوِرد في
 * سورةٍ واحدة، والغالبُ أن يُعدَّل رقمُ الآية وحده. فإن حرّرتَها
 * بيدك لم تَعُد تتبع «من» — ما حرّرتَه لك لا يُنتزع منك.
 *
 * ومن كتب اسم السورة ولم يكتب آيةً فقد سمّعها كاملة: تُتمَّم
 * عند الرفع من أوّلها إلى آخرها، فيُقرأ «الناس كاملة».
 */
export function RangeField({
  label,
  value,
  last,
  onChange,
  compact,
}: {
  label: string;
  value: Range;
  /** ما سمّعه في هذا الجانب آخرَ مرّة — يُعرض بجانب الاسم */
  last: string | null;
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

  /**
   * تتميمُ ما نقص: سورةٌ بلا آيةٍ هي السورةُ كاملة.
   * فإن خلا «من» من آيته بدأ من الأولى، وإن خلا «إلى» ختم
   * بآخر سورته — ومن كتب السورة وحدها فقد سمّعها كلَّها.
   */
  const complete = (r: Range): Range => {
    if (!r.from?.s) return EMPTY;
    const from = { s: r.from.s, a: r.from.a || 1 };
    const toS = r.to?.s ?? from.s;
    return { from, to: { s: toS, a: r.to?.a || ayahCount(toS) } };
  };

  /** يُرفع ما كُتب إن كان قد تبدّل — لا مع كل حرف */
  const flush = () => {
    const next = complete(range);
    if (sameRange(sent.current, next)) return;
    sent.current = next;
    onChange(next);
  };

  /** «من» تجرّ «إلى» ما دامت تابعةً لها ولم تُحرَّر بيدٍ */
  const setFrom = (next: Spot | null) =>
    setRange((r) => ({
      from: next,
      to: !r.to || sameSpot(r.to, r.from) ? next : r.to,
    }));

  return (
    <div
      className="flex flex-col gap-1.5"
      onBlur={(e) => {
        // مغادرةُ الحقول كلّها لا الانتقال بينها
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) flush();
      }}
    >
      {/* الاسمُ في أوّل السطر، وما سمّعه آخرَ مرّةٍ في آخره */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[11px] text-q-dim">{label}</span>
        {last && <span className="truncate text-[11px] text-q-faint">{last}</span>}
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <SurahBox
          placeholder="من سورة"
          size={size}
          value={from?.s ?? null}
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

    </div>
  );
}

/** أرقامٌ هنديّةٌ من لوحة المفاتيح العربيّة تُقرأ أرقامًا */
const digits = (v: string) =>
  v
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[^0-9]/g, "");

/**
 * رقمُ آية.
 *
 * ويُحتفظ بما كُتب نصًّا لا رقمًا: فمن يمسح ليُعيد الكتابة يجد
 * الحقلَ فارغًا كما تركه، لا صفرًا يُزاحم أصابعه. وهو نصٌّ لا
 * عدد: حقلُ العدد يعرض رقمَه بلغة المتصفّح، فيخرج الرقمُ هنديًّا
 * في نظامٍ كلُّ أرقامه لاتينيّة.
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
      type="text"
      inputMode="numeric"
      value={shown}
      placeholder={max ? `${placeholder} 1–${max}` : placeholder}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        const v = digits(e.target.value);
        setTyped(v);
        const n = Number(v);
        onPick(v && n > 0 ? n : null);
      }}
      onBlur={() => setTyped(null)}
      className={`${qField} ${size} mark min-w-0 ${over ? "border-q-warn" : ""}`}
      aria-label={placeholder}
    />
  );
}
