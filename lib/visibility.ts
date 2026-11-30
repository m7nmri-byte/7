"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

/**
 * صلاحيات ظهور المشاريع.
 *
 * صفٌّ واحد للموقع كلّه لا لكل مستخدم: ما يُخفى يُخفى عن كل من
 * دخل — صاحبُ الموقع وغيرُه سواء. وهذا ما طُلب صراحةً، وفيه
 * صدقٌ أيضًا: إعدادٌ يستثني واضعَه لا يُعرف أثره إلّا بجهاز
 * غيره.
 *
 * وصفحة الإعدادات نفسها لا تُخفى بحال، وإلّا أُغلق الباب على
 * مفتاحه.
 */

export type Visibility = {
  hidden: Set<string>;
  loading: boolean;
  /** يتعذّر الجلب — تُعرض الأدوات كلّها ولا تُحجب بالخطأ */
  error: string | null;
  refresh: () => void;
};

const EMPTY = new Set<string>();

export function useVisibility(): Visibility {
  const [hidden, setHidden] = useState<Set<string>>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: err } = await supabase
      .from("site_settings")
      .select("hidden_tools")
      .maybeSingle();

    if (err) {
      /**
       * العطب لا يُخفي شيئًا.
       * لو حُجبت الأدوات عند تعذّر القراءة لظهر الموقع فارغًا بلا
       * سبب، ولَما وجد صاحبه طريقًا إلى إصلاحه.
       */
      setError(err.message);
      setHidden(EMPTY);
    } else {
      setError(null);
      setHidden(new Set((data?.hidden_tools as string[] | null) ?? []));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let alive = true;

    /**
     * الجلب الأوّل داخل دالّةٍ تُنفَّذ في موضعها، لا نداءً مباشرًا
     * لدالّةٍ تضع الحالة: الأخير يُعدّ ضبطًا للحالة في جسم التأثير،
     * وهو تصييرٌ ثانٍ بعد كل ورود.
     */
    void (async () => {
      const { data, error: err } = await supabase
        .from("site_settings")
        .select("hidden_tools")
        .maybeSingle();
      if (!alive) return;
      if (err) {
        setError(err.message);
        setHidden(EMPTY);
      } else {
        setError(null);
        setHidden(new Set((data?.hidden_tools as string[] | null) ?? []));
      }
      setLoading(false);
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

  return { hidden, loading, error, refresh: () => void load() };
}

export async function setHiddenTools(slugs: string[]) {
  const { error } = await supabase
    .from("site_settings")
    .update({ hidden_tools: slugs })
    .eq("id", true);
  if (error) throw new Error(error.message);
}
