-- حلقتي: رقمٌ بسيطٌ لكلّ طالب.
--
-- السجلُّ معلَّقٌ بمُعرِّفٍ داخليٍّ لا يتبدّل، فتغييرُ الاسم لا
-- يُضيع يومًا واحدًا. لكنّه مُعرِّفٌ طويلٌ لا يُقرأ ولا يُنادى
-- به. فيُزاد رقمٌ متسلسلٌ يراه المعلّم ويُصدَّر معه.
--
-- ويُعطى من مضى أرقامًا على ترتيب التحاقهم، ثمّ تُكمل المتتالية.

alter table public.hal_students add column if not exists code int;

with ordered as (
  select id, row_number() over (order by created_at, id) as n
  from public.hal_students
)
update public.hal_students s
set code = o.n
from ordered o
where o.id = s.id and s.code is null;

create sequence if not exists public.hal_student_code;

select setval(
  'public.hal_student_code',
  coalesce((select max(code) from public.hal_students), 0) + 1,
  false
);

alter table public.hal_students
  alter column code set default nextval('public.hal_student_code');

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'hal_students_code_key'
  ) then
    alter table public.hal_students add constraint hal_students_code_key unique (code);
  end if;
end $$;

-- المتتاليةُ تُقرأ وتُمضى بالدور الداخل، وإلّا رُدَّ كلُّ إدراجٍ
-- بـ«permission denied for sequence» — فالافتراضُ يُنفَّذ بدوره هو.
grant usage, select on sequence public.hal_student_code to authenticated;

notify pgrst, 'reload schema';
