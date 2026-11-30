-- ============================================================
--  مسارات — كرّاسُ موضوعات: كتابةٌ متّصلة ومهامّ تحت كلّ موضوع
-- ============================================================
--  يومياتي يحفظ ما يُكتب في يومه، وهذا يحفظه في موضوعه. فالمفتاح
--  هنا الموضوع لا التاريخ، والكتابة فيه تطول وتتّصل على الشهور.
-- ============================================================

create table if not exists public.msr_settings (
  id           boolean primary key default true,
  owner_name   text not null default '',
  -- خطّ القراءة: amiri أو naskh أو plex أو tajawal أو readex أو sans
  read_font    text not null default 'amiri',
  -- حجم خطّ الكتابة بالبكسل
  read_size    int not null default 15,
  -- قفل الكرّاس: اشتقاقٌ من الكلمة وملحُه، لا الكلمة نفسها
  lock_hash    text,
  lock_salt    text,
  -- يُقفل بعد هذه الدقائق من السكون؛ صفرٌ يعني عند الخروج منه
  lock_minutes int not null default 5,
  updated_at   timestamptz not null default now()
);

insert into public.msr_settings (id) values (true) on conflict (id) do nothing;

create table if not exists public.msr_topics (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  summary    text,
  is_pinned  boolean not null default false,
  -- المطويّ يبقى ولا يُحذف: موضوعٌ انتهى أمره ولم تنتهِ قيمته
  is_archived boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.msr_notes (
  id         uuid primary key default gen_random_uuid(),
  topic_id   uuid not null references public.msr_topics(id) on delete cascade,
  body       text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.msr_tasks (
  id         uuid primary key default gen_random_uuid(),
  topic_id   uuid not null references public.msr_topics(id) on delete cascade,
  -- الفرعيّة تُعلَّق بأمّها، والرئيسة parent_id فيها فارغ
  parent_id  uuid references public.msr_tasks(id) on delete cascade,
  title      text not null,
  done       boolean not null default false,
  done_on    date,
  due_date   date,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists msr_notes_topic_idx on public.msr_notes (topic_id, created_at desc);
create index if not exists msr_tasks_topic_idx on public.msr_tasks (topic_id, parent_id, sort_order);

create or replace function public.msr_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  for t in select unnest(array['msr_settings','msr_topics','msr_notes','msr_tasks'])
  loop
    execute format('drop trigger if exists %I_touch on public.%I', t, t);
    execute format(
      'create trigger %I_touch before update on public.%I for each row execute function public.msr_touch()', t, t);
  end loop;
end $$;
