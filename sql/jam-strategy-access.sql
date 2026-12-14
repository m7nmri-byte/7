-- جمعيّتي: عشرةُ جداولَ أُنشئت بحارسٍ بلا بابٍ ولا مفتاح.
--
-- حُرّس كلٌّ منها بـRLS، ثمّ لم تُكتب له سياسةٌ ولا مُنح للدور
-- authenticated حقُّ قراءةٍ ولا كتابة — فصار كلُّ طلبٍ يأتيها
-- يُردّ بـ«permission denied». وعليها تقوم الخطّة الاستراتيجيّة
-- والتشغيليّة ومتابعة الأداء، فالشاشاتُ الثلاث لا تعمل.
--
-- وهذا يُسوّيها ببقيّة جداول النظام الثمانيةِ والعشرين: منحٌ
-- للداخل، وسياسةٌ واحدة، وبثٌّ حيٌّ يُحدّث الشاشة عند التبديل.

do $$
declare t text;
begin
  foreach t in array array[
    'jam_perspectives', 'jam_objectives', 'jam_indicators', 'jam_indicator_results',
    'jam_plans', 'jam_initiatives', 'jam_initiative_steps', 'jam_initiative_indicators',
    'jam_governance', 'jam_holidays'
  ] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('alter table public.%I enable row level security', t);

    if not exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = t and policyname = t || '_only'
    ) then
      execute format(
        'create policy %I on public.%I for all to authenticated using (true) with check (true)',
        t || '_only', t
      );
    end if;

    -- البثُّ الحيّ: تُحدَّث الشاشة عند التبديل كبقيّة الجداول
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';
