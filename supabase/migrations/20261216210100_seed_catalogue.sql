-- Nest Food: real catalogue from the price list (Dec 2026).
-- Cost prices and opening stock are NOT seeded: the owners enter those.
-- Everything here is editable later from the admin dashboard.

insert into public.site_settings (
  business_name, tagline, shop_address, phone, email,
  whatsapp_number, whatsapp_message, pay_on_delivery_enabled
) values (
  'Nest Food',
  'Pure palm oil, repackaged with care in Abuja.',
  'Shop C20, Theresa Ibas Shopping Complex, Navy Estate Phase 1, Karshi, Abuja',
  '0813 488 7765',
  'richnestfoods@gmail.com',
  '2348134887765',
  'Hello Nest Food, I would like to order palm oil.',
  true
);

-- Prices in kobo (₦1 = 100 kobo).
insert into public.products
  (slug, name, size_litres, container, photo_url, retail_price_kobo, wholesale_price_kobo, min_stock_level, featured, sort_order)
values
  ('palm-oil-1l',     'Pure palm oil, 1L',     1, 'bottle', '/products/1l.jpg',  300000,  265000, 50, true,  1),
  ('palm-oil-2l',     'Pure palm oil, 2L',     2, 'bottle', '/products/2l.jpg',  590000,  525000, 50, true,  2),
  ('palm-oil-3l',     'Pure palm oil, 3L',     3, 'bottle', '/products/3l.jpg',  870000,  770000, 30, true,  3),
  ('palm-oil-4l',     'Pure palm oil, 4L',     4, 'bottle', '/products/4l.jpg', 1140000, 1010000, 24, false, 4),
  ('palm-oil-4l-keg', 'Pure palm oil, 4L keg', 4, 'keg',    null,               1290000, 1160000, 12, false, 5),
  ('palm-oil-5l',     'Pure palm oil, 5L',     5, 'bottle', '/products/5l.jpg', 1400000, 1240000, 12, false, 6),
  ('palm-oil-5l-keg', 'Pure palm oil, 5L keg', 5, 'keg',    null,               1400000, 1240000, 12, false, 7),
  ('palm-oil-25l-with-keg', 'Pure palm oil, 25L with our keg', 25, 'jerrycan', null, 5500000, 5250000, 5, true, 8);

-- 25L into the customer's own keg is poured from a sealed jerrycan, so it
-- sells from the "25L with our keg" stock.
insert into public.products
  (slug, name, size_litres, container, photo_url, retail_price_kobo, wholesale_price_kobo, stock_from_product_id, min_stock_level, featured, sort_order)
select 'palm-oil-25l-own-keg', 'Pure palm oil, 25L into your own keg', 25, 'refill', null, 5000000, 4750000, p.id, 0, false, 9
from public.products p where p.slug = 'palm-oil-25l-with-keg';

-- Wholesale deals (unbranded). One price per size, as on the price list.
with pk (slug, name, contents, product_slug, units, singular, plural, min_order, price, sort_order) as (
  values
    ('1l-dozen',     '1L dozen',              '12 × 1L bottles',                  'palm-oil-1l',      12, 'dozen', 'dozen', 3,  3180000, 1),
    ('2l-dozen',     '2L dozen',              '12 × 2L bottles',                  'palm-oil-2l',      12, 'dozen', 'dozen', 3,  6300000, 2),
    ('3l-dozen',     '3L dozen',              '12 × 3L bottles',                  'palm-oil-3l',      12, 'dozen', 'dozen', 2,  9240000, 3),
    ('4l-dozen',     '4L bottle dozen',       '12 × 4L bottles',                  'palm-oil-4l',      12, 'dozen', 'dozen', 2, 12120000, 4),
    ('4l-keg-dozen', '4L keg dozen',          '12 × 4L kegs',                     'palm-oil-4l-keg',  12, 'dozen', 'dozen', 2, 13920000, 5),
    ('5l-dozen',     '5L bottle dozen',       '12 × 5L bottles',                  'palm-oil-5l',      12, 'dozen', 'dozen', 1, 14880000, 6),
    ('5l-keg-dozen', '5L keg dozen',          '12 × 5L kegs',                     'palm-oil-5l-keg',  12, 'dozen', 'dozen', 1, 14880000, 7),
    ('25l-with-keg', '25L with our keg',      '25L of oil in our keg',            'palm-oil-25l-with-keg', 1, 'keg', 'kegs', 5, 5250000, 8),
    ('25l-own-keg',  '25L into your own keg', '25L of oil, filled into your keg', 'palm-oil-25l-own-keg',  1, 'keg', 'kegs', 5, 4750000, 9)
),
inserted as (
  insert into public.packages
    (slug, name, contents, product_id, units_per_package, unit_singular, unit_plural, minimum_order, sort_order)
  select pk.slug, pk.name, pk.contents, p.id, pk.units, pk.singular, pk.plural, pk.min_order, pk.sort_order
  from pk join public.products p on p.slug = pk.product_slug
  returning id, slug, minimum_order
)
insert into public.package_tiers (package_id, min_quantity, price_kobo)
select i.id, i.minimum_order, pk.price
from inserted i join pk on pk.slug = i.slug;

-- Packaging stock: empties, stickers and caps (the daily sheet counts empties
-- and stickers per size).
insert into public.packaging_items (slug, name, kind, sort_order) values
  ('empty-1l-bottle', 'Empty 1L bottle', 'container', 1),
  ('empty-2l-bottle', 'Empty 2L bottle', 'container', 2),
  ('empty-3l-bottle', 'Empty 3L bottle', 'container', 3),
  ('empty-4l-bottle', 'Empty 4L bottle', 'container', 4),
  ('empty-4l-keg',    'Empty 4L keg',    'container', 5),
  ('empty-5l-bottle', 'Empty 5L bottle', 'container', 6),
  ('empty-5l-keg',    'Empty 5L keg',    'container', 7),
  ('empty-25l-keg',   'Empty 25L keg',   'container', 8),
  ('sticker-1l',      '1L sticker',      'sticker',  11),
  ('sticker-2l',      '2L sticker',      'sticker',  12),
  ('sticker-3l',      '3L sticker',      'sticker',  13),
  ('sticker-4l',      '4L sticker',      'sticker',  14),
  ('sticker-5l',      '5L sticker',      'sticker',  15),
  ('cap',             'Cap',             'cap',      21);

-- What filling one unit uses up.
with links (product_slug, item_slug) as (
  values
    ('palm-oil-1l', 'empty-1l-bottle'), ('palm-oil-1l', 'sticker-1l'), ('palm-oil-1l', 'cap'),
    ('palm-oil-2l', 'empty-2l-bottle'), ('palm-oil-2l', 'sticker-2l'), ('palm-oil-2l', 'cap'),
    ('palm-oil-3l', 'empty-3l-bottle'), ('palm-oil-3l', 'sticker-3l'), ('palm-oil-3l', 'cap'),
    ('palm-oil-4l', 'empty-4l-bottle'), ('palm-oil-4l', 'sticker-4l'), ('palm-oil-4l', 'cap'),
    ('palm-oil-4l-keg', 'empty-4l-keg'), ('palm-oil-4l-keg', 'sticker-4l'),
    ('palm-oil-5l', 'empty-5l-bottle'), ('palm-oil-5l', 'sticker-5l'), ('palm-oil-5l', 'cap'),
    ('palm-oil-5l-keg', 'empty-5l-keg'), ('palm-oil-5l-keg', 'sticker-5l')
)
insert into public.product_packaging (product_id, packaging_item_id)
select p.id, pi.id
from links
join public.products p on p.slug = links.product_slug
join public.packaging_items pi on pi.slug = links.item_slug;

insert into public.expense_categories (name, sort_order) values
  ('Rent', 1),
  ('Transport/logistics', 2),
  ('Salary', 3),
  ('Electricity/fuel', 4),
  ('Packaging', 5),
  ('Marketing', 6),
  ('Data/airtime', 7),
  ('Repairs', 8),
  ('Miscellaneous', 9);
