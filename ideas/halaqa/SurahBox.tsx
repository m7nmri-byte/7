"use client";

import { useEffect, useId, useRef, useState } from "react";
import { SURAHS, findSurah, matchSurahs, surahName } from "./quran";
import { qField } from "./ui";

/**
 * اسمُ سورةٍ يُكتب، وقائمةٌ تُفتح مظلَّلةً على موضعها.
 *
 * كانت قائمةَ المتصفّح (datalist): تُفتح من الفاتحة مهما كان
 * المكتوب، لا يُظلَّل فيها شيء، ولا تُمرَّر إلى موضعك — فمن أراد
 * المرسلات في الجوال مرَّر مئةً وستًّا وسبعين سطرًا.
 *
 * فصارت قائمةً نملكها: تُفتح على السورة التي في الحقل، وإن كان
 * فارغًا فعلى السورة التي يُرجَّح أن تُطلب — ورْدُ أمس في «من»،
 * وسورةُ «من» في «إلى». مظلَّلةً مُمرَّرًا إليها، يكفيها Enter.
 *
 * وما يُكتب يُرشِّح القائمة: «واق» تُبقي الواقعة.
 */
export function SurahBox({
  value,
  onPick,
  placeholder,
  size = "py-2 text-sm",
  /** سورةٌ تُظلَّل حين يكون الحقل فارغًا — ترجيحٌ لا ملء */
  hint,
}: {
  value: number | null;
  onPick: (s: number | null) => void;
  placeholder: string;
  size?: string;
  hint?: number | null;
}) {
  const listId = useId();
  const [typed, setTyped] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const list = useRef<HTMLUListElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  const shown = typed ?? (value ? surahName(value) : "");
  const unknown = typed !== null && typed.trim() !== "" && findSurah(typed) === null;

  /** ما يُعرض: كلُّ السور إن لم يُكتب شيء، وإلّا ما يُشبه المكتوب */
  const options = matchSurahs(typed ?? "");

  /** المظلَّل: ما في الحقل، فإن خلا فالمرجَّح، فإن لم يكن فأوّلُ القائمة */
  const focused = value ?? hint ?? null;

  /** يُمرَّر إلى المظلَّل كلّما تحرّك أو فُتحت القائمة */
  useEffect(() => {
    if (!open) return;
    activeRef.current?.scrollIntoView({ block: "center" });
  }, [open, active]);

  const show = () => {
    const at = options.indexOf(focused ?? 0);
    setActive(at >= 0 ? at : 0);
    setOpen(true);
  };

  const choose = (s: number) => {
    setTyped(null);
    setOpen(false);
    onPick(s);
  };

  return (
    <div className="relative min-w-0">
      <input
        value={shown}
        placeholder={placeholder}
        spellCheck={false}
        autoComplete="off"
        onFocus={show}
        onClick={show}
        onChange={(e) => {
          const v = e.target.value;
          setTyped(v);
          setActive(0);
          setOpen(true);
          const hit = findSurah(v);
          if (hit) {
            if (hit !== value) onPick(hit);
          } else if (!v.trim()) {
            onPick(null);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (!open) {
              show();
              return;
            }
            setActive((i) => {
              const n = options.length;
              return n ? (i + (e.key === "ArrowDown" ? 1 : n - 1)) % n : 0;
            });
          } else if (e.key === "Enter") {
            if (open && options[active]) {
              e.preventDefault();
              choose(options[active]);
            }
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        onBlur={() => {
          setOpen(false);
          // ما عُرف يُعرض باسمه التامّ، وما لم يُعرف يبقى كما كُتب وعليه العلامة
          if (typed !== null && (!typed.trim() || findSurah(typed))) setTyped(null);
        }}
        className={`${qField} ${size} min-w-0 ${unknown ? "border-q-warn" : ""}`}
        aria-label={placeholder}
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && options[active] ? `${listId}-${options[active]}` : undefined}
        aria-autocomplete="list"
        role="combobox"
      />

      {open && options.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          ref={list}
          // النقرُ لا يُخرج التركيز من الحقل، فلا تُغلق القائمة قبل أن تُختار
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 top-full z-40 mt-1 max-h-60 overflow-y-auto rounded-xl border border-q-line bg-q-surface py-1 shadow-lg"
        >
          {options.map((s, i) => {
            const on = i === active;
            return (
              <li key={s} id={`${listId}-${s}`} role="option" aria-selected={on}>
                <button
                  ref={on ? activeRef : undefined}
                  onClick={() => choose(s)}
                  onMouseEnter={() => setActive(i)}
                  className={
                    "flex w-full items-baseline justify-between gap-2 px-3 py-1.5 text-start text-xs transition-colors " +
                    (on ? "bg-q-brand text-white" : "text-q-text hover:bg-q-raised")
                  }
                >
                  <span className="truncate">{surahName(s)}</span>
                  <span className={`mark shrink-0 text-[10px] ${on ? "text-white/70" : "text-q-faint"}`}>
                    {SURAHS[s - 1].ayahs}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
