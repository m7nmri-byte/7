"use client";

import { useState } from "react";
import type { Entry } from "../types";
import { patchEntry, removeEntry } from "../db";
import {
  MOODS,
  fmtDay,
  fmtTime,
  fmtWeekday,
  num,
  readMinutes,
  tagsOf,
  today,
  words,
} from "../format";
import { Modal } from "../Modal";
import { yDanger, yField, yGhost, yPrimary, yQuiet } from "../ui";

export function EntrySheet({
  entry,
  onClose,
  onChanged,
  onTag,
}: {
  entry: Entry;
  onClose: () => void;
  onChanged: () => void;
  onTag?: (tag: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(entry.title ?? "");
  const [body, setBody] = useState(entry.body);
  const [date, setDate] = useState(entry.entry_date);
  const [mood, setMood] = useState<number | null>(entry.mood);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const w = words(editing ? body : entry.body);
  const tags = tagsOf(entry.body);
  const face = MOODS.find((m) => m.v === entry.mood);

  const commit = async () => {
    if (!body.trim()) return;
    setBusy(true);
    try {
      await patchEntry(entry.id, {
        title: title.trim() || null,
        body: body.trim(),
        entry_date: date,
        mood,
      });
      setEditing(false);
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const pin = async () => {
    setBusy(true);
    try {
      await patchEntry(entry.id, { is_pinned: !entry.is_pinned });
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const drop = async () => {
    setBusy(true);
    try {
      await removeEntry(entry.id);
      onChanged();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-sm font-semibold">
            {entry.title?.trim() || fmtWeekday(entry.entry_date)}
          </span>
          <span className="truncate text-[11px] text-y-faint">
            <span className="mark">{fmtDay(entry.entry_date)}</span> ·{" "}
            <span className="mark">{fmtTime(entry.created_at)}</span> ·{" "}
            <span className="mark">{num(w)}</span> كلمة · <span className="mark">{num(readMinutes(w))}</span> د
            {entry.updated_at !== entry.created_at && " · عُدّل"}
          </span>
        </div>
      }
      footer={
        editing ? (
          <div className="flex gap-2">
            <button onClick={() => void commit()} disabled={busy || !body.trim()} className={`${yPrimary} flex-1`}>
              {busy ? "جارٍ الحفظ…" : "احفظ التعديل"}
            </button>
            <button
              onClick={() => {
                setEditing(false);
                setTitle(entry.title ?? "");
                setBody(entry.body);
                setDate(entry.entry_date);
                setMood(entry.mood);
              }}
              className={yGhost}
            >
              تراجع
            </button>
          </div>
        ) : confirming ? (
          <div className="flex items-center gap-2">
            <span className="flex-1 text-xs text-y-dim">يُحذف هذا السطر ولا يُستعاد.</span>
            <button onClick={() => void drop()} disabled={busy} className={yDanger}>
              احذف
            </button>
            <button onClick={() => setConfirming(false)} className={yQuiet}>
              لا
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setEditing(true)} className={yGhost}>
              عدّل
            </button>
            <button onClick={() => void pin()} disabled={busy} className={yQuiet}>
              {entry.is_pinned ? "أزل التعليم" : "علّمه"}
            </button>
            <button onClick={() => setConfirming(true)} className={`${yDanger} ms-auto`}>
              احذف
            </button>
          </div>
        )
      }
    >
      {editing ? (
        <>
          <div className="flex flex-wrap gap-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="عنوان، إن شئت"
              spellCheck={false}
              className={`${yField} flex-1`}
            />
            <input
              type="date"
              max={today()}
              value={date}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className={`${yField} mark max-w-44`}
            />
          </div>

          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={14}
            spellCheck={false}
            style={{ fontSize: "var(--y-size)" }}
            className={`${yField} y-write resize-y`}
          />

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="me-1 text-[11px] text-y-faint">كيف كان؟</span>
            {MOODS.map((m) => (
              <button
                key={m.v}
                onClick={() => setMood((cur) => (cur === m.v ? null : m.v))}
                title={m.label}
                aria-pressed={mood === m.v}
                className={
                  "rounded-lg px-2 py-1 text-base leading-none transition-colors " +
                  (mood === m.v ? "bg-y-accent/15 ring-1 ring-y-accent/50" : "opacity-45 hover:opacity-90")
                }
              >
                {m.face}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          {(face || entry.is_pinned) && (
            <div className="flex items-center gap-2">
              {face && (
                <span className="flex items-center gap-1.5 text-xs" style={{ color: face.tone }}>
                  <span className="text-base leading-none">{face.face}</span>
                  {face.label}
                </span>
              )}
              {entry.is_pinned && (
                <span className="rounded-full bg-y-accent/15 px-2 py-0.5 text-[11px] text-y-accent">
                  معلَّم
                </span>
              )}
            </div>
          )}

          <p style={{ fontSize: "var(--y-size)" }} className="y-write whitespace-pre-wrap text-y-text">
            {entry.body}
          </p>

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 border-t border-y-line pt-4">
              {tags.map((t) => (
                <button
                  key={t}
                  onClick={() => onTag?.(t)}
                  className="rounded-full bg-y-raised px-2.5 py-1 text-[11px] text-y-dim transition-colors hover:text-y-accent"
                >
                  #{t}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
