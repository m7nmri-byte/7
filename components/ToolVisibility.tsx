"use client";

import { useState } from "react";
import { groupIdeas, groups, ideas } from "@/ideas";
import { setHiddenTools, useVisibility } from "@/lib/visibility";

type Row = { slug: string; title: string; summary: string; under?: string };

/**
 * صلاحيات ظهور المشاريع.
 *
 * ما يُخفى هنا يُخفى عن كل من دخل الموقع — صاحبُه وغيرُه سواء،
 * وهو المطلوب. وإخفاؤه يسحبه من القائمة ويغلق رابطه معًا، فلا
 * يُفتح بكتابة عنوانه ولا من تطبيقٍ مثبَّت.
 */
export function ToolVisibility() {
  const { hidden, loading, error, refresh } = useVisibility();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  /** المجمّعات وأدواتها، ثم المستقلّة — كما تُقرأ في القائمة */
  const rows: Row[] = [
    ...groups.flatMap((g) => [
      { slug: g.slug, title: g.title, summary: g.summary },
      ...groupIdeas(g.slug).map((i) => ({
        slug: i.slug,
        title: i.title,
        summary: i.summary,
        under: g.title,
      })),
    ]),
    ...ideas
      .filter((i) => !i.group && !i.hidden)
      .map((i) => ({ slug: i.slug, title: i.title, summary: i.summary })),
  ];

  const toggle = async (slug: string) => {
    const next = new Set(hidden);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);

    setBusy(true);
    setFailed(null);
    try {
      await setHiddenTools([...next]);
      refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "تعذّر الحفظ";
      setFailed(
        msg.includes("site_settings") || msg.includes("schema cache")
          ? "الجدول لم يُنشأ بعد — شغّل sql/visibility-and-size.sql ثمّ حدّث الصفحة"
          : msg,
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-edge bg-card p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-semibold text-ink">ظهور المشاريع</h2>
        <p className="text-[11px] leading-relaxed text-muted">
          ما تُخفيه هنا يُخفى عن كلّ من دخل الموقع — أنت وغيرك سواء. ويُسحب من
          القائمة ويُغلق رابطه معًا، فلا يُفتح بكتابة عنوانه ولا من تطبيقٍ مثبَّت.
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-[#2b1f1d] px-3 py-2 text-[11px] leading-relaxed text-[#e08a7a]">
          تعذّر قراءة الإعداد — تُعرض المشاريع كلّها حتى يُقرأ. {error}
        </p>
      )}
      {failed && (
        <p className="rounded-lg bg-[#2b1f1d] px-3 py-2 text-[11px] leading-relaxed text-[#e08a7a]">
          {failed}
        </p>
      )}

      <div className="flex flex-col divide-y divide-edge">
        {rows.map((r) => {
          const off = hidden.has(r.slug);
          return (
            <label
              key={r.slug}
              className={`flex cursor-pointer items-center gap-3 py-2.5 ${r.under ? "ps-5" : ""}`}
            >
              <input
                type="checkbox"
                checked={!off}
                disabled={busy || loading}
                onChange={() => void toggle(r.slug)}
                className="size-4 shrink-0 accent-brand"
              />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={`truncate text-xs ${off ? "text-faint" : "text-ink"}`}>
                  {r.title}
                  {r.under && <span className="text-faint"> · تحت {r.under}</span>}
                </span>
                <span className="truncate text-[10px] text-faint">{r.summary}</span>
              </span>
              <span className="shrink-0 text-[10px] text-faint">{off ? "مخفيّ" : "ظاهر"}</span>
            </label>
          );
        })}
      </div>

      <p className="text-[10px] leading-relaxed text-faint">
        وإخفاء مجمّعٍ يُخفيه ويُخفي ما تحته من القائمة. وصفحة الإعدادات لا تُخفى
        بحال، وإلّا أُغلق الباب على مفتاحه.
      </p>
    </section>
  );
}
