-- ============================================================
--  موارد — كل مصدر دخلٍ ممكن، والمهارات تحته، والخطوات إليه
-- ============================================================

create table if not exists public.mor_settings (
  id         boolean primary key default true,
  owner_name text not null default '',
  currency   text not null default U&'\20C1',
  updated_at timestamptz not null default now()
);

insert into public.mor_settings (id) values (true) on conflict (id) do nothing;

create table if not exists public.mor_skills (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  -- من ١ (مبتدئ) إلى ٥ (متقن)
  level      smallint not null default 3 check (level between 1 and 5),
  years      numeric not null default 0,
  notes      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.mor_sources (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  -- نوعه: خدمة، منتج، محتوى، استثمار، وظيفة، أخرى
  kind       text not null default 'service',
  -- حاله: فكرة، قيد التجهيز، يدرّ، متوقّف، مصروفٌ عنه
  status     text not null default 'idea'
             check (status in ('idea','preparing','earning','paused','dropped')),
  summary    text,
  -- تقديرك لما قد يدرّه في الشهر لو قام. تقديرٌ لا وعد
  potential_monthly numeric not null default 0,
  -- كم يحتاج جهدًا: ١ خفيف .. ٥ ثقيل
  effort     smallint not null default 3 check (effort between 1 and 5),
  started_on date,
  notes      text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- المهارة تخدم أكثر من مورد، والمورد يقوم على أكثر من مهارة
create table if not exists public.mor_source_skills (
  source_id uuid not null references public.mor_sources(id) on delete cascade,
  skill_id  uuid not null references public.mor_skills(id) on delete cascade,
  primary key (source_id, skill_id)
);

create table if not exists public.mor_income (
  id         uuid primary key default gen_random_uuid(),
  source_id  uuid not null references public.mor_sources(id) on delete cascade,
  amount     numeric not null default 0,
  earned_on  date not null default current_date,
  note       text,
  created_at timestamptz not null default now()
);

create table if not exists public.mor_steps (
  id         uuid primary key default gen_random_uuid(),
  source_id  uuid not null references public.mor_sources(id) on delete cascade,
  title      text not null,
  done       boolean not null default false,
  -- يوم الإنجاز يُكتب حين يُعلَّم، فيُعرف متى تحرّك الأمر
  done_on    date,
  due_date   date,
  sort_order int not null default 0,
  notes      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists mor_income_source_idx on public.mor_income (source_id, earned_on desc);
create index if not exists mor_steps_source_idx  on public.mor_steps (source_id, done, sort_order);

create or replace function public.mor_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  for t in select unnest(array['mor_settings','mor_skills','mor_sources','mor_steps'])
  loop
    execute format('drop trigger if exists %I_touch on public.%I', t, t);
    execute format(
      'create trigger %I_touch before update on public.%I for each row execute function public.mor_touch()', t, t);
  end loop;
end $$;
