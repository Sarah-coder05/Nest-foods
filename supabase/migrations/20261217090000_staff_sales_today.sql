-- "Sales by staff · Today" on the super admin Staff page, and each sales
-- person's own till. Days run on Abuja time.
--
-- security invoker: Row Level Security applies, so a super admin gets every
-- staff member and a sales person gets only their own row.

create function public.business_day_start(day date default null) returns timestamptz
language sql stable set search_path = '' as $$
  select (coalesce(day, (now() at time zone 'Africa/Lagos')::date)::timestamp) at time zone 'Africa/Lagos'
$$;

create function public.staff_sales_today()
returns table (
  staff_id uuid,
  sales integer,
  cash_kobo bigint,
  pos_kobo bigint,
  transfer_kobo bigint,
  total_kobo bigint
)
language sql stable security invoker set search_path = '' as $$
  with day as (
    select public.business_day_start() as starts,
           public.business_day_start() + interval '1 day' as ends
  ),
  sales as (
    select o.staff_id, count(*)::integer as n
    from public.orders o, day
    where o.created_at >= day.starts and o.created_at < day.ends
      and o.voided_at is null and o.status <> 'cancelled'
      and o.staff_id is not null
    group by o.staff_id
  ),
  -- Money is counted by who took it, so it matches each person's till.
  takings as (
    select p.received_by as staff_id,
           sum(p.amount_kobo) filter (where p.method = 'cash') as cash,
           sum(p.amount_kobo) filter (where p.method = 'pos_card') as pos,
           sum(p.amount_kobo) filter (where p.method in ('bank_transfer', 'transfer_with_proof')) as transfer,
           sum(p.amount_kobo) as total
    from public.payments p
    join public.orders o on o.id = p.order_id, day
    where p.received_at >= day.starts and p.received_at < day.ends
      and o.voided_at is null
      and p.received_by is not null
    group by p.received_by
  )
  select s.id,
         coalesce(sa.n, 0),
         coalesce(t.cash, 0)::bigint,
         coalesce(t.pos, 0)::bigint,
         coalesce(t.transfer, 0)::bigint,
         coalesce(t.total, 0)::bigint
  from public.staff s
  left join sales sa on sa.staff_id = s.id
  left join takings t on t.staff_id = s.id
$$;

revoke execute on function public.staff_sales_today() from public, anon;
grant execute on function public.staff_sales_today() to authenticated, service_role;
