-- ============================================================
--  يومياتي — قفل الدفتر
--
--  انسخ الملف كلّه والصقه في:
--  Supabase Dashboard > SQL Editor > Run
-- ============================================================
--  ثلاثة أعمدة على جدولٍ قائم. لا تُخزَّن كلمة القفل نفسها بحال،
--  بل اشتقاقٌ بطيء منها مع ملحٍ عشوائيّ — فلا تُقرأ من الجدول
--  ولو اطّلع عليه مطّلع، ولا تُستعاد إن نُسيت.
--
--  ويُعاد تشغيله بلا ضرر.
-- ============================================================

alter table public.yom_settings
  add column if not exists lock_hash    text,
  add column if not exists lock_salt    text,
  add column if not exists lock_minutes int not null default 5;

-- ولفكّ القفل إن نُسيت الكلمة، شغّل هذا السطر وحده:
--   update public.yom_settings set lock_hash = null, lock_salt = null;
