-- ============================================================
--  رمز الريال السعوديّ — تحديث ما هو مخزَّنٌ من قبل
--
--  انسخ الملف كلّه والصقه في:
--  Supabase Dashboard > SQL Editor > Run
-- ============================================================
--  الشيفرة صارت تستعمل الرمز الرسميّ U+20C1 افتراضًا، لكنّ
--  الصفوف المحفوظة من قبل تحمل (ر.س) نصًّا، والمحفوظ يغلب
--  الافتراض. فهذا يُحدّثها.
--
--  ولا يُمسّ إلّا ما كان (ر.س) بعينه: فمن اختار عملةً أخرى
--  عمدًا يبقى اختياره.
--
--  U&'\20C1' كتابةٌ صريحة للمحرف بأرقامه، فلا يفسدها نسخٌ
--  ولا لصقٌ ولا ترميزُ محرّر.
--
--  ويمرّ على الجداول الموجودة وحدها، فلا يتعطّل كلّه بجدولٍ
--  لم يُنشأ بعد.
-- ============================================================

do $$
declare
  t text;
  n int;
  touched int := 0;
begin
  foreach t in array array['tij_settings', 'matam_settings', 'mor_settings']
  loop
    if to_regclass('public.' || t) is null then
      raise notice 'لا وجود للجدول %  — تُخطّى', t;
      continue;
    end if;

    execute format(
      'update public.%I set currency = U&''\20C1'' where currency = %L', t, 'ر.س');
    get diagnostics n = row_count;
    touched := touched + n;

    execute format(
      'alter table public.%I alter column currency set default U&''\20C1''', t);

    raise notice 'الجدول %: حُدّث % صفًّا', t, n;
  end loop;

  raise notice 'المجموع: % صفًّا', touched;
end $$;
