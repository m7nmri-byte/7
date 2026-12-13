"use client";

import { useState } from "react";
import type { Circle, Student } from "../types";
import { addPlan, remove, save } from "../db";
import type { Plan } from "../types";
import { SpotField } from "../SpotField";
import { fmtDay } from "../format";
import { Modal } from "../Modal";
import { qDanger, qField, qGhost, qOption, qPrimary, qQuiet } from "../ui";

/**
 * الأصل اسمٌ وحده.
 *
 * بقيّةُ البيانات اختياريّةٌ كلّها: جوالُه قد لا يكون له، ووليُّ
 * أمره قد لا يُحتاج، وتاريخُ التحاقه اليوم. فلا تُعرض حتى تُطلب
 * — واستمارةٌ تسأل عن سبعةٍ قبل أن تقبل واحدًا تُثقل أبسط عمل
 * في النظام وأكثره تكرارًا.
 */
export function StudentForm({
  draft,
  circles,
  plans,
  onChange,
  onClose,
  onSaved,
}: {
  draft: Partial<Student> | null;
  circles: Circle[];
  /** خطط هذا الطالب — أحدثُها أوّلًا */
  plans: Plan[];
  onChange: (d: Partial<Student> | null) => void;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!draft) return null;

  const set = (p: Partial<Student>) => onChange({ ...draft, ...p });
  const close = () => {
    setMore(false);
    setConfirming(false);
    setError(null);
    onClose();
  };

  const submit = async () => {
    const name = (draft.name ?? "").trim();
    if (!name || !draft.circle_id) {
      setError("الاسم لا بدّ منه");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await save("hal_students", {
        ...(draft.id ? { id: draft.id } : {}),
        circle_id: draft.circle_id,
        name,
        phone: (draft.phone ?? "").trim() || null,
        guardian_name: (draft.guardian_name ?? "").trim() || null,
        guardian_phone: (draft.guardian_phone ?? "").trim() || null,
        notes: (draft.notes ?? "").trim() || null,
        reached_s: draft.reached_s ?? null,
        reached_a: draft.reached_a ?? null,
        mastered: (draft.mastered ?? "").trim() || null,
        last_test: (draft.last_test ?? "").trim() || null,
        last_test_on: draft.last_test_on || null,
        is_active: draft.is_active ?? true,
        ...(draft.joined_on ? { joined_on: draft.joined_on } : {}),
        sort_order: Number(draft.sort_order) || 0,
      });
      /**
       * الخطّة تُحفظ صفًّا جديدًا بعد الطالب لا معه: لها جدولُها
       * ولها سجلُّها، ولا تُكتب إلّا إن تبدّلت — فلا يمتلئ السجلّ
       * بنسخٍ متطابقة كلّما فُتحت الاستمارة وأُغلقت.
       */
      const current = plans[0]?.body ?? "";
      if (draft.id && plan !== null && plan.trim() && plan.trim() !== current.trim()) {
        await addPlan(draft.id, plan.trim());
      }

      setMore(false);
      setPlan(null);
      onChange(null);
      onSaved();
    } catch (e) {
      const m = e instanceof Error ? e.message : "تعذّر الحفظ";
      setError(
        m.includes("duplicate") || m.includes("unique")
          ? "هذا الجوال مسجَّلٌ لطالبٍ آخر"
          : m,
      );
    } finally {
      setBusy(false);
    }
  };

  const drop = async () => {
    if (!draft.id) return;
    setBusy(true);
    try {
      await remove("hal_students", draft.id);
      onChange(null);
      onSaved();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={close}
      title={<h2 className="text-sm font-semibold">{draft.id ? "الطالب" : "طالب جديد"}</h2>}
      footer={
        confirming ? (
          <div className="flex items-center gap-2">
            <span className="flex-1 text-xs text-q-dim">يُحذف الطالب وسجلّه كلّه.</span>
            <button onClick={() => void drop()} disabled={busy} className={qDanger}>
              احذف
            </button>
            <button onClick={() => setConfirming(false)} className={qQuiet}>
              لا
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => void submit()}
              disabled={busy || !(draft.name ?? "").trim()}
              className={`${qPrimary} flex-1`}
            >
              {busy ? "…" : "احفظ"}
            </button>
            <button onClick={close} className={qGhost}>
              إلغاء
            </button>
          </div>
        )
      }
    >
      {error && <p className="rounded-lg bg-q-danger/10 px-3 py-2 text-xs text-q-danger">{error}</p>}

      <input
        autoFocus
        value={draft.name ?? ""}
        onChange={(e) => set({ name: e.target.value })}
        onKeyDown={(e) => e.key === "Enter" && void submit()}
        placeholder="اسم الطالب"
        spellCheck={false}
        className={`${qField} text-base`}
      />

      {circles.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {circles.map((c) => (
            <button
              key={c.id}
              onClick={() => set({ circle_id: c.id })}
              className={qOption(draft.circle_id === c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      <button
        onClick={() => setMore((v) => !v)}
        className="self-start text-[11px] text-q-faint transition-colors hover:text-q-brand"
      >
        {more ? "أخفِ التفصيل" : "تفصيل — كلّه اختياريّ"}
      </button>

      {more && (
        <div className="flex flex-col gap-3 border-t border-q-line pt-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-q-dim">جوال الطالب</span>
              <input
                dir="ltr"
                inputMode="tel"
                value={draft.phone ?? ""}
                onChange={(e) => set({ phone: e.target.value })}
                className={`${qField} mark`}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-q-dim">تاريخ الالتحاق</span>
              <input
                type="date"
                value={draft.joined_on ?? ""}
                onChange={(e) => set({ joined_on: e.target.value })}
                className={`${qField} mark`}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-q-dim">وليّ الأمر</span>
              <input
                value={draft.guardian_name ?? ""}
                onChange={(e) => set({ guardian_name: e.target.value })}
                spellCheck={false}
                className={qField}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-q-dim">جواله</span>
              <input
                dir="ltr"
                inputMode="tel"
                value={draft.guardian_phone ?? ""}
                onChange={(e) => set({ guardian_phone: e.target.value })}
                className={`${qField} mark`}
              />
            </label>
          </div>

          <SpotField
            label="أين وصل حفظه"
            value={
              draft.reached_s && draft.reached_a
                ? { s: draft.reached_s, a: draft.reached_a }
                : null
            }
            onChange={(p) => set({ reached_s: p?.s ?? null, reached_a: p?.a ?? null })}
          />
          <p className="-mt-1 text-[10px] leading-relaxed text-q-faint">
            لمن التحق وقد حفظ من قبل — يُبنى عليه اقتراحُ أوّل يوم، ثمّ يتولّى السجلّ.
          </p>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-q-dim">الحفظ المتقن السابق</span>
            <input
              value={draft.mastered ?? ""}
              onChange={(e) => set({ mastered: e.target.value })}
              placeholder="جزء عمّ · ثلاثة أجزاء · النصف الأخير"
              spellCheck={false}
              className={qField}
            />
          </label>

          <div className="grid grid-cols-[1fr_auto] gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-q-dim">آخر اختبار</span>
              <input
                value={draft.last_test ?? ""}
                onChange={(e) => set({ last_test: e.target.value })}
                placeholder="جزء عمّ — ممتاز"
                spellCheck={false}
                className={qField}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-q-dim">متى</span>
              <input
                type="date"
                value={draft.last_test_on ?? ""}
                onChange={(e) => set({ last_test_on: e.target.value || null })}
                className={`${qField} mark`}
              />
            </label>
          </div>

          {draft.id && (
            <label className="flex flex-col gap-1.5">
              <span className="flex items-baseline justify-between gap-2 text-xs text-q-dim">
                خطّته
                {plans.length > 0 && (
                  <span className="text-[10px] text-q-faint">
                    آخر تبديل {fmtDay(plans[0].created_at.slice(0, 10))} · {plans.length} نسخة
                  </span>
                )}
              </span>
              <textarea
                rows={3}
                value={plan ?? plans[0]?.body ?? ""}
                onChange={(e) => setPlan(e.target.value)}
                placeholder="خطّةٌ بخطّ يدك — لا تنعكس على شيء، وكلُّ تبديلٍ يُحفظ نسخةً"
                spellCheck={false}
                className={`${qField} resize-y text-xs`}
              />
            </label>
          )}

          <textarea
            rows={2}
            value={draft.notes ?? ""}
            onChange={(e) => set({ notes: e.target.value })}
            placeholder="ملاحظات"
            spellCheck={false}
            className={`${qField} resize-y text-xs`}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => set({ is_active: !(draft.is_active ?? true) })}
              className={qOption(!(draft.is_active ?? true))}
            >
              موقوف — يُرفع من التحضير
            </button>

            {draft.id && (
              <button
                onClick={() => setConfirming(true)}
                className="ms-auto text-[11px] text-q-faint transition-colors hover:text-q-danger"
              >
                احذف الطالب
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
