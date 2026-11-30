"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";

/**
 * صلاحيات ظهور المشاريع.
 *
 * صفٌّ واحد للموقع كلّه لا لكل مستخدم: ما يُخفى يُخفى عن كل من
 * دخل — صاحبُ الموقع وغيرُه سواء.
 *
 * والمخفيّ يُحفظ في المتصفّح نسخةً عاجلة، لأنّ الجلب من الشبكة
 * يتأخّر لحظةً — ولو عُرضت القائمة في تلك اللحظة بلا تصفية
 * لظهرت الأدوات كلّها ثمّ اختفى المخفيّ أمام العين. وهو عطبٌ
 * وقع فعلًا: «مع كل تحديث تظهر في البداية كل المشاريع».
 *
 * فمن لم يُعرف عنده المخفيّ بعدُ — الخادمُ أوّلَ مرّة — لا تُعرض
 * له قائمةٌ أصلًا، بل هيكلُها. وإظهارُ ما يُراد إخفاؤه لحظةً
 * إخفاءٌ فاشل.
 */

const KEY = "site:hidden-tools";

/* ===================== مخزنٌ خارجيّ ===================== */

/**
 * نصٌّ واحد لا مجموعة: useSyncExternalStore يوازن اللقطات
 * بـObject.is، فلو أُعيدت مجموعةٌ جديدة في كل نداء لدار التصيير.
 * وnull تعني: لم يُعرف بعد.
 */
let cached: string | null = null;

if (typeof window !== "undefined") {
  try {
    cached = window.localStorage.getItem(KEY);
  } catch {
    cached = null;
  }
}

const listeners = new Set<() => void>();

const snapshot = (): string | null => cached;

/** الخادم لا يعرف المخفيّ، فلا يُصيّر قائمةً قد تُسحب بعد لحظة */
const serverSnapshot = (): string | null => null;

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function put(slugs: string[]) {
  const next = JSON.stringify([...slugs].sort());
  if (next === cached) return;
  cached = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    /* محظور — تبقى النسخة في الذاكرة لهذه الجلسة */
  }
  listeners.forEach((l) => l());
}

/* ===================== الخطّاف ===================== */

export type Visibility = {
  hidden: Set<string>;
  /** عُرف المخفيّ — من النسخة العاجلة أو من الخادم */
  ready: boolean;
  error: string | null;
  refresh: () => void;
};

export function useVisibility(): Visibility {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const [error, setError] = useState<string | null>(null);

  const hidden = useMemo(() => {
    if (!raw) return new Set<string>();
    try {
      return new Set<string>(JSON.parse(raw) as string[]);
    } catch {
      return new Set<string>();
    }
  }, [raw]);

  const load = useCallback(async () => {
    const { data, error: err } = await supabase
      .from("site_settings")
      .select("hidden_tools")
      .maybeSingle();

    if (err) {
      /**
       * العطب لا يُخفي شيئًا ولا يُبقي الهيكل دائرًا: تُعرض
       * الأدوات كلّها حتى يُقرأ الإعداد — ولو حُجبت عند تعذّر
       * القراءة لظهر الموقع فارغًا بلا سبب.
       */
      setError(err.message);
      put([]);
      return;
    }
    setError(null);
    put((data?.hidden_tools as string[] | null) ?? []);
  }, []);

  useEffect(() => {
    let alive = true;

    void (async () => {
      const { data, error: err } = await supabase
        .from("site_settings")
        .select("hidden_tools")
        .maybeSingle();
      if (!alive) return;
      if (err) {
        setError(err.message);
        put([]);
        return;
      }
      setError(null);
      put((data?.hidden_tools as string[] | null) ?? []);
    })();

    const channel = supabase
      .channel(`site:${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "site_settings" },
        () => void load(),
      )
      .subscribe();

    return () => {
      alive = false;
      void supabase.removeChannel(channel);
    };
  }, [load]);

  return { hidden, ready: raw !== null, error, refresh: () => void load() };
}

export async function setHiddenTools(slugs: string[]) {
  const { error } = await supabase
    .from("site_settings")
    .update({ hidden_tools: slugs })
    .eq("id", true);
  if (error) throw new Error(error.message);
  /** النسخة العاجلة تُحدَّث فورًا، فلا ترتدّ القائمة إلى ما كانت */
  put(slugs);
}
