-- حلقتي: رابطُ مجموعة الحلقة في واتساب.
--
-- لكلّ حلقةٍ مجموعتُها، فالرابطُ عمودٌ فيها لا إعدادٌ عامّ.
-- ويُفتح به الواتساب بعد تجهيز رسالة اليوم.

alter table public.hal_circles add column if not exists group_link text;

notify pgrst, 'reload schema';
