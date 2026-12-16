-- The server's secret key (service_role) bypasses Row Level Security but still
-- needs table privileges, which this project does not grant automatically.
-- It is used only in server code (src/lib/supabase/admin.ts) and scripts.
-- No delete: business history tables refuse deletes anyway.
grant select, insert, update on all tables in schema public to service_role;
grant delete on public.package_tiers, public.product_packaging, public.customer_addresses to service_role;
grant usage on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
