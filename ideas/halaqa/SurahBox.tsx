"use client";

import { useEffect, useId, useRef, useState } from "react";
import { SURAHS, findSurah, matchSurahs, surahName } from "./quran";
import { qField } from "./ui";

/**
 * اسمُ سورةٍ يُكتب، وقائمةٌ تُفتح مظلَّلةً على موضعها.
 *
 * كانت قائمةَ المتصفّح (datalist): تُفتح من الفاتحة مهما كان
 * المكتوب، لا يُظلَّل فيها شيء، ولا تُمرَّر إلى موضعك.
 *
 * فصارت قائمةً نملكها، ولا تُفتح إلّا بعد أوّل حرف: «ف» تُبقي
 * الفاتحة والفرقان وفاطر — تُطابق الاسمَ ومجرَّدَه من «ال».
 * وأوّلُها مظلَّل، يكفيه Enter. ولا تُعرض مئةٌ وأربع عشرة سورةً
 * لمن لم يكتب شيئًا بعد.
 */
export function SurahBox({
  value,
  onPick,
  placeholder,
  size = "py-2 text-sm",
}: {
  value: number | null;
  onPick: (s: number | null) => void;
  placeholder: string;
  size?: string;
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

  /** يُمرَّر إلى المظلَّل كلّما تحرّك أو فُتحت القائمة */
  useEffect(() => {
    if (!open) return;
    activeRef.current?.scrollIntoView({ block: "center" });
  }, [open, active]);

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
        onChange={(e) => {
          const v = e.target.value;
          setTyped(v);
          setActive(0);
          setOpen(Boolean(v.trim()));
          const hit = findSurah(v);
          if (hit) {
            if (hit !== value) onPick(hit);
          } else if (!v.trim()) {
            onPick(null);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            if (!open) return;
            e.preventDefault();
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
                    "flex w-full items-baseline justify-between gap-2 px-3 py-2.5 text-start text-sm transition-colors " +
                    (on ? "bg-q-brand text-white" : "text-q-text hover:bg-q-raised")
                  }
                >
                  <span className="truncate">{surahName(s)}</span>
                  <span className={`mark shrink-0 text-[11px] ${on ? "text-white/70" : "text-q-faint"}`}>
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
