-- Run after 0004_orders_and_subscriptions.sql.
-- Səbətdən (bir neçə məhsul, bir mağaza üzrə) tək sifariş yaratmaq üçün.

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete set null,
  title text not null,
  price numeric(12,2) not null default 0,
  quantity int not null default 1 check (quantity > 0),
  created_at timestamptz not null default now()
);

create index order_items_order_idx on public.order_items (order_id);

alter table public.order_items enable row level security;

create policy "order_items_insert_public" on public.order_items
for insert with check (
  exists (
    select 1 from public.orders o
    join public.stores s on s.id = o.store_id
    where o.id = order_items.order_id
      and s.deleted_at is null
  )
);

create policy "order_items_select_store_owner" on public.order_items
for select using (
  exists (
    select 1 from public.orders o
    join public.stores s on s.id = o.store_id
    where o.id = order_items.order_id
      and (
        s.owner_id = auth.uid()
        or exists (
          select 1 from public.store_members sm
          where sm.store_id = s.id and sm.user_id = auth.uid()
        )
        or public.has_role('admin') or public.has_role('moderator') or public.has_role('super_admin')
      )
  )
);
