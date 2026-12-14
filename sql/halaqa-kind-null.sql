-- ============================================================
--  حلقتي — نوعُ الدرس يبدأ فارغًا
--
--  انسخ الملف كلّه والصقه في:
--  Supabase Dashboard > SQL Editor > Run
--  ويُعاد تشغيله بلا ضرر.
-- ============================================================
--  كان الصفُّ يُنشأ بـ«حفظ ومراجعة» افتراضًا، فيظهر للمعلّم أنّه
--  اختار ما لم يختره. والفارغ أصدق: لا حفظ ولا مراجعة حتى
--  يضغط أحدهما.
-- ============================================================

alter table public.hal_days alter column kind drop default;
alter table public.hal_days alter column kind drop not null;

-- ما أُنشئ افتراضًا ولم يُسجَّل فيه شيء يعود فارغًا
update public.hal_days
   set kind = null
 where kind = 'both'
   and mem_from_s is null
   and rev_from_s is null;

notify pgrst, 'reload schema';
