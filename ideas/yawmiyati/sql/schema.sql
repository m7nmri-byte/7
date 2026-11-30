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
  -- حجم خطّ الكتابة بالبكسل
  read_size   int not null default 15,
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
