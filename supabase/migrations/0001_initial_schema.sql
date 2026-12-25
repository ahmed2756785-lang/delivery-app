-- Initial schema for توصيل رداع (applied to Supabase project ngkgpufnfzzvafjvylux)

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer','store','driver','admin')),
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  name_ar text not null,
  name_en text,
  category text not null check (category in ('grocery','pharmacy','bakery','produce')),
  status text not null default 'pending' check (status in ('pending','approved','suspended')),
  wallet_provider text,
  wallet_number text,
  delivery_fee integer not null default 500,
  address text,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  price integer not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  driver_id uuid references auth.users(id) on delete set null,
  status text not null default 'new' check (status in ('new','accepted','preparing','ready','on_way','delivered','rejected','cancelled')),
  subtotal integer not null,
  delivery_fee integer not null,
  total integer not null,
  payment_method text not null check (payment_method in ('cash','wallet')),
  address text not null,
  zone text not null default 'رداع' check (zone = 'رداع'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  name text not null,
  qty integer not null check (qty > 0),
  unit_price integer not null check (unit_price >= 0)
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, full_name, phone)
  values (
    new.id,
    case when new.raw_user_meta_data->>'role' in ('customer','store','driver') then new.raw_user_meta_data->>'role' else 'customer' end,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'phone'
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.protect_store_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and not public.is_admin() then
    raise exception 'only admins can change store status';
  end if;
  return new;
end;
$$;

create trigger protect_store_status before update on public.stores
for each row execute function public.protect_store_status();

alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy "profiles_select" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role <> 'admin');

create policy "stores_select" on public.stores for select using (status = 'approved' or owner_id = auth.uid() or public.is_admin());
create policy "stores_insert_own" on public.stores for insert with check (owner_id = auth.uid() and status = 'pending');
create policy "stores_update_own" on public.stores for update using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid() or public.is_admin());

create policy "products_select" on public.products for select using (
  exists (select 1 from public.stores s where s.id = store_id and (s.status = 'approved' or s.owner_id = auth.uid())) or public.is_admin());
create policy "products_manage_own" on public.products for all using (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())) with check (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));

create policy "orders_insert_customer" on public.orders for insert with check (customer_id = auth.uid() and status = 'new');
create policy "orders_select" on public.orders for select using (
  customer_id = auth.uid()
  or driver_id = auth.uid()
  or (status = 'ready' and driver_id is null and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'driver'))
  or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
  or public.is_admin());
create policy "orders_update_store" on public.orders for update using (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())) with check (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));
create policy "orders_update_driver" on public.orders for update using (
  driver_id is null or driver_id = auth.uid()) with check (driver_id = auth.uid());

create policy "order_items_insert" on public.order_items for insert with check (
  exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid()));
create policy "order_items_select" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (
    o.customer_id = auth.uid() or o.driver_id = auth.uid()
    or exists (select 1 from public.stores s where s.id = o.store_id and s.owner_id = auth.uid())
    or public.is_admin())));
