"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { reportRead } from "@/lib/failures";

/** جلبٌ مع إعادة جلب عند تغيّر الجدول */
export function useLive<T>(table: string, load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setData(await load());
      setError(null);
      reportRead("yawmiyati", table, null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "تعذّر الجلب";
      setError(msg);
      reportRead("yawmiyati", table, msg);
    } finally {
      setLoading(false);
    }
  }, [load, table]);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const next = await load();
        if (alive) {
          setData(next);
          setError(null);
          reportRead("yawmiyati", table, null);
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : "تعذّر الجلب";
        if (alive) setError(msg);
        reportRead("yawmiyati", table, msg);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    const channel = supabase
      .channel(`yom:${table}:${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table }, () => void refresh())
      .subscribe();

    return () => {
      alive = false;
      void supabase.removeChannel(channel);
    };
  }, [table, load, refresh]);

  return { data, loading, error, refresh };
}
