-- حلقتي: التقدير يصير نجومًا خمسًا.
--
-- كان أربعةَ أزرارٍ بأسماء (ممتاز · جيّد · لا بأس · يُعيد) تشغل
-- سطرًا في كل صفّ. والنجومُ تُقرأ بلمحةٍ وتُكتب بلمسة.
--
-- والعمودُ القديم rating يبقى كما هو لا يُكتب فيه بعد اليوم:
-- فيه سجلُّ ما مضى، وحذفُه يُتلفه. وقيمُه تُنقل إلى النجوم.

alter table public.hal_days
  add column if not exists stars smallint check (stars between 1 and 5);

update public.hal_days
set stars = case rating
  when 'excellent' then 5
  when 'good'      then 4
  when 'fair'      then 3
  when 'repeat'    then 2
end
where rating is not null and stars is null;

notify pgrst, 'reload schema';
