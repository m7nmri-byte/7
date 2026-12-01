"use client";

import { useSyncExternalStore } from "react";

/**
 * انطواء القائمة الجانبية.
 *
 * داخل الأداة تنطوي شريطًا رفيعًا من تلقائها: لكلّ أداةٍ قائمتها
 * وترويستها، فقائمةُ الموقع فوقها مزاحمةٌ تأكل ربع الشاشة بلا
 * حاجة. وفي الرئيسة تبقى مبسوطة، إذ لا شيء يزاحمها هناك.
 *
 * ولمن أراد خلاف ذلك: تثبيتٌ يُحفظ في المتصفّح فيغلب الحال.
 * وهو تفضيلُ عرضٍ لا بيانات، فموضعه الجهاز لا قاعدة البيانات —
 * ولو حُفظ هناك لانتظرت القائمة الشبكةَ قبل أن تُرسم.
 */

const KEY = "site:sidebar-pinned";

type Pin = "auto" | "open" | "rail";

let pin: Pin = "auto";

if (typeof window !== "undefined") {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === "open" || raw === "rail") pin = raw;
  } catch {
    pin = "auto";
  }
}

const listeners = new Set<() => void>();

const snapshot = (): Pin => pin;

/** الخادم لا يعرف تفضيل الجهاز — ويبدأ على الحال التلقائيّ */
const serverSnapshot = (): Pin => "auto";

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function setPin(next: Pin) {
  if (next === pin) return;
  pin = next;
  try {
    if (next === "auto") window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, next);
  } catch {
    /* محظور — يبقى التفضيل لهذه الجلسة */
  }
  listeners.forEach((l) => l());
}

export function usePin(): Pin {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}

/** هل تُطوى الآن؟ التثبيت يغلب، وإلّا فداخل الأداة تُطوى */
export function useRailed(insideTool: boolean): boolean {
  const current = usePin();
  if (current === "open") return false;
  if (current === "rail") return true;
  return insideTool;
}
