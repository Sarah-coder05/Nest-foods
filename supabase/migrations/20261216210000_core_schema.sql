-- Nest Food: core schema.
--
-- Rules this file enforces (see CLAUDE.md):
-- * Money is bigint kobo, never floats.
-- * Cost prices live in their own tables that only super admins can read.
-- * Sales staff (role 'admin') see only their own sales, till and day closings.
-- * Nothing that records business history can be deleted, and the stock ledger
--   and payments cannot be edited.
-- * Every write that changes stock goes through the stock_movements ledger;
--   stock levels are sums of that ledger.
--
-- Multi-table writes (recording a sale, repackaging, closing a day) are done by
-- security-definer functions added in later migrations, so tables that only
-- those functions write have no insert/update policies here.

-- ───────────────────────── Types ─────────────────────────

create type public.staff_role as enum ('super_admin', 'admin');
create type public.container_type as enum ('bottle', 'keg', 'jerrycan', 'refill');
create type public.order_channel as enum ('online', 'shop', 'whatsapp');
create type public.order_status as enum (
  'received', 'confirmed', 'packed', 'out_for_delivery',
  'ready_for_pickup', 'completed', 'cancelled'
);
create type public.payment_method as enum (
  'cash', 'pos_card', 'bank_transfer',
  'paystack', 'transfer_with_proof', 'pay_on_delivery'
);
create type public.fulfilment_method as enum ('delivery', 'pickup');
create type public.customer_type as enum ('retail', 'reseller', 'wholesale');
create type public.stock_item_kind as enum ('product', 'packaging');
create type public.stock_movement_type as enum (
  'stock_in',         -- bulk purchase arrives
  'repack',           -- jerrycans decanted into bottles and kegs
  'sale',             -- goods leave with a customer
  'void',             -- a voided sale puts goods back
  'adjustment',       -- damaged, spilled, given away (reason required)
  'count_correction'  -- day-closing count differs from the system (reason required)
);

-- ───────────────────────── Shared helpers ─────────────────────────

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Business history is never deleted (CLAUDE.md rule 7).
create function public.forbid_delete() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception '% rows cannot be deleted; void or deactivate them instead', tg_table_name;
end $$;

-- Ledger rows (stock movements, payments) are never edited either.
create function public.forbid_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception '% rows cannot be changed; record a correcting entry instead', tg_table_name;
end $$;

-- ───────────────────────── Staff ─────────────────────────

create table public.staff (
  id uuid primary key references auth.users (id) on delete restrict,
  name text not null check (length(trim(name)) > 0),
  -- Nigerian mobile in international format, digits only, e.g. 2348134887765.
  phone text not null unique check (phone ~ '^234[0-9]{10}$'),
  role public.staff_role not null default 'admin',
  active boolean not null default true,
  -- Per-person switches from the brief ("if allowed by admin"). Off by default.
  can_record_stock_in boolean not null default false,
  can_record_expenses boolean not null default false,
  must_change_password boolean not null default true,
  created_by uuid references public.staff (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger staff_updated_at before update on public.staff
  for each row execute function public.set_updated_at();
create trigger staff_no_delete before delete on public.staff
  for each row execute function public.forbid_delete();

-- Role checks used by every policy. security definer so they can read staff
-- without tripping staff's own RLS; they only ever look at the caller's row.
create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff where id = (select auth.uid()) and active
  )
$$;

create function public.is_super_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff
    where id = (select auth.uid()) and active and role = 'super_admin'
  )
$$;

create function public.staff_can(permission text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case
      when s.role = 'super_admin' then true
      when permission = 'stock_in' then s.can_record_stock_in
      when permission = 'expenses' then s.can_record_expenses
      else false
    end
    from public.staff s
    where s.id = (select auth.uid()) and s.active
  ), false)
$$;

-- ───────────────────────── Catalogue ─────────────────────────

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (length(trim(name)) > 0),
  size_litres numeric(6, 2) not null check (size_litres > 0),
  container public.container_type not null,
  photo_url text,
  retail_price_kobo bigint not null check (retail_price_kobo >= 0),
  wholesale_price_kobo bigint not null check (wholesale_price_kobo >= 0),
  -- When set, this product has no stock of its own and sells from that
  -- product's stock (25L into the customer's keg sells from sealed jerrycans).
  stock_from_product_id uuid references public.products (id),
  min_stock_level integer not null default 0 check (min_stock_level >= 0),
  featured boolean not null default false,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (stock_from_product_id is distinct from id)
);
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();
create trigger products_no_delete before delete on public.products
  for each row execute function public.forbid_delete();

-- Super admin only (CLAUDE.md rule 3). A missing row means "cost not entered yet".
create table public.product_costs (
  product_id uuid primary key references public.products (id),
  cost_price_kobo bigint not null check (cost_price_kobo >= 0),
  updated_by uuid references public.staff (id),
  updated_at timestamptz not null default now()
);
create trigger product_costs_updated_at before update on public.product_costs
  for each row execute function public.set_updated_at();

create table public.packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (length(trim(name)) > 0),
  contents text not null,
  product_id uuid not null references public.products (id),
  units_per_package integer not null check (units_per_package > 0),
  unit_singular text not null,
  unit_plural text not null,
  minimum_order integer not null check (minimum_order > 0),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger packages_updated_at before update on public.packages
  for each row execute function public.set_updated_at();
create trigger packages_no_delete before delete on public.packages
  for each row execute function public.forbid_delete();

-- Price per package once the quantity reaches min_quantity.
create table public.package_tiers (
  package_id uuid not null references public.packages (id) on delete cascade,
  min_quantity integer not null check (min_quantity > 0),
  price_kobo bigint not null check (price_kobo >= 0),
  primary key (package_id, min_quantity)
);

-- Empty bottles and kegs, caps and stickers ("Empties left", "Stickers left").
create table public.packaging_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  kind text not null check (kind in ('container', 'cap', 'sticker')),
  min_stock_level integer not null default 0 check (min_stock_level >= 0),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create trigger packaging_items_no_delete before delete on public.packaging_items
  for each row execute function public.forbid_delete();

create table public.packaging_item_costs (
  packaging_item_id uuid primary key references public.packaging_items (id),
  unit_cost_kobo bigint not null check (unit_cost_kobo >= 0),
  updated_by uuid references public.staff (id),
  updated_at timestamptz not null default now()
);

-- What one unit of a product uses up when it is filled (repackaging).
create table public.product_packaging (
  product_id uuid not null references public.products (id),
  packaging_item_id uuid not null references public.packaging_items (id),
  quantity_per_unit integer not null default 1 check (quantity_per_unit > 0),
  primary key (product_id, packaging_item_id)
);

create table public.delivery_areas (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  fee_kobo bigint not null check (fee_kobo >= 0),
  active boolean not null default true,
  sort_order integer not null default 0
);

create table public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code) and code ~ '^[A-Z0-9-]{3,30}$'),
  type text not null check (type in ('percent', 'fixed')),
  percent integer check (percent between 1 and 100),
  amount_kobo bigint check (amount_kobo > 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  active boolean not null default true,
  created_by uuid references public.staff (id),
  created_at timestamptz not null default now(),
  check ((type = 'percent') = (percent is not null)),
  check ((type = 'fixed') = (amount_kobo is not null)),
  check (ends_at is null or ends_at > starts_at)
);

-- One row only.
create table public.site_settings (
  id boolean primary key default true check (id),
  business_name text not null,
  tagline text not null default '',
  shop_address text not null default '',
  phone text not null default '',
  email text not null default '',
  whatsapp_number text not null default '' check (whatsapp_number = '' or whatsapp_number ~ '^234[0-9]{10}$'),
  whatsapp_message text not null default '',
  pay_on_delivery_enabled boolean not null default true,
  bank_name text not null default '',
  bank_account_name text not null default '',
  bank_account_number text not null default '',
  updated_at timestamptz not null default now()
);
create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ───────────────────────── Customers ─────────────────────────

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique check (phone ~ '^234[0-9]{10}$'),
  email text,
  type public.customer_type not null default 'retail',
  -- Set when the customer makes an optional account.
  auth_user_id uuid unique references auth.users (id),
  created_at timestamptz not null default now()
);
create trigger customers_no_delete before delete on public.customers
  for each row execute function public.forbid_delete();

create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id),
  label text not null default 'Home',
  line text not null,
  delivery_area_id uuid references public.delivery_areas (id),
  created_at timestamptz not null default now()
);

-- ───────────────────────── Orders and sales ─────────────────────────

create sequence public.order_number_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('NF-' || nextval('public.order_number_seq')),
  channel public.order_channel not null,
  customer_id uuid references public.customers (id),
  customer_name text not null default '',
  customer_phone text not null default '' check (customer_phone = '' or customer_phone ~ '^234[0-9]{10}$'),
  fulfilment public.fulfilment_method not null default 'pickup',
  delivery_area_id uuid references public.delivery_areas (id),
  delivery_address text,
  subtotal_kobo bigint not null check (subtotal_kobo >= 0),
  discount_code_id uuid references public.discount_codes (id),
  discount_kobo bigint not null default 0 check (discount_kobo >= 0),
  delivery_fee_kobo bigint not null default 0 check (delivery_fee_kobo >= 0),
  total_kobo bigint not null check (total_kobo >= 0),
  status public.order_status not null default 'received',
  -- The sales person who recorded the sale or is handling the order.
  -- Null for online orders nobody has picked up yet.
  staff_id uuid references public.staff (id),
  -- When the goods left the shop (stock deducted). A deposit order stays
  -- unreleased until it is fully paid; its stock is set aside meanwhile.
  released_at timestamptz,
  note text,
  created_at timestamptz not null default now(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  check (total_kobo = subtotal_kobo - discount_kobo + delivery_fee_kobo),
  check ((voided_at is null) = (voided_by is null)),
  check ((voided_at is null) = (void_reason is null)),
  check (void_reason is null or length(trim(void_reason)) > 0),
  check (fulfilment = 'pickup' or delivery_area_id is not null)
);
create index orders_staff_created_idx on public.orders (staff_id, created_at desc);
create index orders_created_idx on public.orders (created_at desc);
create index orders_customer_idx on public.orders (customer_id);
create trigger orders_no_delete before delete on public.orders
  for each row execute function public.forbid_delete();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id),
  kind text not null check (kind in ('product', 'package')),
  product_id uuid references public.products (id),
  package_id uuid references public.packages (id),
  -- Snapshot of the name and price at the time of sale.
  name text not null,
  quantity integer not null check (quantity > 0),
  unit_price_kobo bigint not null check (unit_price_kobo >= 0),
  line_total_kobo bigint not null,
  check (line_total_kobo = quantity * unit_price_kobo),
  check ((kind = 'product') = (product_id is not null)),
  check ((kind = 'package') = (package_id is not null))
);
create index order_items_order_idx on public.order_items (order_id);
create trigger order_items_no_delete before delete on public.order_items
  for each row execute function public.forbid_delete();

-- Cost of goods at the time of sale, for profit reports. Super admin only.
create table public.order_item_costs (
  order_item_id uuid primary key references public.order_items (id),
  unit_cost_kobo bigint not null check (unit_cost_kobo >= 0)
);

create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id),
  status public.order_status not null,
  changed_by uuid references public.staff (id),
  changed_at timestamptz not null default now(),
  note text
);
create index order_status_history_order_idx on public.order_status_history (order_id);
create trigger order_status_history_no_delete before delete on public.order_status_history
  for each row execute function public.forbid_delete();
create trigger order_status_history_no_update before update on public.order_status_history
  for each row execute function public.forbid_update();

-- Several payments per order: that is how deposits work.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id),
  method public.payment_method not null,
  amount_kobo bigint not null check (amount_kobo > 0),
  reference text,           -- Paystack reference or transfer note
  proof_url text,           -- transfer proof photo in Storage
  received_by uuid references public.staff (id),
  received_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);
create index payments_received_idx on public.payments (received_by, received_at desc);
create trigger payments_no_delete before delete on public.payments
  for each row execute function public.forbid_delete();
create trigger payments_no_update before update on public.payments
  for each row execute function public.forbid_update();

-- ───────────────────────── Stock ─────────────────────────

create table public.bulk_purchases (
  id uuid primary key default gen_random_uuid(),
  purchased_on date not null default current_date,
  supplier text not null default '',
  jerrycans integer not null check (jerrycans > 0),
  litres_per_jerrycan numeric(6, 2) not null default 25 check (litres_per_jerrycan > 0),
  -- Cost fields are optional so a sales person allowed to record stock in can
  -- log the delivery; a super admin fills in the money.
  cost_per_jerrycan_kobo bigint check (cost_per_jerrycan_kobo >= 0),
  transport_cost_kobo bigint check (transport_cost_kobo >= 0),
  note text,
  created_by uuid not null references public.staff (id),
  created_at timestamptz not null default now()
);
create trigger bulk_purchases_no_delete before delete on public.bulk_purchases
  for each row execute function public.forbid_delete();

create table public.repack_batches (
  id uuid primary key default gen_random_uuid(),
  repacked_on date not null default current_date,
  jerrycans_used integer not null check (jerrycans_used > 0),
  litres_in numeric(8, 2) not null check (litres_in > 0),
  litres_out numeric(8, 2) not null check (litres_out >= 0),
  loss_litres numeric(8, 2) generated always as (litres_in - litres_out) stored,
  note text,
  created_by uuid not null references public.staff (id),
  created_at timestamptz not null default now()
);
create trigger repack_batches_no_delete before delete on public.repack_batches
  for each row execute function public.forbid_delete();

create table public.repack_outputs (
  batch_id uuid not null references public.repack_batches (id),
  product_id uuid not null references public.products (id),
  quantity integer not null check (quantity > 0),
  primary key (batch_id, product_id)
);

create table public.stock_movements (
  id bigint generated always as identity primary key,
  item_kind public.stock_item_kind not null,
  product_id uuid references public.products (id),
  packaging_item_id uuid references public.packaging_items (id),
  quantity integer not null check (quantity <> 0),
  type public.stock_movement_type not null,
  reason text,
  order_id uuid references public.orders (id),
  bulk_purchase_id uuid references public.bulk_purchases (id),
  repack_batch_id uuid references public.repack_batches (id),
  day_closing_id uuid,  -- foreign key added below, after day_closings exists
  created_by uuid references public.staff (id),  -- null only for online orders
  created_at timestamptz not null default now(),
  check ((item_kind = 'product') = (product_id is not null)),
  check ((item_kind = 'packaging') = (packaging_item_id is not null)),
  check (type not in ('adjustment', 'count_correction') or length(trim(coalesce(reason, ''))) > 0)
);
create index stock_movements_product_idx on public.stock_movements (product_id) where product_id is not null;
create index stock_movements_packaging_idx on public.stock_movements (packaging_item_id) where packaging_item_id is not null;
create index stock_movements_created_idx on public.stock_movements (created_at desc);
create trigger stock_movements_no_delete before delete on public.stock_movements
  for each row execute function public.forbid_delete();
create trigger stock_movements_no_update before update on public.stock_movements
  for each row execute function public.forbid_update();

-- ───────────────────────── Expenses ─────────────────────────

create table public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  active boolean not null default true,
  sort_order integer not null default 0
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null default current_date,
  category_id uuid not null references public.expense_categories (id),
  amount_kobo bigint not null check (amount_kobo > 0),
  note text not null default '',
  receipt_url text,
  -- Paid out of the shop drawer, so it comes off the day's cash.
  paid_from_shop_money boolean not null default false,
  day_closing_id uuid,  -- foreign key added below
  created_by uuid not null references public.staff (id),
  created_at timestamptz not null default now(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  check ((voided_at is null) = (voided_by is null)),
  check ((voided_at is null) = (void_reason is null))
);
create index expenses_spent_on_idx on public.expenses (spent_on desc);
create index expenses_created_by_idx on public.expenses (created_by, spent_on desc);
create trigger expenses_no_delete before delete on public.expenses
  for each row execute function public.forbid_delete();

-- ───────────────────────── Daily shop sheet ("Close my day") ─────────────────────────

create table public.day_closings (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff (id),
  business_date date not null,
  opened_at timestamptz not null default now(),
  opening_cash_kobo bigint not null default 0 check (opening_cash_kobo >= 0),
  cash_handed_over_kobo bigint check (cash_handed_over_kobo >= 0),
  closing_cash_kobo bigint check (closing_cash_kobo >= 0),
  note text,
  submitted_at timestamptz,   -- in place of the sales person's signature
  approved_at timestamptz,
  approved_by uuid references public.staff (id),
  unique (staff_id, business_date),
  check (approved_at is null or submitted_at is not null),
  check ((approved_at is null) = (approved_by is null))
);
create trigger day_closings_no_delete before delete on public.day_closings
  for each row execute function public.forbid_delete();

create table public.day_closing_counts (
  day_closing_id uuid not null references public.day_closings (id),
  product_id uuid not null references public.products (id),
  expected integer not null,
  counted integer not null check (counted >= 0),
  empties_left integer check (empties_left >= 0),
  stickers_left integer check (stickers_left >= 0),
  primary key (day_closing_id, product_id)
);

alter table public.stock_movements
  add foreign key (day_closing_id) references public.day_closings (id);
alter table public.expenses
  add foreign key (day_closing_id) references public.day_closings (id);

-- ───────────────────────── Website forms ─────────────────────────

create sequence public.quote_number_seq start 101;

create table public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('Q-' || nextval('public.quote_number_seq')),
  customer_name text not null check (length(trim(customer_name)) > 0),
  customer_phone text not null check (customer_phone ~ '^234[0-9]{10}$'),
  occasion text not null default '',
  summary text not null check (length(trim(summary)) > 0),
  label_text text not null default '',
  needed_by date,
  status text not null default 'new' check (status in ('new', 'priced', 'accepted', 'declined')),
  price_kobo bigint check (price_kobo >= 0),
  created_at timestamptz not null default now()
);

create table public.reseller_applications (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  phone text not null check (phone ~ '^234[0-9]{10}$'),
  business_name text not null default '',
  location text not null default '',
  note text not null default '',
  status text not null default 'new' check (status in ('new', 'approved', 'declined')),
  created_at timestamptz not null default now()
);

-- ───────────────────────── Stock levels ─────────────────────────

-- Stock is summed from the ledger. Products with stock_from_product_id share
-- the stock of the product they sell from. Deposit orders not yet released
-- set their stock aside.
create function public.product_stock()
returns table (product_id uuid, on_hand integer, reserved integer, available integer)
language sql stable security definer set search_path = '' as $$
  with ledger as (
    select m.product_id, sum(m.quantity)::integer as qty
    from public.stock_movements m
    where m.item_kind = 'product'
    group by m.product_id
  ),
  -- Units each order line takes from its stock source.
  held as (
    select coalesce(p.stock_from_product_id, p.id) as source_id,
           sum(oi.quantity * coalesce(pk.units_per_package, 1))::integer as qty
    from public.orders o
    join public.order_items oi on oi.order_id = o.id
    left join public.packages pk on pk.id = oi.package_id
    join public.products p on p.id = coalesce(oi.product_id, pk.product_id)
    where o.released_at is null and o.voided_at is null and o.status <> 'cancelled'
    group by 1
  )
  select p.id,
         coalesce(l.qty, 0),
         coalesce(h.qty, 0),
         greatest(coalesce(l.qty, 0) - coalesce(h.qty, 0), 0)
  from public.products p
  left join ledger l on l.product_id = coalesce(p.stock_from_product_id, p.id)
  left join held h on h.source_id = coalesce(p.stock_from_product_id, p.id)
$$;
revoke execute on function public.product_stock() from public, anon;
grant execute on function public.product_stock() to authenticated;

-- What the storefront needs: in stock or not, nothing more.
create function public.product_availability()
returns table (product_id uuid, in_stock boolean)
language sql stable security definer set search_path = '' as $$
  select s.product_id, s.available > 0
  from public.product_stock() s
  join public.products p on p.id = s.product_id
  where p.active
$$;
grant execute on function public.product_availability() to anon, authenticated;

create function public.packaging_stock()
returns table (packaging_item_id uuid, on_hand integer)
language sql stable security definer set search_path = '' as $$
  select pi.id, coalesce(sum(m.quantity), 0)::integer
  from public.packaging_items pi
  left join public.stock_movements m on m.packaging_item_id = pi.id
  where public.is_staff()
  group by pi.id
$$;
revoke execute on function public.packaging_stock() from public, anon;
grant execute on function public.packaging_stock() to authenticated;

-- ───────────────────────── Row Level Security ─────────────────────────

alter table public.staff enable row level security;
alter table public.products enable row level security;
alter table public.product_costs enable row level security;
alter table public.packages enable row level security;
alter table public.package_tiers enable row level security;
alter table public.packaging_items enable row level security;
alter table public.packaging_item_costs enable row level security;
alter table public.product_packaging enable row level security;
alter table public.delivery_areas enable row level security;
alter table public.discount_codes enable row level security;
alter table public.site_settings enable row level security;
alter table public.customers enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_item_costs enable row level security;
alter table public.order_status_history enable row level security;
alter table public.payments enable row level security;
alter table public.bulk_purchases enable row level security;
alter table public.repack_batches enable row level security;
alter table public.repack_outputs enable row level security;
alter table public.stock_movements enable row level security;
alter table public.expense_categories enable row level security;
alter table public.expenses enable row level security;
alter table public.day_closings enable row level security;
alter table public.day_closing_counts enable row level security;
alter table public.quote_requests enable row level security;
alter table public.reseller_applications enable row level security;

-- Staff: see yourself; super admins see and manage everyone.
-- (Creating logins needs the auth admin API, so that runs on the server.)
create policy "staff read self or super admin" on public.staff
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_super_admin()));
create policy "super admin manages staff" on public.staff
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

-- Public catalogue: anyone reads active items; staff read all; super admins write.
create policy "read active products" on public.products
  for select to anon, authenticated
  using (active or (select public.is_staff()));
create policy "super admin writes products" on public.products
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

create policy "read active packages" on public.packages
  for select to anon, authenticated
  using (active or (select public.is_staff()));
create policy "super admin writes packages" on public.packages
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

create policy "read tiers" on public.package_tiers
  for select to anon, authenticated using (true);
create policy "super admin writes tiers" on public.package_tiers
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

create policy "read active delivery areas" on public.delivery_areas
  for select to anon, authenticated
  using (active or (select public.is_staff()));
create policy "super admin writes delivery areas" on public.delivery_areas
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

create policy "read settings" on public.site_settings
  for select to anon, authenticated using (true);
create policy "super admin writes settings" on public.site_settings
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

-- Cost prices, packaging costs, cost of goods sold, discount codes,
-- bulk purchase costs: super admin only.
create policy "super admin only" on public.product_costs
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));
create policy "super admin only" on public.packaging_item_costs
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));
create policy "super admin only" on public.order_item_costs
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));
create policy "super admin only" on public.discount_codes
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

-- Packaging items and what each product uses: staff read, super admin writes.
create policy "staff read packaging" on public.packaging_items
  for select to authenticated using ((select public.is_staff()));
create policy "super admin writes packaging" on public.packaging_items
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));
create policy "staff read product packaging" on public.product_packaging
  for select to authenticated using ((select public.is_staff()));
create policy "super admin writes product packaging" on public.product_packaging
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

-- Customers: super admins, and the customer themself.
create policy "super admin or self reads customers" on public.customers
  for select to authenticated
  using ((select public.is_super_admin()) or auth_user_id = (select auth.uid()));
create policy "super admin writes customers" on public.customers
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));
create policy "customer manages own addresses" on public.customer_addresses
  for all to authenticated
  using (
    (select public.is_super_admin())
    or customer_id in (select id from public.customers where auth_user_id = (select auth.uid()))
  )
  with check (
    (select public.is_super_admin())
    or customer_id in (select id from public.customers where auth_user_id = (select auth.uid()))
  );

-- Orders: super admins see all. A sales person sees the orders they recorded
-- or are handling, plus online orders nobody has picked up yet. A customer
-- with an account sees their own. Writes go through functions.
create policy "read orders" on public.orders
  for select to authenticated
  using (
    (select public.is_super_admin())
    or ((select public.is_staff()) and (staff_id = (select auth.uid()) or (staff_id is null and channel = 'online')))
    or customer_id in (select id from public.customers where auth_user_id = (select auth.uid()))
  );
create policy "super admin updates orders" on public.orders
  for update to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

-- Child rows follow the order's visibility (the subquery is filtered by the
-- orders policy above).
create policy "read items of visible orders" on public.order_items
  for select to authenticated
  using (order_id in (select id from public.orders));
create policy "read history of visible orders" on public.order_status_history
  for select to authenticated
  using (order_id in (select id from public.orders));
create policy "read payments of visible orders" on public.payments
  for select to authenticated
  using (order_id in (select id from public.orders));

-- Stock ledger: super admins see all; a sales person sees the movements they made.
create policy "read stock movements" on public.stock_movements
  for select to authenticated
  using ((select public.is_super_admin()) or created_by = (select auth.uid()));

-- Bulk purchases include costs: super admin only.
create policy "super admin reads bulk purchases" on public.bulk_purchases
  for select to authenticated using ((select public.is_super_admin()));
create policy "read repack batches" on public.repack_batches
  for select to authenticated
  using ((select public.is_super_admin()) or created_by = (select auth.uid()));
create policy "read repack outputs" on public.repack_outputs
  for select to authenticated
  using (batch_id in (select id from public.repack_batches));

-- Expenses.
create policy "staff read categories" on public.expense_categories
  for select to authenticated using ((select public.is_staff()));
create policy "super admin writes categories" on public.expense_categories
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));
create policy "read expenses" on public.expenses
  for select to authenticated
  using ((select public.is_super_admin()) or created_by = (select auth.uid()));
create policy "record expenses if allowed" on public.expenses
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select public.staff_can('expenses'))
    and voided_at is null
  );
create policy "super admin updates expenses" on public.expenses
  for update to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));

-- Day closings: your own, until submitted; super admins see and approve all.
create policy "read day closings" on public.day_closings
  for select to authenticated
  using ((select public.is_super_admin()) or staff_id = (select auth.uid()));
create policy "read day closing counts" on public.day_closing_counts
  for select to authenticated
  using (day_closing_id in (select id from public.day_closings));

-- Website forms: anyone may send one; only super admins read them.
create policy "anyone sends a quote request" on public.quote_requests
  for insert to anon, authenticated
  with check (status = 'new' and price_kobo is null);
create policy "super admin manages quote requests" on public.quote_requests
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));
create policy "anyone applies to resell" on public.reseller_applications
  for insert to anon, authenticated
  with check (status = 'new');
create policy "super admin manages reseller applications" on public.reseller_applications
  for all to authenticated
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));
