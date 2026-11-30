"use client";

import { useState } from "react";
import type { Topic } from "../types";
import { remove, save } from "../db";
import { Modal } from "../Modal";
import { sDanger, sField, sGhost, sOption, sPrimary, sQuiet } from "../ui";

export function TopicForm({
  draft,
  onChange,
  onClose,
  onSaved,
}: {
  draft: Partial<Topic> | null;
  onChange: (d: Partial<Topic> | null) => void;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (!draft) return null;

  const set = (p: Partial<Topic>) => onChange({ ...draft, ...p });

  const submit = async () => {
    const title = (draft.title ?? "").trim();
    if (!title) return;
    setBusy(true);
    try {
      await save("msr_topics", {
        ...(draft.id ? { id: draft.id } : {}),
        title,
        summary: (draft.summary ?? "").trim() || null,
        is_pinned: Boolean(draft.is_pinned),
        is_archived: Boolean(draft.is_archived),
        sort_order: Number(draft.sort_order) || 0,
      });
      onChange(null);
      onSaved();
    } finally {
      setBusy(false);
    }
  };

  const drop = async () => {
    if (!draft.id) return;
    setBusy(true);
    try {
      await remove("msr_topics", draft.id);
      onChange(null);
      onSaved();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={<h2 className="text-sm font-semibold">{draft.id ? "تعديل المسار" : "مسار جديد"}</h2>}
      footer={
        confirming ? (
          <div className="flex items-center gap-2">
            <span className="flex-1 text-xs text-s-dim">
              يُحذف المسار وكل ما كُتب فيه ومهامّه. والطيّ يُبقيه ويُخفيه.
            </span>
            <button onClick={() => void drop()} disabled={busy} className={sDanger}>
              احذف
            </button>
            <button onClick={() => setConfirming(false)} className={sQuiet}>
              لا
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => void submit()}
              disabled={busy || !(draft.title ?? "").trim()}
              className={`${sPrimary} flex-1`}
            >
              {busy ? "…" : "احفظ"}
            </button>
            {draft.id && (
              <button onClick={() => setConfirming(true)} className={sDanger}>
                احذف
              </button>
            )}
            <button onClick={onClose} className={sGhost}>
              إلغاء
            </button>
          </div>
        )
      }
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-s-dim">عنوان المسار</span>
        <input
          autoFocus
          value={draft.title ?? ""}
          onChange={(e) => set({ title: e.target.value })}
          placeholder="موضوعٌ تكتب فيه على مهل"
          spellCheck={false}
          className={sField}
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-s-dim">سطرٌ يعرّفه</span>
        <input
          value={draft.summary ?? ""}
          onChange={(e) => set({ summary: e.target.value })}
          placeholder="اختياريّ"
          spellCheck={false}
          className={sField}
        />
      </label>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => set({ is_pinned: !draft.is_pinned })}
          className={sOption(Boolean(draft.is_pinned))}
        >
          مثبَّت في الأعلى
        </button>
        <button
          onClick={() => set({ is_archived: !draft.is_archived })}
          className={sOption(Boolean(draft.is_archived))}
        >
          مطويّ
        </button>
      </div>

      <p className="text-[11px] leading-relaxed text-s-faint">
        المطويّ يبقى ولا يُحذف — موضوعٌ انتهى أمره ولم تنتهِ قيمته.
      </p>
    </Modal>
  );
}
