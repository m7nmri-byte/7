-- ============================================================
--  صلاحيات نظام (تجارتي) — انسخ الملف كلّه والصقه في:
--  Supabase Dashboard > SQL Editor > Run
-- ============================================================
--  الجداول موجودة لكنّها مقفلة، فلا يظهر في النظام شيء.
--  وفيها أسعار شرائك وأرباحك وديون عملائك — فلا تُفتح للعموم،
--  بل لمن سجّل دخوله في الموقع وحده.
-- ============================================================

do $$
declare t text;
begin
  for t in
    select tablename from pg_tables
    where schemaname = 'public' and tablename like 'tij!_%' escape '!'
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists tij_signed_in on public.%I', t);
    execute format(
      'create policy tij_signed_in on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- منظر المخزون يُقرأ كالجداول
grant select on public.tij_stock to authenticated;

-- ترقيم الفواتير يحتاج صلاحية على التسلسل نفسه
grant usage, select on sequence public.tij_sale_seq     to authenticated;
grant usage, select on sequence public.tij_purchase_seq to authenticated;

-- التحديث الحيّ: ما يشترك فيه الكود يجب أن يكون في النشر
do $$
declare t text;
begin
  for t in
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'tij!_%' escape '!'
      and c.relname not in (select tablename from pg_publication_tables where pubname = 'supabase_realtime')
  loop
    execute format('alter publication supabase_realtime add table public.%I', t);
  end loop;
end $$;
