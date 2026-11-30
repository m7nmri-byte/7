"use client";

import { useState } from "react";
import type { Settings } from "./types";
import { matches, openFor } from "./lock";
import { yField, yPrimary } from "./ui";

export function LockScreen({ settings }: { settings: Settings }) {
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState(false);

  const submit = async () => {
    if (!pass) return;
    setBusy(true);
    setError(null);
    const ok = await matches(pass, settings.lock_salt ?? "", settings.lock_hash ?? "");
    setBusy(false);

    if (!ok) {
      setError("ليست هي");
      setPass("");
      return;
    }
    setPass("");
    openFor(Number(settings.lock_minutes) || 0);
  };

  return (
    <div className="flex flex-1 items-center justify-center px-5 py-16">
      <div className="flex w-full max-w-xs flex-col items-center gap-5">
        <svg viewBox="0 0 24 24" className="size-10 text-y-accent" fill="none" strokeWidth="1.5">
          <path
            d="M6.5 10.5V7.8a5.5 5.5 0 0 1 11 0v2.7M5.5 10.5h13a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Z"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-sm font-bold">الدفتر مقفل</h1>
          <p className="text-[11px] leading-relaxed text-y-faint">
            {settings.writer_name ? `${settings.writer_name} — ` : ""}اكتب كلمته لتفتحه
          </p>
        </div>

        <input
          type="password"
          autoFocus
          autoComplete="current-password"
          dir="ltr"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void submit()}
          className={`${yField} text-center`}
        />

        {error && <p className="text-xs text-y-danger">{error}</p>}

        <button
          onClick={() => void submit()}
          disabled={busy || !pass}
          className={`${yPrimary} w-full`}
        >
          {busy ? "…" : "افتح"}
        </button>

        <button
          onClick={() => setHint((v) => !v)}
          className="text-[11px] text-y-faint transition-colors hover:text-y-dim"
        >
          نسيتها؟
        </button>

        {hint && (
          <p className="rounded-xl border border-y-line bg-y-surface p-4 text-[11px] leading-relaxed text-y-dim">
            لا سبيل إلى استرجاعها — لا تُخزَّن الكلمة نفسها، بل اشتقاقٌ منها لا
            يُعكس. وتُزال بمسح عمودَي <span className="mark">lock_hash</span> و
            <span className="mark"> lock_salt </span>من جدول{" "}
            <span className="mark">yom_settings</span> في Supabase، فيُفتح الدفتر بلا
            قفل. وكتاباتك سالمةٌ على كل حال.
          </p>
        )}
      </div>
    </div>
  );
}
