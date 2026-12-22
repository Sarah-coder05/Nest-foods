-- Online orders from the website.
--
-- A customer places an order without an account; it waits as "received" with
-- its stock set aside. They pay by bank transfer and upload a screenshot. An
-- owner checks the bank, confirms the payment, and moves the order along, or
-- passes it to a sales person to handle. Pay on delivery is switched off.

-- ───────────────────────── Orders: new columns ─────────────────────────

alter table public.orders
  -- Secret link the customer gets for their order page (status, bank details,
  -- payment screenshot). Order numbers are guessable; this is not.
  add column access_token uuid not null default gen_random_uuid(),
  -- How an online customer said they will pay.
  add column payment_choice public.payment_method,
  -- Payment screenshot in the private transfer-proofs storage bucket.
  add column transfer_proof_path text,
  add column transfer_proof_at timestamptz;
create unique index orders_access_token_idx on public.orders (access_token);
create index orders_online_status_idx on public.orders (status, created_at desc) where channel = 'online';

update public.site_settings set pay_on_delivery_enabled = false;

-- ───────────────────────── Who sees which orders ─────────────────────────

-- Online orders are for the owners. A sales person sees an online order only
-- once an owner passes it to them (staff_id), like the sales they record.
drop policy "read orders" on public.orders;
create policy "read orders" on public.orders
  for select to authenticated
  using (
    (select public.is_super_admin())
    or ((select public.is_staff()) and staff_id = (select auth.uid()))
    or customer_id in (select id from public.customers where auth_user_id = (select auth.uid()))
  );

-- ───────────────────────── Pricing one order line ─────────────────────────

-- The single place an order line is priced, used by shop sales and online
-- orders: retail price for a size, tier price for a package, minimum orders.
create function public.price_order_line(
  p_kind text, p_id uuid, p_qty integer,
  out o_name text, out o_unit_price bigint, out o_units integer,
  out o_product_id uuid, out o_source_id uuid
)
language plpgsql stable set search_path = '' as $$
declare
  v_min integer;
  v_plural text;
  v_per integer;
begin
  if p_qty is null or p_qty < 1 or p_qty > 10000 then
    raise exception 'Check the quantities.';
  end if;

  if p_kind = 'product' then
    select p.name, p.retail_price_kobo, p.id, coalesce(p.stock_from_product_id, p.id)
      into o_name, o_unit_price, o_product_id, o_source_id
    from public.products p where p.id = p_id and p.active;
    if o_name is null then
      raise exception 'One of the items is no longer on sale. Refresh the page.';
    end if;
    o_units := p_qty;

  elsif p_kind = 'package' then
    select pk.name, pk.minimum_order, pk.unit_plural, pk.units_per_package,
           p.id, coalesce(p.stock_from_product_id, p.id)
      into o_name, v_min, v_plural, v_per, o_product_id, o_source_id
    from public.packages pk join public.products p on p.id = pk.product_id
    where pk.id = p_id and pk.active and p.active;
    if o_name is null then
      raise exception 'One of the items is no longer on sale. Refresh the page.';
    end if;
    if p_qty < v_min then
      raise exception 'Minimum order for % is % %. Add % more.', o_name, v_min, v_plural, v_min - p_qty;
    end if;
    -- Highest tier the quantity reaches.
    select t.price_kobo into o_unit_price
    from public.package_tiers t
    where t.package_id = p_id and t.min_quantity <= p_qty
    order by t.min_quantity desc limit 1;
    if o_unit_price is null then
      raise exception 'No price is set for %. Ask a super admin.', o_name;
    end if;
    o_units := v_per * p_qty;

  else
    raise exception 'One of the items is not valid. Refresh the page and try again.';
  end if;
end $$;
revoke execute on function public.price_order_line(text, uuid, integer) from public, anon, authenticated;

-- Shop sales now price their lines with the shared function (same behaviour).
create or replace function public.record_shop_sale(
  p_lines jsonb,
  p_payment_method public.payment_method,
  p_customer_name text default '',
  p_customer_phone text default '',
  p_client_ref uuid default null
)
returns table (order_id uuid, order_number text, total_kobo bigint)
language plpgsql security definer set search_path = '' as $$
declare
  v_staff_id uuid;
  v_order_id uuid;
  v_number text;
  v_total bigint := 0;
  v_line jsonb;
  v_kind text;
  v_id uuid;
  v_qty integer;
  v_name text;
  v_unit_price bigint;
  v_units integer;
  v_product_id uuid;
  v_source_id uuid;
  v_item_id uuid;
  v_cost bigint;
  v_short record;
begin
  select s.id into v_staff_id from public.staff s where s.id = auth.uid() and s.active;
  if v_staff_id is null then
    raise exception 'Sign in again to record sales.' using errcode = '42501';
  end if;

  if p_client_ref is not null then
    return query
      select o.id, o.number, o.total_kobo from public.orders o
      where o.client_ref = p_client_ref and o.staff_id = v_staff_id;
    if found then return; end if;
  end if;

  if p_payment_method not in ('cash', 'pos_card', 'bank_transfer') then
    raise exception 'Choose how the customer paid.';
  end if;
  if jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'Add at least one item.';
  end if;
  if jsonb_array_length(p_lines) > 50 then
    raise exception 'Too many items in one sale.';
  end if;
  if coalesce(p_customer_phone, '') <> '' and p_customer_phone !~ '^234[0-9]{10}$' then
    raise exception 'Check the customer''s phone number.';
  end if;

  insert into public.orders (
    channel, customer_name, customer_phone, fulfilment,
    subtotal_kobo, total_kobo, status, staff_id, released_at, client_ref
  ) values (
    'shop', left(trim(coalesce(p_customer_name, '')), 100), coalesce(p_customer_phone, ''), 'pickup',
    0, 0, 'completed', v_staff_id, now(), p_client_ref
  )
  returning id, number into v_order_id, v_number;

  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_kind := v_line->>'kind';
    begin
      v_id := (v_line->>'id')::uuid;
      v_qty := (v_line->>'quantity')::integer;
    exception when others then
      raise exception 'One of the items is not valid. Refresh the page and try again.';
    end;

    select * into v_name, v_unit_price, v_units, v_product_id, v_source_id
    from public.price_order_line(v_kind, v_id, v_qty);

    -- Lock the stock source so two phones cannot sell the same last item.
    perform 1 from public.products where id = v_source_id for update;

    insert into public.order_items (order_id, kind, product_id, package_id, name, quantity, unit_price_kobo, line_total_kobo)
    values (
      v_order_id, v_kind,
      case when v_kind = 'product' then v_id end,
      case when v_kind = 'package' then v_id end,
      v_name, v_qty, v_unit_price, v_unit_price * v_qty
    )
    returning id into v_item_id;

    select c.cost_price_kobo into v_cost from public.product_costs c where c.product_id = v_product_id;
    if v_cost is not null then
      insert into public.order_item_costs (order_item_id, unit_cost_kobo)
      values (v_item_id, v_cost * (v_units / v_qty));
    end if;

    insert into public.stock_movements (item_kind, product_id, quantity, type, order_id, created_by)
    values ('product', v_source_id, -v_units, 'sale', v_order_id, v_staff_id);

    v_total := v_total + v_unit_price * v_qty;
    v_cost := null;
  end loop;

  select p.name, s.on_hand - s.reserved as left_over into v_short
  from public.product_stock() s join public.products p on p.id = s.product_id
  where s.product_id in (
    select m.product_id from public.stock_movements m where m.order_id = v_order_id
  )
  and s.on_hand - s.reserved < 0
  limit 1;
  if v_short is not null then
    raise exception 'Not enough % in stock.', v_short.name;
  end if;

  update public.orders set subtotal_kobo = v_total, total_kobo = v_total where id = v_order_id;

  insert into public.payments (order_id, method, amount_kobo, received_by)
  values (v_order_id, p_payment_method, v_total, v_staff_id);

  insert into public.order_status_history (order_id, status, changed_by, note)
  values (v_order_id, 'completed', v_staff_id, 'Shop sale');

  return query select v_order_id, v_number, v_total;
end $$;

-- ───────────────────────── Placing an online order ─────────────────────────

create function public.place_online_order(
  p_lines jsonb,                       -- [{"kind": "product"|"package", "id": uuid, "quantity": int}]
  p_customer_name text,
  p_customer_phone text,               -- 234XXXXXXXXXX
  p_fulfilment public.fulfilment_method,
  p_delivery_area_id uuid default null,
  p_delivery_address text default '',
  p_note text default '',
  p_client_ref uuid default null
)
returns table (order_number text, access_token uuid, total_kobo bigint)
language plpgsql security definer set search_path = '' as $$
declare
  v_account text;
  v_name text;
  v_address text;
  v_area uuid;
  v_fee bigint;
  v_customer_id uuid;
  v_order_id uuid;
  v_number text;
  v_token uuid;
  v_subtotal bigint := 0;
  v_sources uuid[] := '{}';
  v_line jsonb;
  v_kind text;
  v_id uuid;
  v_qty integer;
  v_item_name text;
  v_unit_price bigint;
  v_units integer;
  v_product_id uuid;
  v_source_id uuid;
  v_item_id uuid;
  v_cost bigint;
  v_short text;
begin
  -- Same order sent twice on a slow connection: hand back the first one.
  if p_client_ref is not null then
    return query
      select o.number, o.access_token, o.total_kobo from public.orders o
      where o.client_ref = p_client_ref and o.channel = 'online';
    if found then return; end if;
  end if;

  -- Customers pay by transfer, so the shop's account must be set up first.
  select s.bank_account_number into v_account from public.site_settings s;
  if coalesce(v_account, '') = '' then
    raise exception 'Online orders are not open yet. Please order on WhatsApp.';
  end if;

  v_name := left(trim(regexp_replace(coalesce(p_customer_name, ''), '\s+', ' ', 'g')), 100);
  if length(v_name) < 2 then
    raise exception 'Enter your name.';
  end if;
  if coalesce(p_customer_phone, '') !~ '^234[0-9]{10}$' then
    raise exception 'Enter your phone number, for example 0803 123 4567.';
  end if;
  if jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'Your cart is empty.';
  end if;
  if jsonb_array_length(p_lines) > 50 then
    raise exception 'Too many items in one order.';
  end if;

  -- Unpaid orders hold stock, so limit them: nobody can tie up the shelf.
  if (select count(*) from public.orders o
      where o.channel = 'online' and o.customer_phone = p_customer_phone
        and o.status = 'received' and o.voided_at is null) >= 3 then
    raise exception 'You already have orders waiting for payment. Pay for those first, or message us on WhatsApp.';
  end if;
  if (select count(*) from public.orders o
      where o.channel = 'online' and o.created_at > now() - interval '1 hour') >= 30 then
    raise exception 'We are receiving a lot of orders right now. Try again in a few minutes, or order on WhatsApp.';
  end if;

  if p_fulfilment = 'delivery' then
    select a.id, a.fee_kobo into v_area, v_fee
    from public.delivery_areas a where a.id = p_delivery_area_id and a.active;
    if v_area is null then
      raise exception 'Choose your delivery area.';
    end if;
    v_address := left(trim(coalesce(p_delivery_address, '')), 300);
    if length(v_address) < 5 then
      raise exception 'Enter your delivery address.';
    end if;
  elsif p_fulfilment = 'pickup' then
    v_fee := 0;
  else
    raise exception 'Choose delivery or pickup.';
  end if;

  -- Remember the customer by phone (for the owners' customer list).
  insert into public.customers (name, phone) values (v_name, p_customer_phone)
  on conflict (phone) do nothing;
  select c.id into v_customer_id from public.customers c where c.phone = p_customer_phone;

  insert into public.orders (
    channel, customer_id, customer_name, customer_phone, fulfilment,
    delivery_area_id, delivery_address, subtotal_kobo, delivery_fee_kobo, total_kobo,
    status, payment_choice, note, client_ref
  ) values (
    'online', v_customer_id, v_name, p_customer_phone, p_fulfilment,
    v_area, v_address, 0, v_fee, v_fee,
    'received', 'transfer_with_proof', nullif(left(trim(coalesce(p_note, '')), 500), ''), p_client_ref
  )
  returning id, number, orders.access_token into v_order_id, v_number, v_token;

  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_kind := v_line->>'kind';
    begin
      v_id := (v_line->>'id')::uuid;
      v_qty := (v_line->>'quantity')::integer;
    exception when others then
      raise exception 'One of the items is not valid. Refresh the page and try again.';
    end;

    select * into v_item_name, v_unit_price, v_units, v_product_id, v_source_id
    from public.price_order_line(v_kind, v_id, v_qty);

    -- Lock the stock source so two buyers cannot take the same last item.
    perform 1 from public.products where id = v_source_id for update;
    v_sources := array_append(v_sources, v_source_id);

    insert into public.order_items (order_id, kind, product_id, package_id, name, quantity, unit_price_kobo, line_total_kobo)
    values (
      v_order_id, v_kind,
      case when v_kind = 'product' then v_id end,
      case when v_kind = 'package' then v_id end,
      v_item_name, v_qty, v_unit_price, v_unit_price * v_qty
    )
    returning id into v_item_id;

    select c.cost_price_kobo into v_cost from public.product_costs c where c.product_id = v_product_id;
    if v_cost is not null then
      insert into public.order_item_costs (order_item_id, unit_cost_kobo)
      values (v_item_id, v_cost * (v_units / v_qty));
    end if;

    v_subtotal := v_subtotal + v_unit_price * v_qty;
    v_cost := null;
  end loop;

  -- This order's items are now set aside; refuse it if that is more than we have.
  select p.name into v_short
  from public.product_stock() s join public.products p on p.id = s.product_id
  where s.product_id = any(v_sources) and s.on_hand - s.reserved < 0
  limit 1;
  if v_short is not null then
    raise exception 'Sorry, we do not have enough % right now. Lower the quantity, or message us on WhatsApp.',
      replace(v_short, 'Pure palm oil, ', '');
  end if;

  update public.orders
  set subtotal_kobo = v_subtotal, total_kobo = v_subtotal + v_fee
  where id = v_order_id;

  insert into public.order_status_history (order_id, status, note)
  values (v_order_id, 'received', 'Placed online');

  return query select v_number, v_token, v_subtotal + v_fee;
end $$;
revoke execute on function public.place_online_order(jsonb, text, text, public.fulfilment_method, uuid, text, text, uuid) from public;
grant execute on function public.place_online_order(jsonb, text, text, public.fulfilment_method, uuid, text, text, uuid) to anon, authenticated;

-- ───────────────────────── Handling an online order ─────────────────────────

-- Owner checked the bank: record the payment and confirm the order.
create function public.confirm_order_payment(p_order_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_order record;
begin
  if not public.is_super_admin() then
    raise exception 'Only an owner can confirm payments.' using errcode = '42501';
  end if;
  select o.* into v_order from public.orders o where o.id = p_order_id for update;
  if v_order.id is null or v_order.channel <> 'online' then
    raise exception 'Order not found.';
  end if;
  if v_order.voided_at is not null or v_order.status <> 'received' then
    raise exception 'This order is no longer waiting for payment.';
  end if;
  if exists (select 1 from public.payments p where p.order_id = p_order_id) then
    raise exception 'This payment is already recorded.';
  end if;

  insert into public.payments (order_id, method, amount_kobo, proof_url, received_by)
  values (p_order_id, coalesce(v_order.payment_choice, 'transfer_with_proof'), v_order.total_kobo, v_order.transfer_proof_path, v_me);
  update public.orders set status = 'confirmed' where id = p_order_id;
  insert into public.order_status_history (order_id, status, changed_by, note)
  values (p_order_id, 'confirmed', v_me, 'Payment received');
end $$;
revoke execute on function public.confirm_order_payment(uuid) from public, anon;
grant execute on function public.confirm_order_payment(uuid) to authenticated;

-- Move an order to its next step, or cancel it (owners only, before it leaves).
-- The owners, or the sales person it was passed to, can move it along.
-- Stock is taken off the shelf when a delivery goes out or a pickup is collected.
create function public.update_order_status(
  p_order_id uuid,
  p_status public.order_status,
  p_note text default ''
)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid;
  v_super boolean := public.is_super_admin();
  v_order record;
  v_steps public.order_status[];
  v_from integer;
  v_to integer;
  v_note text := nullif(left(trim(coalesce(p_note, '')), 300), '');
begin
  select s.id into v_me from public.staff s where s.id = auth.uid() and s.active;
  if v_me is null then
    raise exception 'Sign in again.' using errcode = '42501';
  end if;

  select o.* into v_order from public.orders o where o.id = p_order_id for update;
  if v_order.id is null or not (v_super or v_order.staff_id = v_me) then
    raise exception 'Order not found.';
  end if;
  if v_order.voided_at is not null or v_order.status in ('completed', 'cancelled') then
    raise exception 'This order is already closed.';
  end if;

  if p_status = 'cancelled' then
    if not v_super then
      raise exception 'Only an owner can cancel an order.' using errcode = '42501';
    end if;
    if v_order.released_at is not null then
      raise exception 'The goods have already left the shop, so this order cannot be cancelled.';
    end if;
    if v_note is null then
      raise exception 'Say why the order is cancelled.';
    end if;
    if exists (select 1 from public.payments p where p.order_id = p_order_id) then
      v_note := v_note || ' (payment was received: refund the customer)';
    end if;
  else
    v_steps := array['received', 'confirmed', 'packed',
      case when v_order.fulfilment = 'delivery' then 'out_for_delivery' else 'ready_for_pickup' end,
      'completed']::public.order_status[];
    v_from := array_position(v_steps, v_order.status);
    v_to := array_position(v_steps, p_status);
    if v_to is null or v_from is null or v_to <= v_from then
      raise exception 'That step does not fit this order.';
    end if;
    if v_order.channel = 'online' and not exists (select 1 from public.payments p where p.order_id = p_order_id) then
      raise exception 'Confirm the payment first.';
    end if;
  end if;

  -- Goods leave the shop: take them off the stock (they were set aside until now).
  if v_order.released_at is null and p_status in ('out_for_delivery', 'completed') then
    insert into public.stock_movements (item_kind, product_id, quantity, type, order_id, created_by)
    select 'product', coalesce(p.stock_from_product_id, p.id),
           -sum(oi.quantity * coalesce(pk.units_per_package, 1))::integer, 'sale', p_order_id, v_me
    from public.order_items oi
    left join public.packages pk on pk.id = oi.package_id
    join public.products p on p.id = coalesce(oi.product_id, pk.product_id)
    where oi.order_id = p_order_id
    group by coalesce(p.stock_from_product_id, p.id);
    update public.orders set released_at = now() where id = p_order_id;
  end if;

  update public.orders set status = p_status where id = p_order_id;
  insert into public.order_status_history (order_id, status, changed_by, note)
  values (p_order_id, p_status, v_me, v_note);
end $$;
revoke execute on function public.update_order_status(uuid, public.order_status, text) from public, anon;
grant execute on function public.update_order_status(uuid, public.order_status, text) to authenticated;

-- Owners pass an order to a sales person to handle (or take it back: null).
create function public.assign_order(p_order_id uuid, p_staff_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_order record;
  v_name text;
begin
  if not public.is_super_admin() then
    raise exception 'Only an owner can pass orders on.' using errcode = '42501';
  end if;
  select o.* into v_order from public.orders o where o.id = p_order_id for update;
  if v_order.id is null or v_order.channel <> 'online' then
    raise exception 'Order not found.';
  end if;
  if p_staff_id is not null then
    select s.name into v_name from public.staff s where s.id = p_staff_id and s.active;
    if v_name is null then
      raise exception 'That staff member cannot sign in.';
    end if;
  end if;

  update public.orders set staff_id = p_staff_id where id = p_order_id;
  insert into public.order_status_history (order_id, status, changed_by, note)
  values (p_order_id, v_order.status, auth.uid(),
          case when p_staff_id is null then 'Taken back by the owners' else 'Passed to ' || v_name end);
end $$;
revoke execute on function public.assign_order(uuid, uuid) from public, anon;
grant execute on function public.assign_order(uuid, uuid) to authenticated;

grant execute on function
  public.place_online_order(jsonb, text, text, public.fulfilment_method, uuid, text, text, uuid),
  public.confirm_order_payment(uuid),
  public.update_order_status(uuid, public.order_status, text),
  public.assign_order(uuid, uuid)
to service_role;

-- ───────────────────────── Payment screenshots ─────────────────────────

-- Private bucket. Only the server (secret key) uploads and makes short-lived
-- links for the owners; there are no public or signed-in policies on it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('transfer-proofs', 'transfer-proofs', false, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
