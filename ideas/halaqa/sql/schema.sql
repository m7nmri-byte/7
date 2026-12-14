-- ============================================================
--  حلقتي — نظام الحلقة القرآنية
-- ============================================================
--  المعلّم يُحضّر طلّابه كل يوم، ويسجّل أين وصل كلٌّ منهم، ويكتب
--  له ما يستعدّ له في الغد.
-- ============================================================

create table if not exists public.hal_settings (
  id          boolean primary key default true,
  owner_name  text not null default '',
  -- بوّابة الطالب: يدخل برقم جواله فيرى تقدّمه. مُطفأةٌ حتى تُفتح
  portal_open boolean not null default false,
  updated_at  timestamptz not null default now()
);

insert into public.hal_settings (id) values (true) on conflict (id) do nothing;

create table if not exists public.hal_circles (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  notes      text,
  is_active  boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.hal_teachers (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  phone      text,
  notes      text,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- الحلقة قد يقوم عليها معلّمٌ أو معلّمان أو أكثر
create table if not exists public.hal_circle_teachers (
  circle_id  uuid not null references public.hal_circles(id) on delete cascade,
  teacher_id uuid not null references public.hal_teachers(id) on delete cascade,
  primary key (circle_id, teacher_id)
);

create table if not exists public.hal_students (
  id             uuid primary key default gen_random_uuid(),
  circle_id      uuid not null references public.hal_circles(id) on delete cascade,
  name           text not null,
  -- رقم الجوال مفتاح دخول الطالب إلى بوّابته، فلا يتكرّر
  phone          text unique,
  guardian_name  text,
  guardian_phone text,
  notes          text,
  -- أين وصل حفظه قبل أن يُسجَّل له يومٌ — عليه يُبنى أوّل اقتراح
  reached_s      int,
  reached_a      int,
  -- كم الحفظ المتقن السابق، وآخر اختبار
  mastered       text,
  last_test      text,
  last_test_on   date,
  is_active      boolean not null default true,
  joined_on      date not null default current_date,
  sort_order     int not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ============================================================
--  اليوم: صفٌّ واحد لكل طالبٍ في كل يوم
-- ============================================================
--  ونوعُ الدرس (حفظٌ ومراجعة، أو أحدهما) محفوظٌ في اليوم نفسه
--  لا في الطالب: فتبديله اليوم لا يمسّ ما مضى من سجلّه، وهو
--  المطلوب. ولو كان صفةً للطالب لتبدّل تاريخه كلّه بنقرة.
--
--  والمطلوب يُكتب على اليوم الذي هو مطلوبٌ فيه لا على اليوم الذي
--  كُتب فيه: فإذا جاء الغد وجد المعلّم الصفّ قائمًا وفيه ما كلّفه
--  به أمس، ولا يُبحث عن آخر يومٍ حضر فيه الطالب.
-- ============================================================
create table if not exists public.hal_days (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.hal_students(id) on delete cascade,
  day        date not null default current_date,

  -- حاضر، متأخّر، مستأذن، غائب — وnull يعني لم يُحضَّر بعد
  attendance text check (attendance in ('present','late','excused','absent')),

  -- both: حفظ ومراجعة · memorize: حفظ · review: مراجعة
  -- وnull يعني: لم يُختر بعد — فلا يظهر للمعلّم أنّه اختار ما لم يختره
  kind       text check (kind in ('both','memorize','review')),

  -- ما أنجزه اليوم: موضعان في المصحف لكل جانب، رقمُ سورةٍ ورقمُ آية.
  -- وحُفظ مفصَّلًا لا نصًّا، فيُعرف منه أين وقف ويُقترح ما بعده —
  -- والنصّ الحرّ لا يُستخرج منه موضعٌ يُبنى عليه الغد.
  mem_from_s int, mem_from_a int, mem_to_s int, mem_to_a int,
  rev_from_s int, rev_from_a int, rev_to_s int, rev_to_a int,

  rating     text check (rating in ('excellent','good','fair','repeat')),
  notes      text,

  -- ما هو مطلوبٌ في هذا اليوم — كُتب أمس أو اليوم
  asg_mem_from_s int, asg_mem_from_a int, asg_mem_to_s int, asg_mem_to_a int,
  asg_rev_from_s int, asg_rev_from_a int, asg_rev_to_s int, asg_rev_to_a int,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, day)
);

-- ============================================================
--  الخطط: سجلٌّ لا حالة
-- ============================================================
--  الخطّة تُكتب يدويًّا ولا تنعكس على شيء في النظام. وكلّ حفظٍ
--  صفٌّ جديد لا تعديلٌ لما قبله، فيبقى متى كُتبت ومتى بُدّلت
--  وما كانت عليه — ولو حُدّث الصفّ نفسه لضاع ما قبله.
-- ============================================================
create table if not exists public.hal_plans (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.hal_students(id) on delete cascade,
  body       text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists hal_days_student_idx on public.hal_days (student_id, day desc);
create index if not exists hal_days_day_idx     on public.hal_days (day desc);
create index if not exists hal_students_circle_idx on public.hal_students (circle_id, sort_order);
create index if not exists hal_plans_student_idx on public.hal_plans (student_id, created_at desc);

create or replace function public.hal_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  for t in select unnest(array['hal_settings','hal_circles','hal_teachers','hal_students','hal_days'])
  loop
    execute format('drop trigger if exists %I_touch on public.%I', t, t);
    execute format(
      'create trigger %I_touch before update on public.%I for each row execute function public.hal_touch()', t, t);
  end loop;
end $$;

-- حلقةٌ أولى تُنشأ مرّة، فلا يبدأ النظام بلا موضعٍ للطلّاب
insert into public.hal_circles (name)
select 'حلقتي'
where not exists (select 1 from public.hal_circles);
