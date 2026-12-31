-- supabase/migrations/0001_init.sql
create schema if not exists app; -- NÃO expor este schema na Data API

-- ---------- Tabelas ----------
create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  name varchar(150) not null check (btrim(name) <> ''),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id),
  name varchar(150) not null check (btrim(name) <> ''),
  email varchar(200) not null unique,
  role text not null check (role in ('Admin','Operator')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.profiles (tenant_id, name, id);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  sku varchar(30) not null check (sku ~ '^[A-Z0-9-]+$'),
  name varchar(150) not null check (btrim(name) <> ''),
  description varchar(1000),
  price numeric(18,2) not null check (price > 0),
  category text not null check (category in ('Electronics','Fashion','Home','Books','Health','Other')),
  is_featured boolean not null default false,
  status text not null default 'Active' check (status in ('Active','Inactive','Blocked')),
  status_reason varchar(500),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  constraint products_tenant_sku_key unique (tenant_id, sku)
);
create index on public.products (tenant_id, created_at desc);

create table public.product_status_history (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  product_id uuid not null references public.products(id) on delete cascade,
  from_status text,
  to_status text not null,
  reason varchar(500),
  changed_by varchar(150),
  changed_at timestamptz not null default clock_timestamp()
);
create index on public.product_status_history (product_id, changed_at desc);

create table public.stock_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  product_id uuid not null unique references public.products(id) on delete cascade,
  sku varchar(30) not null,
  product_name varchar(150) not null,
  quantity_on_hand integer not null default 0,
  quantity_reserved integer not null default 0 check (quantity_reserved >= 0),
  minimum_quantity integer not null default 0 check (minimum_quantity >= 0),
  quantity_available integer generated always as (quantity_on_hand - quantity_reserved) stored,
  is_below_minimum boolean generated always as (quantity_on_hand - quantity_reserved <= minimum_quantity) stored,
  updated_at timestamptz not null default now(),
  check (quantity_on_hand >= quantity_reserved)
);
create index on public.stock_items (tenant_id, product_name);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  stock_item_id uuid not null references public.stock_items(id) on delete cascade,
  type text not null check (type in ('Entry','Exit','Adjustment','Reservation','ReservationRelease','Sale')),
  quantity_delta integer not null,
  balance_after integer not null,
  reason varchar(300),
  created_by varchar(150),
  order_id uuid,
  created_at timestamptz not null default clock_timestamp()
);
create index on public.stock_movements (stock_item_id, created_at desc);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  number varchar(30) not null,
  customer_id uuid not null,
  customer_name varchar(150) not null,
  payment_method text not null check (payment_method in ('CreditCard','Pix')),
  status text not null default 'Pending' check (status in ('Pending','Confirmed','Cancelled')),
  total numeric(18,2) not null check (total > 0),
  cancel_reason varchar(500),
  idempotency_key varchar(100),
  request_fingerprint text,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  constraint orders_tenant_idempotency_key unique (tenant_id, idempotency_key)
);
create index on public.orders (tenant_id, created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null, -- sem FK: o pedido guarda a foto do produto, mesmo que ele seja excluído
  sku varchar(30) not null,
  product_name varchar(150) not null,
  unit_price numeric(18,2) not null,
  quantity integer not null check (quantity between 1 and 999),
  subtotal numeric(18,2) generated always as (unit_price * quantity) stored
);
create index on public.order_items (order_id);

create table public.stock_reservations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  stock_item_id uuid not null references public.stock_items(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  status text not null default 'Pending' check (status in ('Pending','Confirmed','Released')),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  unique (order_id, stock_item_id)
);

create table public.order_timeline (
  id bigint generated always as identity primary key,
  tenant_id uuid not null references public.tenants(id),
  order_id uuid not null references public.orders(id) on delete cascade,
  step text not null check (step in ('OrderPlaced','StockReserved','StockReservationFailed','PaymentRequested',
    'PaymentApproved','PaymentRejected','StockConfirmed','StockReleased','OrderConfirmed','OrderCancelled')),
  detail varchar(500),
  occurred_at timestamptz not null default clock_timestamp(),
  unique (order_id, step)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  amount numeric(18,2) not null check (amount > 0),
  method text not null check (method in ('CreditCard','Pix')),
  provider text not null check (provider in ('Fake','Stripe')),
  status text not null default 'Pending' check (status in ('Pending','Approved','Rejected')),
  provider_reference varchar(100),
  failure_reason varchar(500),
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
create index on public.payments (tenant_id, created_at desc);
create index on public.payments (status, created_at);
create index on public.payments (provider_reference);

create table public.processed_webhooks (
  event_id text primary key,
  payment_id uuid not null references public.payments(id) on delete cascade,
  processed_at timestamptz not null default now()
);

-- ---------- Quem é o usuário atual (lido do banco: desativar ou trocar o perfil vale na hora) ----------
create function app.current_tenant_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.tenant_id from public.profiles p where p.id = auth.uid() and p.is_active
$$;

create function app.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_active and p.role = 'Admin')
$$;

-- Erro de negócio: o Route Handler lê DETAIL (code) e HINT (status HTTP)
create function app.fail(p_status integer, p_code text, p_message text) returns void
language plpgsql set search_path = '' as $$
begin
  raise exception using errcode = 'P0001', message = p_message, detail = p_code, hint = p_status::text;
end $$;

create function app.require_user(p_admin boolean default false) returns public.profiles
language plpgsql stable security definer set search_path = '' as $$
declare v public.profiles;
begin
  select * into v from public.profiles p where p.id = auth.uid() and p.is_active;
  if not found then perform app.fail(401, 'unauthorized', 'Sessão expirada ou credenciais inválidas.'); end if;
  if p_admin and v.role <> 'Admin' then
    perform app.fail(403, 'forbidden', 'Você não tem permissão para esta ação.');
  end if;
  return v;
end $$;

-- ---------- RLS: só leitura. Toda escrita passa pelas funções abaixo ----------
alter table public.tenants enable row level security;
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_status_history enable row level security;
alter table public.stock_items enable row level security;
alter table public.stock_movements enable row level security;
alter table public.stock_reservations enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_timeline enable row level security;
alter table public.payments enable row level security;
alter table public.processed_webhooks enable row level security; -- sem policy: só o servidor

create policy tenant_read on public.tenants for select to authenticated
  using (id = (select app.current_tenant_id()));
create policy tenant_read on public.profiles for select to authenticated
  using (tenant_id = (select app.current_tenant_id())
         and (id = (select auth.uid()) or (select app.is_admin())));

do $$
declare t text;
begin
  foreach t in array array['products','product_status_history','stock_items','stock_movements',
    'stock_reservations','orders','order_items','order_timeline','payments'] loop
    execute format('create policy tenant_read on public.%I for select to authenticated
      using (tenant_id = (select app.current_tenant_id()))', t);
  end loop;
end $$;

-- ---------- Conta (só o servidor chama, com a secret key) ----------
create function public.register_tenant(p_user_id uuid, p_company text, p_name text, p_email text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_tenant uuid;
begin
  insert into public.tenants (name) values (btrim(p_company)) returning id into v_tenant;
  insert into public.profiles (id, tenant_id, name, email, role)
  values (p_user_id, v_tenant, btrim(p_name), lower(btrim(p_email)), 'Admin');
  return v_tenant;
end $$;

create function public.create_member(p_user_id uuid, p_tenant_id uuid, p_name text, p_email text, p_role text) returns void
language sql security definer set search_path = '' as $$
  insert into public.profiles (id, tenant_id, name, email, role)
  values (p_user_id, p_tenant_id, btrim(p_name), lower(btrim(p_email)), p_role)
$$;

-- ---------- Produtos ----------
create function public.create_product(
  p_sku text, p_name text, p_description text, p_price numeric, p_category text, p_is_featured boolean
) returns uuid language plpgsql security definer set search_path = '' as $$
declare u public.profiles := app.require_user(true); v_id uuid; v_sku text := upper(btrim(p_sku));
begin
  insert into public.products (tenant_id, sku, name, description, price, category, is_featured)
  values (u.tenant_id, v_sku, btrim(p_name), nullif(btrim(p_description), ''), p_price, p_category, p_is_featured)
  returning id into v_id;
  insert into public.product_status_history (tenant_id, product_id, to_status, reason, changed_by)
  values (u.tenant_id, v_id, 'Active', 'Cadastro', u.name);
  insert into public.stock_items (tenant_id, product_id, sku, product_name)
  values (u.tenant_id, v_id, v_sku, btrim(p_name));
  return v_id;
exception when unique_violation then
  perform app.fail(409, 'sku_in_use', format('Já existe um produto com o SKU ''%s''.', v_sku));
end $$;

create function public.update_product(
  p_id uuid, p_name text, p_description text, p_price numeric, p_category text, p_is_featured boolean, p_version integer
) returns void language plpgsql security definer set search_path = '' as $$
declare u public.profiles := app.require_user(true); v public.products;
begin
  select * into v from public.products where id = p_id and tenant_id = u.tenant_id for update;
  if not found then perform app.fail(404, 'not_found', 'Produto não encontrado.'); end if;
  if v.version is distinct from p_version then
    perform app.fail(409, 'concurrency_conflict', 'O produto foi alterado por outra pessoa. Recarregue e tente novamente.');
  end if;
  if v.status = 'Blocked' then
    perform app.fail(422, 'product_blocked', 'Produto bloqueado não pode ser editado. Desbloqueie primeiro.');
  end if;
  update public.products set name = btrim(p_name), description = nullif(btrim(p_description), ''), price = p_price,
    category = p_category, is_featured = p_is_featured, version = version + 1, updated_at = now()
  where id = p_id;
  update public.stock_items set product_name = btrim(p_name) where product_id = p_id;
end $$;

create function public.change_product_status(p_id uuid, p_status text, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare u public.profiles := app.require_user(true); v public.products; v_reason text := nullif(btrim(p_reason), '');
begin
  select * into v from public.products where id = p_id and tenant_id = u.tenant_id for update;
  if not found then perform app.fail(404, 'not_found', 'Produto não encontrado.'); end if;
  if v.status = p_status then perform app.fail(422, 'status_unchanged', 'O produto já está neste status.'); end if;
  if p_status = 'Blocked' and v_reason is null then
    perform app.fail(422, 'block_reason_required', 'Informe o motivo do bloqueio.');
  end if;
  update public.products set status = p_status, status_reason = v_reason, version = version + 1, updated_at = now()
  where id = p_id;
  insert into public.product_status_history (tenant_id, product_id, from_status, to_status, reason, changed_by)
  values (u.tenant_id, p_id, v.status, p_status, v_reason, u.name);
end $$;

create function public.delete_product(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare u public.profiles := app.require_user(true); v_reserved integer;
begin
  perform 1 from public.products where id = p_id and tenant_id = u.tenant_id for update;
  if not found then perform app.fail(404, 'not_found', 'Produto não encontrado.'); end if;
  select quantity_reserved into v_reserved from public.stock_items where product_id = p_id for update;
  if v_reserved > 0 then perform app.fail(422, 'has_reservations', 'Produto com reservas em andamento.'); end if;
  delete from public.products where id = p_id;
end $$;

-- ---------- Estoque ----------
create function public.register_movement(p_product_id uuid, p_type text, p_quantity integer, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare u public.profiles := app.require_user(); s public.stock_items; v_new integer; v_reason text := nullif(btrim(p_reason), '');
begin
  if p_type is null or p_type not in ('Entry','Exit','Adjustment') then
    perform app.fail(422, 'invalid_movement', 'Somente Entrada, Saída ou Ajuste podem ser lançados manualmente.');
  end if;
  if p_quantity is null or p_quantity < 0 or (p_quantity = 0 and p_type <> 'Adjustment') then
    perform app.fail(422, 'invalid_quantity', 'A quantidade deve ser maior que zero.');
  end if;
  select * into s from public.stock_items where product_id = p_product_id and tenant_id = u.tenant_id for update;
  if not found then perform app.fail(404, 'not_found', 'Item de estoque não encontrado.'); end if;
  if p_type = 'Exit' and p_quantity > s.quantity_available then
    perform app.fail(422, 'insufficient_stock', format('Saída maior que o disponível (%s).', s.quantity_available));
  end if;
  if p_type = 'Adjustment' and p_quantity < s.quantity_reserved then
    perform app.fail(422, 'adjust_below_reserved', format('O saldo não pode ficar abaixo do reservado (%s).', s.quantity_reserved));
  end if;
  v_new := case p_type when 'Entry' then s.quantity_on_hand + p_quantity
                       when 'Exit' then s.quantity_on_hand - p_quantity
                       else p_quantity end;
  update public.stock_items set quantity_on_hand = v_new, updated_at = now() where id = s.id;
  insert into public.stock_movements (tenant_id, stock_item_id, type, quantity_delta, balance_after, reason, created_by)
  values (u.tenant_id, s.id, p_type, v_new - s.quantity_on_hand, v_new,
          coalesce(v_reason, case when p_type = 'Adjustment' then 'Ajuste de inventário' end), u.name);
end $$;

create function public.set_minimum_quantity(p_product_id uuid, p_minimum integer) returns void
language plpgsql security definer set search_path = '' as $$
declare u public.profiles := app.require_user(true);
begin
  if p_minimum is null or p_minimum < 0 then
    perform app.fail(422, 'invalid_minimum', 'Estoque mínimo não pode ser negativo.');
  end if;
  update public.stock_items set minimum_quantity = p_minimum, updated_at = now()
  where product_id = p_product_id and tenant_id = u.tenant_id;
  if not found then perform app.fail(404, 'not_found', 'Item de estoque não encontrado.'); end if;
end $$;

-- ---------- Pedidos (só o servidor chama; p_user_id vem da sessão JÁ validada) ----------
create function app.add_step(p_tenant uuid, p_order uuid, p_step text, p_detail text default null) returns void
language sql set search_path = '' as $$
  insert into public.order_timeline (tenant_id, order_id, step, detail)
  values (p_tenant, p_order, p_step, p_detail) on conflict (order_id, step) do nothing
$$;

-- p_items: [{"productId": "uuid", "quantity": 1}]
create function public.place_order(
  p_user_id uuid, p_payment_method text, p_items jsonb, p_provider text, p_idempotency_key text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  u public.profiles; r record; v_id uuid := gen_random_uuid(); v_total numeric(18,2); v_existing public.orders;
  v_fingerprint text; v_short text; v_key text := nullif(btrim(p_idempotency_key), '');
begin
  select * into u from public.profiles where id = p_user_id and is_active;
  if not found then perform app.fail(401, 'unauthorized', 'Sessão expirada ou credenciais inválidas.'); end if;
  if length(v_key) > 100 then
    perform app.fail(422, 'invalid_idempotency_key', 'Idempotency-Key aceita até 100 caracteres.');
  end if;

  -- linhas repetidas do mesmo produto viram uma só
  create temp table if not exists pg_temp.cart (product_id uuid primary key, quantity integer) on commit drop;
  truncate pg_temp.cart;
  insert into pg_temp.cart
  select (i->>'productId')::uuid, sum((i->>'quantity')::integer)::integer
  from jsonb_array_elements(p_items) i group by 1;
  if not exists (select 1 from pg_temp.cart) then
    perform app.fail(422, 'empty_order', 'O pedido precisa de pelo menos um item.');
  end if;
  if exists (select 1 from pg_temp.cart where quantity is null or quantity not between 1 and 999) then
    perform app.fail(422, 'invalid_quantity', 'A quantidade deve ficar entre 1 e 999.');
  end if;

  -- o token do cartão fica fora da impressão digital: ele muda a cada tentativa
  select p_payment_method || '|' || string_agg(product_id || 'x' || quantity, ',' order by product_id)
    into v_fingerprint from pg_temp.cart;
  if v_key is not null then
    -- clique duplo simultâneo: o segundo espera o primeiro terminar e encontra o pedido dele
    perform pg_advisory_xact_lock(hashtextextended(u.tenant_id::text || v_key, 0));
    select * into v_existing from public.orders where tenant_id = u.tenant_id and idempotency_key = v_key;
    if found then
      if v_existing.request_fingerprint <> v_fingerprint then
        perform app.fail(409, 'idempotency_key_reused', 'Esta Idempotency-Key já foi usada em outro pedido.');
      end if;
      return v_existing.id;
    end if;
  end if;

  -- preço e status oficiais, sempre do banco. Travas em ordem de id: evita deadlock
  perform 1 from public.products p join pg_temp.cart c on c.product_id = p.id
  where p.tenant_id = u.tenant_id order by p.id for share of p;
  for r in select c.product_id, p.id, p.name, p.status from pg_temp.cart c
           left join public.products p on p.id = c.product_id and p.tenant_id = u.tenant_id loop
    if r.id is null then perform app.fail(422, 'product_not_found', format('Produto %s não encontrado.', r.product_id)); end if;
    if r.status <> 'Active' then
      perform app.fail(422, 'product_unavailable', format('O produto ''%s'' não está disponível para venda.', r.name));
    end if;
  end loop;

  select sum(p.price * c.quantity) into v_total from pg_temp.cart c join public.products p on p.id = c.product_id;
  insert into public.orders (id, tenant_id, number, customer_id, customer_name, payment_method, total,
                             idempotency_key, request_fingerprint)
  values (v_id, u.tenant_id,
          'PED-' || to_char(now() at time zone 'utc', 'YYMMDD') || '-' || upper(right(replace(v_id::text, '-', ''), 6)),
          u.id, u.name, p_payment_method, v_total, v_key, v_fingerprint);
  insert into public.order_items (tenant_id, order_id, product_id, sku, product_name, unit_price, quantity)
  select u.tenant_id, v_id, p.id, p.sku, p.name, p.price, c.quantity
  from pg_temp.cart c join public.products p on p.id = c.product_id;
  perform app.add_step(u.tenant_id, v_id, 'OrderPlaced', p_payment_method);

  perform 1 from public.stock_items s join pg_temp.cart c on c.product_id = s.product_id
  order by s.product_id for update of s;
  select string_agg(format('%s (disp. %s)', s.product_name, s.quantity_available), ', ' order by s.product_name)
    into v_short from public.stock_items s join pg_temp.cart c on c.product_id = s.product_id
    where s.quantity_available < c.quantity;

  if v_short is not null then -- o pedido fica registrado como cancelado, com o motivo na linha do tempo
    v_short := left('Estoque insuficiente: ' || v_short, 500);
    perform app.add_step(u.tenant_id, v_id, 'StockReservationFailed', v_short);
    update public.orders set status = 'Cancelled', cancel_reason = v_short, updated_at = now() where id = v_id;
    perform app.add_step(u.tenant_id, v_id, 'OrderCancelled', v_short);
    return v_id;
  end if;

  update public.stock_items s set quantity_reserved = s.quantity_reserved + c.quantity, updated_at = now()
  from pg_temp.cart c where c.product_id = s.product_id;
  insert into public.stock_reservations (tenant_id, stock_item_id, order_id, quantity)
  select u.tenant_id, s.id, v_id, c.quantity from pg_temp.cart c join public.stock_items s on s.product_id = c.product_id;
  insert into public.stock_movements (tenant_id, stock_item_id, type, quantity_delta, balance_after, reason, order_id)
  select u.tenant_id, s.id, 'Reservation', 0, s.quantity_on_hand, format('Reserva de %s un.', c.quantity), v_id
  from pg_temp.cart c join public.stock_items s on s.product_id = c.product_id;
  perform app.add_step(u.tenant_id, v_id, 'StockReserved');

  insert into public.payments (tenant_id, order_id, amount, method, provider)
  values (u.tenant_id, v_id, v_total, p_payment_method, p_provider);
  perform app.add_step(u.tenant_id, v_id, 'PaymentRequested', p_payment_method);
  return v_id;
end $$;

-- Única porta para decidir um pagamento. Idempotente: quem chega primeiro decide; o resto só lê o resultado.
create function public.apply_payment_result(
  p_order_id uuid, p_status text, p_reference text default null, p_reason text default null
) returns text language plpgsql security definer set search_path = '' as $$
declare o public.orders; p public.payments; v_reason text := left(coalesce(p_reason, 'Pagamento recusado.'), 500);
begin
  if p_status is null or p_status not in ('Pending','Approved','Rejected') then
    raise exception 'status inválido: %', p_status;
  end if;
  select * into o from public.orders where id = p_order_id for update;
  select * into p from public.payments where order_id = p_order_id for update;
  if p.id is null then return null; end if;
  if p.status <> 'Pending' then return p.status; end if;

  if p_status = 'Pending' then
    update public.payments set provider_reference = coalesce(p_reference, provider_reference), updated_at = now() where id = p.id;
    return 'Pending';
  end if;

  update public.payments set status = p_status, provider_reference = coalesce(p_reference, provider_reference),
    failure_reason = case when p_status = 'Rejected' then v_reason end, updated_at = now() where id = p.id;
  perform 1 from public.stock_items s join public.stock_reservations r on r.stock_item_id = s.id
  where r.order_id = o.id and r.status = 'Pending' order by s.product_id for update of s;

  if p_status = 'Approved' then
    perform app.add_step(o.tenant_id, o.id, 'PaymentApproved');
    update public.stock_items s set quantity_on_hand = s.quantity_on_hand - r.quantity,
      quantity_reserved = s.quantity_reserved - r.quantity, updated_at = now()
    from public.stock_reservations r where r.stock_item_id = s.id and r.order_id = o.id and r.status = 'Pending';
    insert into public.stock_movements (tenant_id, stock_item_id, type, quantity_delta, balance_after, reason, order_id)
    select o.tenant_id, s.id, 'Sale', -r.quantity, s.quantity_on_hand, 'Venda confirmada', o.id
    from public.stock_reservations r join public.stock_items s on s.id = r.stock_item_id
    where r.order_id = o.id and r.status = 'Pending';
    update public.stock_reservations set status = 'Confirmed', closed_at = now() where order_id = o.id and status = 'Pending';
    perform app.add_step(o.tenant_id, o.id, 'StockConfirmed');
    update public.orders set status = 'Confirmed', updated_at = now() where id = o.id;
    perform app.add_step(o.tenant_id, o.id, 'OrderConfirmed');
  else
    perform app.add_step(o.tenant_id, o.id, 'PaymentRejected', v_reason);
    update public.stock_items s set quantity_reserved = s.quantity_reserved - r.quantity, updated_at = now()
    from public.stock_reservations r where r.stock_item_id = s.id and r.order_id = o.id and r.status = 'Pending';
    insert into public.stock_movements (tenant_id, stock_item_id, type, quantity_delta, balance_after, reason, order_id)
    select o.tenant_id, s.id, 'ReservationRelease', 0, s.quantity_on_hand, format('Reserva liberada (%s un.)', r.quantity), o.id
    from public.stock_reservations r join public.stock_items s on s.id = r.stock_item_id
    where r.order_id = o.id and r.status = 'Pending';
    update public.stock_reservations set status = 'Released', closed_at = now() where order_id = o.id and status = 'Pending';
    perform app.add_step(o.tenant_id, o.id, 'StockReleased');
    update public.orders set status = 'Cancelled', cancel_reason = v_reason, updated_at = now() where id = o.id;
    perform app.add_step(o.tenant_id, o.id, 'OrderCancelled', v_reason);
  end if;
  return p_status;
end $$;

-- Pix simulado aprovado após 20 s; pendentes vencem em 30 min.
-- Stripe COM referência fica de fora: antes de recusar, o servidor precisa cancelar no Stripe.
create function public.settle_due_payments(p_order_id uuid default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare r record; n integer := 0;
begin
  for r in select * from public.payments p
           where p.status = 'Pending' and (p_order_id is null or p.order_id = p_order_id)
           order by p.created_at limit 50 loop
    if r.provider = 'Fake' and r.method = 'Pix' and r.provider_reference is not null
       and r.created_at <= now() - interval '20 seconds' then
      perform public.apply_payment_result(r.order_id, 'Approved', r.provider_reference); n := n + 1;
    elsif r.created_at <= now() - interval '30 minutes' and (r.provider = 'Fake' or r.provider_reference is null) then
      perform public.apply_payment_result(r.order_id, 'Rejected', r.provider_reference, 'Pagamento não concluído no prazo.'); n := n + 1;
    end if;
  end loop;
  return n;
end $$;

-- ---------- Permissões: tudo fechado, depois abre só o necessário ----------
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema app from public;

grant usage on schema public to authenticated, service_role;
grant select on public.tenants, public.profiles, public.products, public.product_status_history, public.stock_items,
  public.stock_movements, public.stock_reservations, public.orders, public.order_items, public.order_timeline,
  public.payments to authenticated;
grant all on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant usage on schema app to authenticated;
grant execute on function app.current_tenant_id(), app.is_admin() to authenticated; -- usadas nas policies

grant execute on function
  public.create_product(text, text, text, numeric, text, boolean),
  public.update_product(uuid, text, text, numeric, text, boolean, integer),
  public.change_product_status(uuid, text, text),
  public.delete_product(uuid),
  public.register_movement(uuid, text, integer, text),
  public.set_minimum_quantity(uuid, integer)
to authenticated;
-- register_tenant, create_member, place_order, apply_payment_result e settle_due_payments: SÓ service_role

-- ---------- Tempo real (respeita as policies de leitura) ----------
alter publication supabase_realtime add table public.orders, public.order_timeline;
