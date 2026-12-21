-- Opening stock: the shop count Sarah Moses sent on 21 Dec 2026.
-- Recorded in the stock ledger as adjustments, so it shows in stock history.
-- 5L kegs were not in the count, so they start at 0.
with count (slug, qty) as (
  values
    ('palm-oil-1l', 25),
    ('palm-oil-2l', 24),
    ('palm-oil-3l', 29),
    ('palm-oil-4l', 10),
    ('palm-oil-4l-keg', 18),
    ('palm-oil-5l', 8),
    ('palm-oil-25l-with-keg', 3)   -- sealed 25L kegs
)
insert into public.stock_movements (item_kind, product_id, quantity, type, reason, created_by)
select 'product', p.id, count.qty, 'adjustment', 'Opening stock count, 21 Dec 2026',
       (select s.id from public.staff s where s.login_email = 'ikesarah5@gmail.com')
from count join public.products p on p.slug = count.slug;
