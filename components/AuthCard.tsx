"use client";

import { useState } from "react";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { btnGhost, btnPrimary, field } from "@/components/styles";

/**
 * ترجمة أخطاء Supabase إلى عربية مفهومة.
 * ما لا نعرفه يُعرض كما جاء من الخادم بدل إخفائه خلف رسالة عامة —
 * الرسالة المبهمة تمنع معرفة السبب أصلاً.
 */
function friendlyError(err: { message: string; code?: string }): string {
  const code = err.code ?? "";
  const m = err.message.toLowerCase();

  if (code === "invalid_credentials" || m.includes("invalid login") || m.includes("invalid credentials"))
    return "البريد الإلكتروني أو كلمة المرور غير صحيحة — وإن لم تنشئ حسابًا بعد، أنشئه من الأسفل";
  if (code === "user_already_exists" || m.includes("already registered"))
    return "هذا البريد مسجّل مسبقًا — سجّل الدخول بدلًا من إنشاء حساب";
  if (code === "weak_password" || (m.includes("password") && m.includes("6")))
    return "كلمة المرور قصيرة — استخدم 6 أحرف على الأقل";
  if (code === "email_address_invalid" || m.includes("is invalid"))
    return "هذا البريد غير مقبول — جرّب بريدًا حقيقيًا (نطاقات مثل example.com مرفوضة)";
  if (code === "email_not_confirmed" || m.includes("not confirmed"))
    return "لم يُفعّل هذا البريد بعد — افتح رسالة التفعيل، أو أوقف شرط التأكيد من إعدادات المشروع";
  if (code === "signup_disabled" || m.includes("signups not allowed"))
    return "إنشاء الحسابات موقوف في إعدادات المشروع";
  if (code === "over_email_send_rate_limit" || m.includes("rate limit") || m.includes("too many"))
    return "محاولات كثيرة متتابعة — انتظر قليلًا ثم أعد المحاولة";
  if (m.includes("failed to fetch") || m.includes("network"))
    return "تعذّر الوصول إلى الخادم — تحقّق من اتصالك";

  return err.message;
}

const GoogleMark = (
  <svg viewBox="0 0 18 18" aria-hidden className="size-4 shrink-0">
    <path fill="#4285F4" d="M17.6 9.2c0-.6-.1-1.3-.2-1.9H9v3.5h4.8a4.1 4.1 0 0 1-1.8 2.7v2.3h2.9c1.7-1.6 2.7-3.9 2.7-6.6Z" />
    <path fill="#34A853" d="M9 18c2.4 0 4.5-.8 6-2.2l-2.9-2.3c-.8.6-1.9.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H.9v2.4A9 9 0 0 0 9 18Z" />
    <path fill="#FBBC05" d="M3.9 10.6a5.4 5.4 0 0 1 0-3.4V4.8H.9a9 9 0 0 0 0 8.1l3-2.3Z" />
    <path fill="#EA4335" d="M9 3.6c1.3 0 2.5.5 3.4 1.3l2.6-2.6A9 9 0 0 0 .9 4.8l3 2.4C4.6 5 6.6 3.6 9 3.6Z" />
  </svg>
);

export function AuthCard() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    setNote(null);
    if (!email.trim() || !pass) {
      setError("أدخل البريد الإلكتروني وكلمة المرور");
      return;
    }
    if (mode === "signup" && pass !== pass2) {
      setError("كلمتا المرور غير متطابقتين");
      return;
    }
    setBusy(true);
    const res =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password: pass })
        : await supabase.auth.signUp({ email: email.trim(), password: pass });
    setBusy(false);

    if (res.error) {
      setError(friendlyError(res.error));
      return;
    }
    if (mode === "signup" && !res.data.session) {
      setNote(
        "أُنشئ الحساب — أُرسلت رسالة تفعيل إلى بريدك. افتح الرابط فيها ثم سجّل الدخول.",
      );
      setMode("login");
    }
  };

  /**
   * استعادة كلمة المرور.
   *
   * الرابط يعود إلى ‎/login‎، وهناك تكون الجلسة قائمة فتظهر بطاقة
   * تعيين كلمة المرور نفسها — فلا حاجة إلى شاشةٍ ثانية لنفس العمل.
   */
  const sendReset = async () => {
    setError(null);
    setNote(null);
    if (!email.trim()) {
      setError("اكتب بريدك أوّلًا ثم اطلب الاستعادة");
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/login`,
    });
    setBusy(false);
    if (err) {
      setError(friendlyError(err));
      return;
    }
    setNote("أُرسل رابط الاستعادة إلى بريدك — افتحه ثم عيّن كلمة مرور جديدة");
  };

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3 rounded-2xl border border-edge bg-card p-6">
      <h2 className="text-lg font-semibold">تسجيل الدخول</h2>

      {!supabaseConfigured && (
        <p className="rounded-lg bg-[#2b1f1d] px-3 py-2 text-xs leading-relaxed text-[#e08a7a]">
          إعدادات الاتصال بقاعدة البيانات مفقودة في هذا النشر — راجع متغيّرات
          البيئة في Vercel. الدخول لن يعمل حتى تُضبط.
        </p>
      )}
      <p className="mb-2 text-xs leading-relaxed text-muted">
        {mode === "login"
          ? "سجّل الدخول لمزامنة مهامك عبر أجهزتك"
          : "أنشئ حسابًا لحفظ مهامك ومزامنتها"}
      </p>

      <button
        onClick={() => {
          setError(null);
          void supabase.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo: `${window.location.origin}/login` },
          });
        }}
        className={`${btnGhost} flex w-full items-center justify-center gap-2.5`}
      >
        {GoogleMark}
        المتابعة بحساب Google
      </button>

      <div className="my-1 flex items-center gap-3 text-[11px] text-faint">
        <span className="h-px flex-1 bg-edge" />
        أو بالبريد
        <span className="h-px flex-1 bg-edge" />
      </div>

      <input
        type="email"
        className={field}
        placeholder="البريد الإلكتروني"
        autoComplete="email"
        dir="ltr"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
      />
      <input
        type="password"
        className={field}
        placeholder="كلمة المرور"
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        dir="ltr"
        value={pass}
        onChange={(e) => setPass(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
      />
      {mode === "signup" && (
        <input
          type="password"
          className={field}
          placeholder="تأكيد كلمة المرور"
          autoComplete="new-password"
          dir="ltr"
          value={pass2}
          onChange={(e) => setPass2(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
      )}

      {error && (
        <p className="rounded-lg bg-[#2b1f1d] px-3 py-2 text-xs text-[#e08a7a]">{error}</p>
      )}
      {note && (
        <p className="rounded-lg bg-brand-soft px-3 py-2 text-xs text-brand">{note}</p>
      )}

      <button onClick={submit} disabled={busy} className={`${btnPrimary} w-full`}>
        {busy ? "..." : mode === "login" ? "تسجيل الدخول" : "إنشاء حساب"}
      </button>

      {mode === "login" && (
        <button
          onClick={() => void sendReset()}
          disabled={busy}
          className="text-xs text-muted transition-colors hover:text-ink"
        >
          نسيت كلمة المرور؟
        </button>
      )}

      <button
        onClick={() => {
          setMode(mode === "login" ? "signup" : "login");
          setError(null);
          setNote(null);
          setPass2("");
        }}
        className="text-xs text-muted transition-colors hover:text-ink"
      >
        {mode === "login"
          ? "ليس لديك حساب؟ إنشاء حساب جديد"
          : "لديك حساب بالفعل؟ تسجيل الدخول"}
      </button>
    </div>
  );
}
