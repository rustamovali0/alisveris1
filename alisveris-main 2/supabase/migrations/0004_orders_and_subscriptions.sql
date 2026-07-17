-- Run after 0003_admin_operations.sql.
-- Adds product orders (customer name + phone captured at checkout, no
-- payment gateway) and monthly store subscriptions (platform charges the
-- store owner off-platform; admin marks the period as paid).

create type public.order_status as enum (
  'yeni',
  'tesdiqlendi',
  'tamamlandi',
  'legv_edildi'
);

create type public.subscription_status as enum (
  'trial',
  'aktiv',
  'gecikib',
  'dayandirilib'
);

create table public.store_subscriptions (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade unique,
  monthly_fee numeric(10,2) not null default 0,
  currency char(3) not null default 'AZN',
  status public.subscription_status not null default 'trial',
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz not null default (now() + interval '30 days'),
  last_payment_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('SF-' || to_char(now(), 'YYMMDD') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  listing_id uuid references public.listings(id) on delete set null,
  store_id uuid not null references public.stores(id) on delete cascade,
  customer_name text not null check (char_length(customer_name) between 2 and 120),
  customer_phone text not null check (char_length(customer_phone) between 6 and 30),
  quantity int not null default 1 check (quantity > 0),
  note text,
  status public.order_status not null default 'yeni',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index orders_store_idx on public.orders (store_id, created_at desc);
create index orders_listing_idx on public.orders (listing_id);
create index store_subscriptions_status_idx on public.store_subscriptions (status);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger orders_set_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

create trigger store_subscriptions_set_updated_at
before update on public.store_subscriptions
for each row execute function public.set_updated_at();

-- Every new store automatically gets a subscription row (14 günlük sınaq).
create or replace function public.create_store_subscription()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.store_subscriptions (store_id, status, current_period_start, current_period_end)
  values (new.id, 'trial', now(), now() + interval '14 days')
  on conflict (store_id) do nothing;
  return new;
end;
$$;

create trigger stores_create_subscription
after insert on public.stores
for each row execute function public.create_store_subscription();

alter table public.orders enable row level security;
alter table public.store_subscriptions enable row level security;

-- Anyone (including anonymous buyers) can place an order for an active store.
create policy "orders_insert_public" on public.orders
for insert with check (
  exists (
    select 1 from public.stores s
    where s.id = orders.store_id
      and s.deleted_at is null
  )
);

-- Store owners / members see and manage their own orders.
create policy "orders_select_store_owner" on public.orders
for select using (
  exists (
    select 1 from public.stores s
    where s.id = orders.store_id and s.owner_id = auth.uid()
  )
  or exists (
    select 1 from public.store_members sm
    where sm.store_id = orders.store_id and sm.user_id = auth.uid()
  )
  or public.has_role('admin') or public.has_role('moderator') or public.has_role('super_admin')
);

create policy "orders_update_store_owner" on public.orders
for update using (
  exists (
    select 1 from public.stores s
    where s.id = orders.store_id and s.owner_id = auth.uid()
  )
  or public.has_role('admin') or public.has_role('super_admin')
);

-- Subscriptions: store owner can read their own status; only admins can
-- change fee / status / mark a period as paid.
create policy "store_subscriptions_select_owner" on public.store_subscriptions
for select using (
  exists (
    select 1 from public.stores s
    where s.id = store_subscriptions.store_id and s.owner_id = auth.uid()
  )
  or public.has_role('admin') or public.has_role('super_admin')
);

create policy "store_subscriptions_admin_manage" on public.store_subscriptions
for all using (
  public.has_role('admin') or public.has_role('super_admin')
) with check (
  public.has_role('admin') or public.has_role('super_admin')
);

-- Helper the admin panel calls when the store owner pays for another month.
create or replace function public.mark_subscription_paid(
  target_store uuid,
  months int default 1
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  base timestamptz;
begin
  if not (public.has_role('admin') or public.has_role('super_admin')) then
    raise exception 'Bu əməliyyat üçün admin səlahiyyəti lazımdır';
  end if;

  select greatest(current_period_end, now()) into base
  from public.store_subscriptions where store_id = target_store;

  update public.store_subscriptions
  set status = 'aktiv',
      last_payment_at = now(),
      current_period_start = now(),
      current_period_end = coalesce(base, now()) + (months || ' months')::interval
  where store_id = target_store;
end;
$$;
