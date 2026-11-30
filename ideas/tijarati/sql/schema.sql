-- ============================================================
--  تجارتي — المخزون والتكلفة والمبيعات والعملاء والمصروفات
-- ============================================================

create sequence if not exists public.tij_purchase_seq start 1;
create sequence if not exists public.tij_sale_seq start 1;

create table if not exists public.tij_settings (
  id              boolean primary key default true,
  business_name   text not null default '',
  currency        text not null default U&'\20C1',
  -- ض.ق.م شاملة في السعر كما يُعرض في السعودية
  tax_percent     numeric not null default 0,
  low_stock_at    int not null default 3,
  updated_at      timestamptz not null default now()
);

create table if not exists public.tij_categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  sort_order int not null default 0
);

create table if not exists public.tij_items (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  sku         text unique,
  category_id uuid references public.tij_categories(id) on delete set null,
  unit        text not null default 'قطعة',
  -- سعر البيع المعروض. التكلفة لا تُكتب هنا: تُحسب من الحركات
  price       numeric not null default 0,
  -- حدّ التنبيه لهذا الصنف. صفرٌ يعني: خذ الحدّ العام من الإعدادات
  min_qty     int not null default 0,
  image_url   text,
  notes       text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- العملاء ----------

create table if not exists public.tij_customers (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  phone         text,
  notes         text,
  -- الآجل إذنٌ لأفرادٍ لا قاعدة عامة، فالافتراضي منعُه
  credit_allowed boolean not null default false,
  credit_limit  numeric not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------- المشتريات ----------

create table if not exists public.tij_purchases (
  id           uuid primary key default gen_random_uuid(),
  number       int not null default nextval('tij_purchase_seq'),
  supplier     text,
  bought_on    date not null default current_date,
  -- الشحن والجمارك: تُوزَّع على بنود الفاتورة بنسبة قيمة كل بند،
  -- فتدخل في تكلفة الصنف. وإهمالها يجعل الربح أكبر ممّا هو
  extra_cost   numeric not null default 0,
  notes        text,
  created_at   timestamptz not null default now()
);

create table if not exists public.tij_purchase_lines (
  id          uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references public.tij_purchases(id) on delete cascade,
  item_id     uuid not null references public.tij_items(id) on delete restrict,
  qty         numeric not null,
  unit_cost   numeric not null,
  -- نصيب البند من الشحن، يُحسب عند الحفظ ويُثبّت
  extra_share numeric not null default 0
);

-- ---------- المبيعات ----------

create table if not exists public.tij_sales (
  id          uuid primary key default gen_random_uuid(),
  number      int not null default nextval('tij_sale_seq'),
  customer_id uuid references public.tij_customers(id) on delete set null,
  sold_on     date not null default current_date,
  discount    numeric not null default 0,
  -- cash | credit
  payment     text not null default 'cash',
  -- المدفوع الآن. والباقي دَينٌ على العميل
  paid        numeric not null default 0,
  notes       text,
  created_at  timestamptz not null default now()
);

create table if not exists public.tij_sale_lines (
  id         uuid primary key default gen_random_uuid(),
  sale_id    uuid not null references public.tij_sales(id) on delete cascade,
  item_id    uuid not null references public.tij_items(id) on delete restrict,
  qty        numeric not null,
  unit_price numeric not null,
  /*
   * تكلفة الوحدة لحظة البيع — تُجمَّد ولا تُقرأ من الصنف بعد ذلك.
   *
   * وهذا أهمّ قرارٍ في النظام: لو قُرئت التكلفة الحالية عند عرض
   * تقرير قديم، لغيّرت شحنةٌ رخيصة اشتُريت اليوم أرباحَ الشهر
   * الماضي بأثرٍ رجعي، ولأصبح الربح رقمًا يتحرّك كلّما اشتريتَ.
   */
  unit_cost  numeric not null default 0
);

-- ---------- دفعات العملاء ----------

create table if not exists public.tij_payments (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.tij_customers(id) on delete cascade,
  amount      numeric not null,
  paid_on     date not null default current_date,
  method      text not null default 'cash',
  note        text,
  created_at  timestamptz not null default now()
);

-- ---------- المصروفات ----------

create table if not exists public.tij_expenses (
  id         uuid primary key default gen_random_uuid(),
  category   text not null default 'عام',
  amount     numeric not null,
  spent_on   date not null default current_date,
  note       text,
  -- المصروف ليس تكلفة بضاعة: الربح الإجمالي يطرح التكلفة، والصافي
  -- يطرح المصروف بعده. وخلطهما يُخفي أيّ الجانبين يأكل الربح
  attachment_url text,
  created_at timestamptz not null default now()
);

-- ---------- دفتر حركة المخزون ----------

/*
 * كل زيادةٍ ونقصٍ سطرٌ هنا، والرصيد يُجمع منها ولا يُخزَّن.
 *
 * عمودُ رصيدٍ في جدول الأصناف يتعفّن عند أوّل تعديلٍ يدويّ أو فاتورةٍ
 * حُذفت، ويبقى يكذب بلا أن يُكتشف. والدفتر يقول دائمًا من أين جاء
 * الرقم: شراءٌ، أو بيعٌ، أو جردٌ، أو مرتجع.
 */
create table if not exists public.tij_moves (
  id         uuid primary key default gen_random_uuid(),
  item_id    uuid not null references public.tij_items(id) on delete cascade,
  -- موجبة زيادة، وسالبة نقص
  qty        numeric not null,
  -- تكلفة الوحدة في هذه الحركة. للبيع: المجمَّدة لحظته
  unit_cost  numeric not null default 0,
  -- opening | purchase | sale | adjust | return_in | return_out
  reason     text not null,
  -- الفاتورة التي أنشأتها، إن وُجدت
  ref_id     uuid,
  moved_on   date not null default current_date,
  note       text,
  created_at timestamptz not null default now()
);

create index if not exists tij_moves_item_idx on public.tij_moves(item_id, moved_on);
create index if not exists tij_sale_lines_sale_idx on public.tij_sale_lines(sale_id);
create index if not exists tij_sale_lines_item_idx on public.tij_sale_lines(item_id);
create index if not exists tij_purchase_lines_idx on public.tij_purchase_lines(purchase_id);
create index if not exists tij_sales_date_idx on public.tij_sales(sold_on);
create index if not exists tij_expenses_date_idx on public.tij_expenses(spent_on);
create index if not exists tij_payments_cust_idx on public.tij_payments(customer_id, paid_on);

/*
 * رصيد كل صنف وتكلفته المتوسّطة.
 *
 * المتوسّط المرجّح: مجموع تكلفة ما دخل مقسومًا على ما دخل. ولا يُحسب
 * من كل الحركات — الخارج لا يغيّر متوسّط ما بقي، وإدخاله في القسمة
 * يُخرج متوسّطًا لا معنى له.
 */
create or replace view public.tij_stock as
select
  i.id as item_id,
  coalesce(sum(m.qty), 0)                                            as qty,
  coalesce(sum(m.qty) filter (where m.qty > 0), 0)                   as qty_in,
  coalesce(sum(m.qty * m.unit_cost) filter (where m.qty > 0), 0)     as cost_in,
  case
    when coalesce(sum(m.qty) filter (where m.qty > 0), 0) > 0
      then coalesce(sum(m.qty * m.unit_cost) filter (where m.qty > 0), 0)
           / sum(m.qty) filter (where m.qty > 0)
    else 0
  end                                                                as avg_cost
from public.tij_items i
left join public.tij_moves m on m.item_id = i.id
group by i.id;

-- لمسة التحديث
do $$
declare t text;
begin
  for t in select unnest(array['tij_items','tij_customers','tij_settings'])
  loop
    execute format('drop trigger if exists %I_touch on public.%I', t, t);
    execute format(
      'create trigger %I_touch before update on public.%I for each row execute function public.jam_touch()', t, t);
  end loop;
end $$;

insert into public.tij_settings (id) values (true) on conflict (id) do nothing;
