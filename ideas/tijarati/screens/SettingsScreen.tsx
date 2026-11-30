"use client";

import { useState } from "react";
import type { Settings } from "../types";
import { saveSettings } from "../db";
import { tField, tPrimary } from "../ui";

const EMPTY: Settings = {
  business_name: "",
  currency: "\u20C1",
  tax_percent: 0,
  low_stock_at: 3,
};

/** مفتاحه من المستدعي، فيُعاد تركيبه حين تصل الإعدادات */
export function SettingsScreen({
  settings,
  onChanged,
}: {
  settings: Settings | null;
  onChanged: () => void;
}) {
  const [row, setRow] = useState<Settings>(settings ?? EMPTY);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (p: Partial<Settings>) => {
    setRow({ ...row, ...p });
    setSaved(false);
  };

  const submit = async () => {
    setError(null);
    try {
      await saveSettings(row);
      setSaved(true);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر الحفظ");
    }
  };

  return (
    <div className="flex max-w-xl flex-col gap-4">
      {error && <p className="rounded-lg bg-t-danger/10 px-3 py-2 text-xs text-t-danger">{error}</p>}

      <div className="flex flex-col gap-4 rounded-2xl border border-t-line bg-t-surface p-5 shadow-t-sm">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-t-dim">اسم النشاط</span>
          <input
            className={tField}
            value={row.business_name}
            onChange={(e) => set({ business_name: e.target.value })}
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-t-dim">رمز العملة</span>
            <input
              className={tField}
              value={row.currency}
              onChange={(e) => set({ currency: e.target.value })}
              placeholder="⃁"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-t-dim">ض.ق.م ٪ — شاملة في السعر</span>
            <input
              type="number"
              className={tField + " mark"}
              value={row.tax_percent}
              onChange={(e) => set({ tax_percent: Number(e.target.value) || 0 })}
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-t-dim">حدّ التنبيه العام للمخزون</span>
          <input
            type="number"
            className={tField + " mark"}
            value={row.low_stock_at}
            onChange={(e) => set({ low_stock_at: Number(e.target.value) || 0 })}
          />
          <span className="text-[10px] text-t-faint">
            يُستعمل لكل صنفٍ لم يُوضع له حدٌّ خاص
          </span>
        </label>
      </div>

      <div className="flex items-center gap-3">
        <button onClick={() => void submit()} className={tPrimary}>
          حفظ الإعدادات
        </button>
        {saved && <span className="text-xs text-t-ok">حُفِظ</span>}
      </div>
    </div>
  );
}
