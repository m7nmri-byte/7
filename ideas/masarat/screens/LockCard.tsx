"use client";

import { useState } from "react";
import type { Settings } from "../types";
import { saveSettings } from "../db";
import { LOCK_SPANS, derive, matches, newSalt, openFor, shut } from "../lock";
import { Card, sField, sGhost, sOption, sPrimary, sQuiet } from "../ui";

export function LockCard({
  settings,
  onChanged,
}: {
  settings: Settings | null;
  onChanged: () => void;
}) {
  const has = Boolean(settings?.lock_hash && settings?.lock_salt);
  const span = Number(settings?.lock_minutes) || 0;

  /**
   * جاهزيّة الجدول تُكشف قبل أن يُضغط زرّ.
   *
   * الصفّ يأتي بما في الجدول من أعمدة، فإن لم يكن فيه
   * lock_minutes فالأعمدة لم تُضف بعد. وإظهار ذلك قبل الضغط
   * أصدق من تركه يكتب كلمةً ويضغط ثمّ يقرأ عطبًا لا يدري ما
   * يصنع به.
   */
  const ready = settings === null || "lock_minutes" in settings;

  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const reset = () => {
    setOpen(false);
    setCurrent("");
    setPass("");
    setPass2("");
    setError(null);
  };

  /** تغيير الكلمة أو وضعها أوّل مرّة */
  const save = async () => {
    setError(null);

    if (has && !current) {
      setError("اكتب الكلمة الحالية أوّلًا");
      return;
    }
    if (pass.length < 4) {
      setError("اجعلها أربعة محارف فأكثر");
      return;
    }
    if (pass !== pass2) {
      setError("الكلمتان غير متطابقتين");
      return;
    }

    setBusy(true);
    try {
      if (has) {
        const ok = await matches(current, settings!.lock_salt ?? "", settings!.lock_hash ?? "");
        if (!ok) {
          setError("الكلمة الحالية ليست هي");
          return;
        }
      }

      const salt = newSalt();
      const hash = await derive(pass, salt);
      await saveSettings({ lock_hash: hash, lock_salt: salt });

      /** من وضع القفل الآن لا يُطرد من كرّاسه فورًا */
      openFor(span);
      reset();
      setNote(has ? "بُدّلت الكلمة" : "أُقفل الكرّاس");
      window.setTimeout(() => setNote(null), 2600);
      onChanged();
    } catch (e) {
      /** العطب يُقرأ حيث وقع، لا في شريطٍ في أعلى الصفحة وحده */
      const msg = e instanceof Error ? e.message : "تعذّر الحفظ";
      setError(
        msg.includes("schema cache") || msg.includes("lock_hash")
          ? "القفل لم يُهيَّأ في قاعدة البيانات — شغّل sql/masarat-lock.sql ثمّ حدّث الصفحة"
          : msg,
      );
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setError(null);
    if (!current) {
      setError("اكتب الكلمة الحالية لرفع القفل");
      return;
    }
    setBusy(true);
    try {
      const ok = await matches(current, settings!.lock_salt ?? "", settings!.lock_hash ?? "");
      if (!ok) {
        setError("ليست هي");
        return;
      }
      await saveSettings({ lock_hash: null, lock_salt: null });
      shut();
      reset();
      setNote("رُفع القفل");
      window.setTimeout(() => setNote(null), 2600);
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const setSpan = async (v: number) => {
    await saveSettings({ lock_minutes: v });
    openFor(v);
    onChanged();
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xs font-semibold text-s-dim">قفل الكرّاس</h3>
        <span className={`text-[11px] ${has ? "text-s-ok" : "text-s-faint"}`}>
          {has ? "مقفل" : "مفتوح"}
        </span>
      </div>

      <p className="text-[11px] leading-relaxed text-s-faint">
        يُسأل عن الكلمة عند كل فتحٍ للكرّاس، ويُقفل من نفسه بعد سكون. ويحمي من عينٍ
        عابرة على جهازٍ مفتوح — لا ممّن يملك حسابك في الموقع، فالكتابات مخزّنةٌ كما
        هي ويصل إليها من غير هذه الشاشة.
      </p>

      {has && (
        <div className="flex flex-col gap-2 border-t border-s-line pt-3">
          <span className="text-[11px] text-s-dim">يُقفل بعد سكون</span>
          <div className="flex flex-wrap gap-1.5">
            {LOCK_SPANS.map((s) => (
              <button key={s.v} onClick={() => void setSpan(s.v)} className={sOption(span === s.v)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {!ready ? (
        <div className="flex flex-col gap-2 border-t border-s-line pt-3">
          <p className="rounded-xl bg-s-warn/10 p-3 text-[11px] leading-relaxed text-s-warn">
            القفل لم يُهيَّأ في قاعدة البيانات بعد. في محرّر SQL في Supabase شغّل
            <span className="mark"> sql/masarat-lock.sql </span>— ثلاثة أعمدة على
            جدولٍ قائم — ثمّ حدّث هذه الصفحة.
          </p>
          <p className="text-[10px] leading-relaxed text-s-faint">
            وإن كنت قد شغّلته ولم يتغيّر شيء، فالسبب أنّ الوسيط يُخبّئ شكل
            الجداول. شغّل
            <span className="mark"> notify pgrst, &apos;reload schema&apos;; </span>
            وحده، وهو في آخر الملف نفسه.
          </p>
        </div>
      ) : !open ? (
        <div className="flex flex-wrap gap-2 border-t border-s-line pt-3">
          <button onClick={() => setOpen(true)} className={has ? sGhost : sPrimary}>
            {has ? "بدّل الكلمة أو ارفع القفل" : "أقفل الكرّاس بكلمة"}
          </button>
          {has && (
            <button
              onClick={() => {
                shut();
                setNote("أُقفل الآن");
                window.setTimeout(() => setNote(null), 2000);
              }}
              className={sQuiet}
            >
              أقفله الآن
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2 border-t border-s-line pt-3">
          {has && (
            <input
              type="password"
              autoComplete="current-password"
              dir="ltr"
              placeholder="الكلمة الحالية"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className={sField}
            />
          )}
          <input
            type="password"
            autoComplete="new-password"
            dir="ltr"
            placeholder={has ? "الكلمة الجديدة" : "كلمة القفل"}
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            className={sField}
          />
          <input
            type="password"
            autoComplete="new-password"
            dir="ltr"
            placeholder="أعِدها للتأكيد"
            value={pass2}
            onChange={(e) => setPass2(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void save()}
            className={sField}
          />

          {error && <p className="text-xs text-s-danger">{error}</p>}

          <div className="flex flex-wrap gap-2">
            <button onClick={() => void save()} disabled={busy} className={sPrimary}>
              {busy ? "…" : has ? "بدّلها" : "أقفل"}
            </button>
            {has && (
              <button onClick={() => void remove()} disabled={busy} className={sGhost}>
                ارفع القفل
              </button>
            )}
            <button onClick={reset} className={sQuiet}>
              إلغاء
            </button>
          </div>

          {!has && (
            <p className="text-[10px] leading-relaxed text-s-faint">
              لا تُخزَّن الكلمة نفسها، بل اشتقاقٌ منها لا يُعكس — فإن نُسيت لم تُستعد،
              ويُرفع القفل حينئذٍ من قاعدة البيانات وكتاباتك سالمة.
            </p>
          )}
        </div>
      )}

      {note && <p className="text-xs text-s-ok">{note}</p>}
    </Card>
  );
}
