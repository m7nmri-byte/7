"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { btnPrimary, field } from "@/components/styles";

/**
 * تعيين كلمة مرور لحسابٍ دخل بجوجل.
 *
 * من دخل بمزوِّدٍ خارجيّ لا كلمة مرور له أصلًا، فلو ضاع الوصول
 * إلى ذلك الحساب — أو أراد الدخول من جهازٍ لا يريد ربط جوجل به —
 * لم يبقَ له باب. وتعيينها هنا يفتح الباب الثاني ولا يُغلق الأوّل:
 * يبقى الدخول بجوجل عاملًا كما كان، ويُضاف إليه الدخول بالبريد.
 */
export function PasswordCard({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async () => {
    setError(null);

    if (pass.length < 8) {
      setError("اجعلها ثماني محارف فأكثر");
      return;
    }
    if (pass !== pass2) {
      setError("الكلمتان غير متطابقتين");
      return;
    }

    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password: pass });
    setBusy(false);

    if (err) {
      const m = err.message.toLowerCase();
      /**
       * «تأكيد الهويّة» يُطلب حين يكون خيار Secure password change
       * مفعَّلًا في المشروع والجلسة ليست حديثة. والعلاج تسجيل خروجٍ
       * ودخول، لا رسالةٌ مبهمة تقول «فشل».
       */
      if (m.includes("reauthentication") || m.includes("reauth")) {
        setError(
          "المشروع يشترط جلسةً حديثة لتغيير كلمة المرور — سجّل خروجًا ثم ادخل بجوجل من جديد وأعد المحاولة فورًا",
        );
      } else if (m.includes("same as the old") || m.includes("should be different")) {
        setError("هذه كلمتك الحالية — اختر غيرها");
      } else if (m.includes("weak") || m.includes("password")) {
        setError("كلمة المرور ضعيفة — اخلط حروفًا وأرقامًا ورموزًا");
      } else {
        setError(err.message);
      }
      return;
    }

    setPass("");
    setPass2("");
    setDone(true);
    setOpen(false);
  };

  if (done) {
    return (
      <div className="flex w-full max-w-sm flex-col gap-2 rounded-2xl border border-edge bg-card p-5">
        <p className="text-sm font-semibold text-ink">عُيّنت كلمة المرور</p>
        <p className="text-xs leading-relaxed text-muted">
          تستطيع الآن الدخول بـ<span className="mark"> {email} </span>وكلمة المرور، أو
          بجوجل كما كنت — كلاهما يفتح الحساب نفسه.
        </p>
        <button
          onClick={() => setDone(false)}
          className="self-start text-xs text-muted transition-colors hover:text-ink"
        >
          تغييرها مرّة أخرى
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-xs text-muted transition-colors hover:text-ink"
      >
        تعيين كلمة مرور لهذا الحساب
      </button>
    );
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-2xl border border-edge bg-card p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-semibold text-ink">كلمة مرور لهذا الحساب</h2>
        <p className="text-xs leading-relaxed text-muted">
          تُضاف إلى الدخول بجوجل ولا تُلغيه — بابان إلى الحساب نفسه.
        </p>
      </div>

      {/* البريد مخفيّ للمتصفّحات ومديري كلمات المرور، فيُعرف أيّ حسابٍ تُحفظ له */}
      <input type="email" value={email} autoComplete="username" readOnly hidden />

      <input
        type="password"
        className={field}
        placeholder="كلمة المرور الجديدة"
        autoComplete="new-password"
        dir="ltr"
        value={pass}
        onChange={(e) => setPass(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && void submit()}
      />
      <input
        type="password"
        className={field}
        placeholder="أعِدها للتأكيد"
        autoComplete="new-password"
        dir="ltr"
        value={pass2}
        onChange={(e) => setPass2(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && void submit()}
      />

      {error && (
        <p className="rounded-lg bg-[#2b1f1d] px-3 py-2 text-xs leading-relaxed text-[#e08a7a]">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          onClick={() => void submit()}
          disabled={busy || !pass || !pass2}
          className={`${btnPrimary} flex-1`}
        >
          {busy ? "..." : "احفظ"}
        </button>
        <button
          onClick={() => {
            setOpen(false);
            setError(null);
            setPass("");
            setPass2("");
          }}
          className="px-3 text-xs text-muted transition-colors hover:text-ink"
        >
          إلغاء
        </button>
      </div>
    </div>
  );
}
