"use client";

import Link from "next/link";
import { useVisibility } from "@/lib/visibility";
import { btnGhost } from "@/components/styles";

/**
 * بابُ الأداة.
 *
 * إخفاء الأداة من القائمة لا يكفي: رابطها محفوظٌ عند صاحبه، وقد
 * تكون مثبَّتةً تطبيقًا على جهازه. فمن أُخفيت عنه لا يصل إليها
 * ولو كتب رابطها.
 *
 * وما دام الجلب جاريًا فلا شيء يُعرض — فلو عُرضت الأداة ثم أُخفيت
 * لظهر ما لا يُراد ظهوره لحظةً، ولحظةٌ تكفي.
 */
export function ToolGate({ slug, children }: { slug: string; children: React.ReactNode }) {
  const { hidden, loading } = useVisibility();

  if (loading) return null;

  if (hidden.has(slug)) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-5 py-20 text-center">
        <p className="text-sm font-medium text-muted">هذه الأداة مخفيّة</p>
        <p className="max-w-xs text-xs leading-relaxed text-faint">
          أُخفيت من إعدادات الموقع. وتعود بإظهارها من هناك.
        </p>
        <Link href="/settings" className={btnGhost}>
          الإعدادات
        </Link>
      </main>
    );
  }

  return <>{children}</>;
}
