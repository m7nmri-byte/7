"use client";

import { useSyncExternalStore } from "react";

/**
 * سجلّ أعطال مشترك بين الأنظمة.
 *
 * السبب: عشرات مواضع الحفظ والحذف كانت تُنادى بلا مَسكٍ للخطأ، فيفشل
 * الحذف ولا يُقال شيء — والمستخدم يظنّ أنّه نجح. وبدل مطاردة كل موضع،
 * تُبلِّغ طبقة قاعدة البيانات من هنا، ويعرض كل نظام شريطًا واحدًا.
 *
 * القراءة عطبٌ دائم ما دام الجدول ممنوعًا، فتبقى معروضة بمفتاحها.
 * والكتابة حدثٌ عابر، فتُعرض ثم تزول.
 */

type Scope = string;

const reads = new Map<Scope, Map<string, string>>();
const writes = new Map<Scope, { id: number; message: string } | null>();
const listeners = new Map<Scope, Set<() => void>>();

export type Failures = {
  /** جداول تعذّرت قراءتها، ما زالت متعذّرة */
  reads: { key: string; message: string }[];
  /** آخر فشل كتابة، إن لم يمضِ عليه وقت */
  write: string | null;
};

const EMPTY: Failures = { reads: [], write: null };
const snapshots = new Map<Scope, Failures>();

function emit(scope: Scope) {
  const r = reads.get(scope);
  const w = writes.get(scope) ?? null;
  snapshots.set(scope, {
    reads: r ? [...r.entries()].map(([key, message]) => ({ key, message })) : [],
    write: w ? w.message : null,
  });
  for (const fn of listeners.get(scope) ?? []) fn();
}

export function reportRead(scope: Scope, key: string, message: string | null) {
  let map = reads.get(scope);
  if (message === null) {
    if (!map?.delete(key)) return;
  } else {
    if (!map) {
      map = new Map();
      reads.set(scope, map);
    }
    if (map.get(key) === message) return;
    map.set(key, message);
  }
  emit(scope);
}

const WRITE_TTL = 9000;
let seq = 0;

export function reportWrite(scope: Scope, message: string) {
  const id = ++seq;
  writes.set(scope, { id, message });
  emit(scope);
  /** يزول وحده، فلا يبقى عطبٌ عابر معلّقًا في الشاشة */
  setTimeout(() => {
    if (writes.get(scope)?.id === id) {
      writes.set(scope, null);
      emit(scope);
    }
  }, WRITE_TTL);
}

export function clearWrite(scope: Scope) {
  if (!writes.get(scope)) return;
  writes.set(scope, null);
  emit(scope);
}

export function useFailures(scope: Scope): Failures {
  return useSyncExternalStore(
    (fn) => {
      let set = listeners.get(scope);
      if (!set) {
        set = new Set();
        listeners.set(scope, set);
      }
      set.add(fn);
      return () => {
        set?.delete(fn);
      };
    },
    () => snapshots.get(scope) ?? EMPTY,
    () => EMPTY,
  );
}

/**
 * ترجمةُ عطب القراءة إلى سببٍ يُفهم ويُتصرَّف به.
 *
 * «تعذّر جلب سبعة جداول» خبرٌ لا يدلّ على شيء: أهي صلاحيات؟ أم
 * جدولٌ لم يُنشأ؟ أم جلسةٌ انتهت؟ وكلٌّ منها علاجُه غيرُ علاج
 * صاحبه. فتُقرأ شفرةُ الخطأ ويُقال ما يُفعل.
 */
export function readCause(message: string): { title: string; fix: string } | null {
  const m = (message ?? "").toLowerCase();

  if (m.includes("jwt") || m.includes("expired") || m.includes("invalid token"))
    return {
      title: "انتهت جلستك",
      fix: "سجّل خروجًا ثمّ ادخل من جديد — البيانات سليمة، والباب وحده أُغلق.",
    };

  if (m.includes("42501") || m.includes("permission denied") || m.includes("row-level security"))
    return {
      title: "الجداول مقفلة أو لست داخلًا",
      fix: "تأكّد أنّك مسجّل الدخول في الموقع. فإن كنت داخلًا فالجداول تنقصها الصلاحيات — شغّل ملفّ الصلاحيات في محرّر SQL.",
    };

  if (m.includes("schema cache") || m.includes("pgrst205") || m.includes("does not exist"))
    return {
      title: "جدولٌ لم يُنشأ بعد",
      fix: "شغّل ملفّ التركيب في محرّر SQL، ثمّ شغّل: notify pgrst, 'reload schema';",
    };

  if (m.includes("failed to fetch") || m.includes("networkerror") || m.includes("load failed"))
    return {
      title: "لا وصول إلى الخادم",
      fix: "تحقّق من اتّصالك، ثمّ حدّث الصفحة.",
    };

  return null;
}
