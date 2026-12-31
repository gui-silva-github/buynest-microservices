-- Listagens paginadas. SECURITY INVOKER: quem decide as linhas visíveis é a RLS do usuário logado.
-- p_search chega como padrão de ILIKE já escapado (lib/http/paging.ts); nunca é concatenado em SQL.

create function public.list_products(
  p_search text, p_status text, p_category text, p_limit integer, p_offset integer
) returns jsonb language sql stable security invoker set search_path = '' as $$
  with filtered as (
    select p.id, p.sku, p.name, p.price, p.category, p.status, p.is_featured, p.created_at
    from public.products p
    where (p_search is null or p.sku ilike p_search or p.name ilike p_search)
      and (p_status is null or p.status = p_status)
      and (p_category is null or p.category = p_category)
  ), page as (
    select * from filtered order by created_at desc, id desc
    limit least(coalesce(p_limit, 10), 100) offset coalesce(p_offset, 0)
  )
  select jsonb_build_object(
    'total', (select count(*) from filtered),
    'items', coalesce((select jsonb_agg(to_jsonb(page) order by created_at desc, id desc) from page), '[]'::jsonb))
$$;

create function public.list_stock(
  p_search text, p_below_minimum boolean, p_limit integer, p_offset integer
) returns jsonb language sql stable security invoker set search_path = '' as $$
  with filtered as (
    select s.id, s.product_id, s.sku, s.product_name, s.quantity_on_hand, s.quantity_reserved,
           s.quantity_available, s.minimum_quantity, s.is_below_minimum, s.updated_at
    from public.stock_items s
    where (p_search is null or s.sku ilike p_search or s.product_name ilike p_search)
      and (p_below_minimum is null or s.is_below_minimum = p_below_minimum)
  ), page as (
    select * from filtered order by product_name, id
    limit least(coalesce(p_limit, 10), 100) offset coalesce(p_offset, 0)
  )
  select jsonb_build_object(
    'total', (select count(*) from filtered),
    'items', coalesce((select jsonb_agg(to_jsonb(page) order by product_name, id) from page), '[]'::jsonb))
$$;

create function public.list_movements(p_product_id uuid, p_limit integer, p_offset integer) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with filtered as (
    select m.id, m.type, m.quantity_delta, m.balance_after, m.reason, m.created_by, m.order_id, m.created_at
    from public.stock_movements m
    join public.stock_items s on s.id = m.stock_item_id
    where s.product_id = p_product_id
  ), page as (
    select * from filtered order by created_at desc, id desc
    limit least(coalesce(p_limit, 10), 100) offset coalesce(p_offset, 0)
  )
  select jsonb_build_object(
    'total', (select count(*) from filtered),
    'items', coalesce((select jsonb_agg(to_jsonb(page) order by created_at desc, id desc) from page), '[]'::jsonb))
$$;

create function public.list_orders(p_search text, p_status text, p_limit integer, p_offset integer) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with filtered as (
    select o.id, o.number, o.customer_name, o.status, o.payment_method, o.total, o.created_at
    from public.orders o
    where (p_search is null or o.number ilike p_search or o.customer_name ilike p_search)
      and (p_status is null or o.status = p_status)
  ), page as (
    select f.*, (select count(*) from public.order_items i where i.order_id = f.id) as items_count
    from (select * from filtered order by created_at desc, id desc
          limit least(coalesce(p_limit, 10), 100) offset coalesce(p_offset, 0)) f
  )
  select jsonb_build_object(
    'total', (select count(*) from filtered),
    'items', coalesce((select jsonb_agg(to_jsonb(page) order by created_at desc, id desc) from page), '[]'::jsonb))
$$;

create function public.list_payments(
  p_search text, p_order_id uuid, p_status text, p_method text, p_limit integer, p_offset integer
) returns jsonb language sql stable security invoker set search_path = '' as $$
  with filtered as (
    select p.id, p.order_id, p.amount, p.method, p.provider, p.status, p.provider_reference,
           p.failure_reason, p.created_at, p.updated_at
    from public.payments p
    where (p_search is null or p.provider_reference ilike p_search)
      and (p_order_id is null or p.order_id = p_order_id)
      and (p_status is null or p.status = p_status)
      and (p_method is null or p.method = p_method)
  ), page as (
    select * from filtered order by created_at desc, id desc
    limit least(coalesce(p_limit, 10), 100) offset coalesce(p_offset, 0)
  )
  select jsonb_build_object(
    'total', (select count(*) from filtered),
    'items', coalesce((select jsonb_agg(to_jsonb(page) order by created_at desc, id desc) from page), '[]'::jsonb))
$$;

create function public.list_users(p_search text, p_limit integer, p_offset integer) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with filtered as (
    select p.id, p.name, p.email, p.role, p.is_active, p.created_at
    from public.profiles p
    where p_search is null or p.name ilike p_search or p.email ilike p_search
  ), page as (
    select * from filtered order by name, id
    limit least(coalesce(p_limit, 10), 100) offset coalesce(p_offset, 0)
  )
  select jsonb_build_object(
    'total', (select count(*) from filtered),
    'items', coalesce((select jsonb_agg(to_jsonb(page) order by name, id) from page), '[]'::jsonb))
$$;

-- ---------- Limite de requisições (memória não serve em serverless) ----------
create table public.rate_limits (
  key text primary key, -- hash: não guarda IP nem id de usuário em claro
  window_start timestamptz not null default now(),
  hits integer not null default 1
);
alter table public.rate_limits enable row level security; -- sem policy: só o servidor

-- true = pode seguir; false = passou do limite na janela atual
create function public.hit_rate_limit(p_key text, p_limit integer, p_window_seconds integer) returns boolean
language sql volatile security definer set search_path = '' as $$
  insert into public.rate_limits as r (key) values (p_key)
  on conflict (key) do update set
    hits = case when r.window_start <= now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start <= now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning r.hits <= p_limit
$$;

-- ---------- Permissões ----------
revoke all on public.rate_limits from anon, authenticated;
grant all on public.rate_limits to service_role;

revoke execute on function
  public.list_products(text, text, text, integer, integer),
  public.list_stock(text, boolean, integer, integer),
  public.list_movements(uuid, integer, integer),
  public.list_orders(text, text, integer, integer),
  public.list_payments(text, uuid, text, text, integer, integer),
  public.list_users(text, integer, integer),
  public.hit_rate_limit(text, integer, integer)
from public, anon, authenticated;

grant execute on function
  public.list_products(text, text, text, integer, integer),
  public.list_stock(text, boolean, integer, integer),
  public.list_movements(uuid, integer, integer),
  public.list_orders(text, text, integer, integer),
  public.list_payments(text, uuid, text, text, integer, integer),
  public.list_users(text, integer, integer)
to authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
