-- ============================================================
--  تركيب أداتين جديدتين: يومياتي · موارد
--
--  انسخ الملف كلّه مرّةً واحدة، والصقه في:
--  Supabase Dashboard > SQL Editor > Run
--
--  المخطَّط أوّلًا ثمّ الصلاحيات، وهذا ترتيبهما هنا. والملف
--  يُعاد تشغيله بلا ضرر: كل إنشاءٍ فيه بـ(if not exists)،
--  وكل سياسةٍ تُسقَط قبل أن تُنشأ.
--
--  النتيجة المتوقّعة: Success. No rows returned
-- ============================================================

-- ------------------------------------------------------------
--  يومياتي — المخطَّط
--  (ideas/yawmiyati/sql/schema.sql)
-- ------------------------------------------------------------

-- ============================================================
--  يومياتي — كتابةٌ حرّة تُحفظ في يومها
-- ============================================================
--  جدولان لا أكثر: دفترٌ وإعداداته. والوسوم لا عمود لها عمدًا —
--  تُستخرج من النصّ عند القراءة، فلا تفترق نسخةٌ عن أصلها حين
--  يُحرَّر السطر وتبقى الوسوم القديمة في عمودها.
-- ============================================================

create table if not exists public.yom_settings (
  id          boolean primary key default true,
  writer_name text not null default '',
  -- هدف الكلمات في اليوم؛ صفرٌ يعني: لا هدف ولا محاسبة
  daily_goal  int not null default 0,
  -- خطّ القراءة: amiri أو naskh أو plex أو tajawal أو readex أو sans
  read_font   text not null default 'amiri',
  -- قفل الدفتر: اشتقاقٌ من الكلمة وملحُه، لا الكلمة نفسها
  lock_hash   text,
  lock_salt   text,
  -- يُقفل بعد هذه الدقائق من السكون؛ صفرٌ يعني عند إغلاق اللسان
  lock_minutes int not null default 5,
  updated_at  timestamptz not null default now()
);

insert into public.yom_settings (id) values (true) on conflict (id) do nothing;

create table if not exists public.yom_entries (
  id         uuid primary key default gen_random_uuid(),
  -- اليوم الذي تنتمي إليه الكتابة. منفصلٌ عن created_at عمدًا:
  -- ما يُكتب بعد منتصف الليل قد يكون عن اليوم الفائت، ومن كتب
  -- عن يومٍ مضى أرّخه بيومه لا بيوم كتابته
  entry_date date not null default current_date,
  title      text,
  body       text not null default '',
  -- المزاج ١..٥، وnull يعني: لم يُسأل ولم يُجب
  mood       smallint check (mood between 1 and 5),
  is_pinned  boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists yom_entries_date_idx on public.yom_entries (entry_date desc, created_at desc);
create index if not exists yom_entries_pinned_idx on public.yom_entries (is_pinned) where is_pinned;

-- updated_at يُمسّ عند كل تحرير، فيُعرف آخر عهدٍ بالسطر
create or replace function public.yom_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists yom_entries_touch on public.yom_entries;
create trigger yom_entries_touch before update on public.yom_entries
  for each row execute function public.yom_touch();

drop trigger if exists yom_settings_touch on public.yom_settings;
create trigger yom_settings_touch before update on public.yom_settings
  for each row execute function public.yom_touch();


-- ------------------------------------------------------------
--  موارد — المخطَّط
--  (ideas/mawarid/sql/schema.sql)
-- ------------------------------------------------------------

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


-- ------------------------------------------------------------
--  يومياتي — الصلاحيات
--  (ideas/yawmiyati/sql/grants.sql)
-- ------------------------------------------------------------

-- ============================================================
--  صلاحيات نظام (يومياتي) — انسخ الملف كلّه والصقه في:
--  Supabase Dashboard > SQL Editor > Run
-- ============================================================
--  هذا دفترٌ شخصيّ. لا يُفتح للعموم بحال، بل لمن سجّل دخوله
--  في الموقع وحده.
-- ============================================================

do $$
declare t text;
begin
  for t in
    select tablename from pg_tables
    where schemaname = 'public' and tablename like 'yom!_%' escape '!'
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists yom_signed_in on public.%I', t);
    execute format(
      'create policy yom_signed_in on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- التحديث الحيّ: ما يشترك فيه الكود يجب أن يكون في النشر
do $$
declare t text;
begin
  for t in
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'yom!_%' escape '!'
      and c.relname not in (select tablename from pg_publication_tables where pubname = 'supabase_realtime')
  loop
    execute format('alter publication supabase_realtime add table public.%I', t);
  end loop;
end $$;


-- ------------------------------------------------------------
--  موارد — الصلاحيات
--  (ideas/mawarid/sql/grants.sql)
-- ------------------------------------------------------------

-- ============================================================
--  صلاحيات نظام (موارد) — انسخ الملف كلّه والصقه في:
--  Supabase Dashboard > SQL Editor > Run
-- ============================================================
--  الجداول موجودة لكنّها مقفلة، فلا يظهر في النظام شيء.
--  وفيها دخلك وخططك — فلا تُفتح للعموم، بل لمن سجّل دخوله
--  في الموقع وحده.
-- ============================================================

do $$
declare t text;
begin
  for t in
    select tablename from pg_tables
    where schemaname = 'public' and tablename like 'mor!_%' escape '!'
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists mor_signed_in on public.%I', t);
    execute format(
      'create policy mor_signed_in on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- التحديث الحيّ: ما يشترك فيه الكود يجب أن يكون في النشر
do $$
declare t text;
begin
  for t in
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'mor!_%' escape '!'
      and c.relname not in (select tablename from pg_publication_tables where pubname = 'supabase_realtime')
  loop
    execute format('alter publication supabase_realtime add table public.%I', t);
  end loop;
end $$;

