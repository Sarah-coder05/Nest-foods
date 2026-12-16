-- This project does not grant table access to the API roles automatically,
-- so every grant is explicit. Row Level Security still filters every row;
-- these grants only open the door for the policies to decide.

-- Public (signed out): read the catalogue, send the website forms.
grant select on
  public.products, public.packages, public.package_tiers,
  public.delivery_areas, public.site_settings
to anon;
grant insert on public.quote_requests, public.reseller_applications to anon;
grant usage on sequence public.quote_number_seq to anon;

-- Signed in (staff and customers with accounts): RLS policies decide.
grant select, insert, update on all tables in schema public to authenticated;
-- Configuration rows that may be removed. Business history tables also have
-- triggers that refuse deletes, so they get no delete grant at all.
grant delete on
  public.package_tiers, public.product_packaging, public.customer_addresses
to authenticated;
grant usage on all sequences in schema public to authenticated;
