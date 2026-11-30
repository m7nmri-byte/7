"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { PasswordCard } from "@/components/PasswordCard";
import { ToolVisibility } from "@/components/ToolVisibility";
import { useSession } from "@/components/SessionProvider";
import { btnGhost } from "@/components/styles";

/**
 * إعدادات الموقع — لا إعدادات أداة.
 *
 * كل أداةٍ لها إعداداتها داخلها، فما يجتمع هنا ما يخصّ الحساب
 * نفسه: من أنت، وكيف تدخل، ومتى تخرج. وكان هذا كلّه معلّقًا
 * بصفحة الدخول، وهي صفحةُ عبورٍ لا صفحةُ مقام.
 */
export default function SettingsPage() {
  const { session, checking } = useSession();
  const router = useRouter();

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-5 py-12 sm:px-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold text-ink">الإعدادات</h1>
        <p className="text-xs leading-relaxed text-muted">
          ما يخصّ حسابك في الموقع. ولكل أداةٍ إعداداتها داخلها.
        </p>
      </header>

      {checking ? (
        <div aria-hidden className="h-40 w-full animate-pulse rounded-2xl border border-edge bg-card" />
      ) : !session ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-edge bg-card p-6">
          <p className="text-sm text-muted">لم تسجّل دخولك بعد.</p>
          <Link href="/login" className={btnGhost}>
            تسجيل الدخول
          </Link>
        </div>
      ) : (
        <>
          <section className="flex flex-col gap-3 rounded-2xl border border-edge bg-card p-6">
            <h2 className="text-sm font-semibold text-ink">الحساب</h2>
            <p className="mark text-sm text-ink">{session.user.email}</p>
            <p className="text-[11px] leading-relaxed text-muted">
              الدخول يكون في الموقع الأساسي مرّةً واحدة، وتقرأ منه الأدوات — فلا شاشة
              دخولٍ في كل أداة.
            </p>
          </section>

          <PasswordCard email={session.user.email ?? ""} />

          <ToolVisibility />

          <section className="flex flex-col gap-3 rounded-2xl border border-edge bg-card p-6">
            <h2 className="text-sm font-semibold text-ink">الجلسة</h2>
            <p className="text-[11px] leading-relaxed text-muted">
              الخروج هنا يُنهي الجلسة في هذا المتصفّح وحده — وما قفلتَه داخل أداةٍ
              بكلمةٍ يبقى مقفلًا على كل حال.
            </p>
            <button
              onClick={() => {
                void supabase.auth.signOut();
                router.refresh();
              }}
              className={`${btnGhost} self-start text-muted`}
            >
              تسجيل الخروج
            </button>
          </section>
        </>
      )}
    </main>
  );
}
