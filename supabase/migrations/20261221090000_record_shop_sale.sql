-- Recording a sale at the shop counter, in one transaction.
--
-- The phone sends only what was sold (item ids and quantities) and how the
-- customer paid. Prices, wholesale minimums and stock are all worked out here,
-- so a tampered request cannot change a price or sell stock that isn't there.

-- A random id the phone makes for each sale. If a slow connection makes it
-- send the same sale twice, the second call returns the first sale instead of
-- recording it again.
alter table public.orders add column client_ref uuid unique;

create function public.record_shop_sale(
  p_lines jsonb,                      -- [{"kind": "product"|"package", "id": uuid, "quantity": int}]
  p_payment_method public.payment_method,
  p_customer_name text default '',
  p_customer_phone text default '',   -- '' or 234XXXXXXXXXX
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
  v_min integer;
  v_unit_plural text;
  v_item_id uuid;
  v_cost bigint;
  v_short record;
begin
  select s.id into v_staff_id from public.staff s where s.id = auth.uid() and s.active;
  if v_staff_id is null then
    raise exception 'Sign in again to record sales.' using errcode = '42501';
  end if;

  -- Same sale sent twice: hand back the first one.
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
    if v_qty is null or v_qty < 1 or v_qty > 10000 then
      raise exception 'Check the quantities.';
    end if;

    if v_kind = 'product' then
      select p.name, p.retail_price_kobo, p.id, coalesce(p.stock_from_product_id, p.id)
        into v_name, v_unit_price, v_product_id, v_source_id
      from public.products p where p.id = v_id and p.active;
      if v_name is null then
        raise exception 'One of the items is no longer on sale. Refresh the page.';
      end if;
      v_units := v_qty;

    elsif v_kind = 'package' then
      select pk.name, pk.minimum_order, pk.unit_plural, pk.units_per_package,
             p.id, coalesce(p.stock_from_product_id, p.id)
        into v_name, v_min, v_unit_plural, v_units, v_product_id, v_source_id
      from public.packages pk join public.products p on p.id = pk.product_id
      where pk.id = v_id and pk.active and p.active;
      if v_name is null then
        raise exception 'One of the items is no longer on sale. Refresh the page.';
      end if;
      if v_qty < v_min then
        raise exception 'Minimum order for % is % %. Add % more.', v_name, v_min, v_unit_plural, v_min - v_qty;
      end if;
      -- Highest tier the quantity reaches.
      select t.price_kobo into v_unit_price
      from public.package_tiers t
      where t.package_id = v_id and t.min_quantity <= v_qty
      order by t.min_quantity desc limit 1;
      if v_unit_price is null then
        raise exception 'No price is set for %. Ask a super admin.', v_name;
      end if;
      v_units := v_units * v_qty;

    else
      raise exception 'One of the items is not valid. Refresh the page and try again.';
    end if;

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

    -- Cost of goods at the time of sale, for profit (super admin only).
    select c.cost_price_kobo into v_cost from public.product_costs c where c.product_id = v_product_id;
    if v_cost is not null then
      insert into public.order_item_costs (order_item_id, unit_cost_kobo)
      values (v_item_id, v_cost * (v_units / v_qty));
    end if;

    insert into public.stock_movements (item_kind, product_id, quantity, type, order_id, created_by)
    values ('product', v_source_id, -v_units, 'sale', v_order_id, v_staff_id);

    v_total := v_total + v_unit_price * v_qty;
    v_name := null; v_unit_price := null; v_cost := null;
  end loop;

  -- Refuse the whole sale if anything would go below zero.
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

revoke execute on function public.record_shop_sale(jsonb, public.payment_method, text, text, uuid) from public, anon;
grant execute on function public.record_shop_sale(jsonb, public.payment_method, text, text, uuid) to authenticated;
