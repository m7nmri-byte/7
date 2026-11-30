-- ============================================================
--  ترقيتان: صلاحيات ظهور المشاريع · وحجم خطّ الكتابة
--
--  انسخ الملف كلّه والصقه في:
--  Supabase Dashboard > SQL Editor > Run
--  ويُعاد تشغيله بلا ضرر.
-- ============================================================

-- ------------------------------------------------------------
--  ١ ــ إعدادات الموقع الشامل: ما يُخفى من المشاريع
--
--  صفٌّ واحد للموقع كلّه لا لكل مستخدم: ما يُخفى هنا يُخفى عن
--  كل من دخل — صاحبُ الموقع وغيرُه سواء. وهذا ما طُلب صراحةً.
-- ------------------------------------------------------------
create table if not exists public.site_settings (
  id           boolean primary key default true,
  -- أسماء الأدوات المخفيّة بمعرّفاتها في ideas/index.ts
  hidden_tools text[] not null default '{}',
  updated_at   timestamptz not null default now()
);

insert into public.site_settings (id) values (true) on conflict (id) do nothing;

alter table public.site_settings enable row level security;
grant select, insert, update, delete on public.site_settings to authenticated;
drop policy if exists site_signed_in on public.site_settings;
create policy site_signed_in on public.site_settings
  for all to authenticated using (true) with check (true);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'site_settings'
  ) then
    alter publication supabase_realtime add table public.site_settings;
  end if;
end $$;

-- ------------------------------------------------------------
--  ٢ ــ حجم خطّ الكتابة في يومياتي ومسارات
--
--  بالبكسل. والافتراض ١٥ وهو ما كان ثابتًا في الشيفرة من قبل،
--  فلا يتبدّل منظر ما كُتب على أحد.
-- ------------------------------------------------------------
alter table public.yom_settings
  add column if not exists read_size int not null default 15;

alter table public.msr_settings
  add column if not exists read_size int not null default 15;

-- PostgREST يُخبّئ شكل الجداول، فلا يرى ما أُضيف حتى يُعاد تحميله
notify pgrst, 'reload schema';
