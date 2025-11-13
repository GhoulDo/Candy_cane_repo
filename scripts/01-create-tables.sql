-- ============================
-- BLOQUE: CREAR ESQUEMA COMPLETO (Supabase / Postgres)
-- Ejecutar después del bloque DROP
-- ============================

-- Habilitar extensión para gen_random_uuid()
create extension if not exists "pgcrypto";

-- Tipos enumerados
create type user_role as enum ('client','admin');

-- Estados de orden: 'pending' (pendiente), 'confirmed' (confirmado por admin), 'rejected' (rechazado)
create type order_status as enum ('pending','confirmed','rejected');

create type payment_status as enum ('pending','confirmed','failed','expired');
create type inventory_reason as enum ('sale','restock','adjustment','initial');
create type notification_medium as enum ('push','email','whatsapp');
create type promotion_discount_type as enum ('percentage','fixed');

-- TABLA: roles (opcional/extendible)
create table if not exists roles (
  id uuid default gen_random_uuid() primary key,
  key text unique not null,
  description text,
  created_at timestamptz default now()
);

-- TABLA: users
create table if not exists users (
  id uuid default gen_random_uuid() primary key,
  email text not null unique,
  email_lower text generated always as (lower(email)) stored,
  password_hash text, -- almacenar bcrypt/argon2 hash
  full_name text,
  phone text,
  address text,
  role user_role default 'client' not null,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_users_email_lower on users (email_lower);

-- TABLA: password_resets
create table if not exists password_resets (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references users(id) on delete cascade,
  token text not null unique,
  expires_at timestamptz not null,
  used boolean default false,
  created_at timestamptz default now()
);

-- TABLA: categories
create table if not exists categories (
  id uuid default gen_random_uuid() primary key,
  name text not null unique,
  description text,
  created_at timestamptz default now()
);

-- TABLA: products
create table if not exists products (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  slug text unique,
  description text,
  price numeric(12,2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  is_active boolean default true,
  category_id uuid references categories(id) on delete set null,
  tags text[], -- ejemplo: '{"postre","vegano"}'
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Índices para búsqueda y filtrado
create index if not exists idx_products_name on products using gin (to_tsvector('spanish', name || ' ' || coalesce(description,'')));
create index if not exists idx_products_tags on products using gin (tags);

-- TABLA: product_images
create table if not exists product_images (
  id uuid default gen_random_uuid() primary key,
  product_id uuid references products(id) on delete cascade,
  url text not null,
  alt text,
  is_primary boolean default false,
  created_at timestamptz default now()
);

-- TABLA: promotions
create table if not exists promotions (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  discount_type promotion_discount_type not null,
  discount_value numeric(10,2) not null check (discount_value >= 0),
  min_quantity integer default 0 check (min_quantity >= 0),
  min_total numeric(12,2) default 0 check (min_total >= 0),
  applies_to_product uuid references products(id) on delete set null, -- nullable: si no aplica a producto puntual
  applies_to_category uuid references categories(id) on delete set null,
  active boolean default false,
  start_date timestamptz,
  end_date timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- TABLA: carts (persistente por usuario)
create table if not exists carts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references users(id) on delete cascade,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  checked_out boolean default false
);

-- TABLA: cart_items
create table if not exists cart_items (
  id uuid default gen_random_uuid() primary key,
  cart_id uuid references carts(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  created_at timestamptz default now(),
  constraint unique_cart_product unique (cart_id, product_id)
);

-- TABLA: orders
create table if not exists orders (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references users(id) on delete set null,
  total numeric(12,2) not null check (total >= 0),
  subtotal numeric(12,2) not null check (subtotal >= 0),
  discount numeric(12,2) default 0 check (discount >= 0),
  tax numeric(12,2) default 0 check (tax >= 0),
  status order_status default 'pending', -- pending / confirmed / rejected
  payment_status payment_status default 'pending',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  external_ref text -- id externo/qr reference de Nequi si aplica
);

-- TABLA: order_items
create table if not exists order_items (
  id uuid default gen_random_uuid() primary key,
  order_id uuid references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  created_at timestamptz default now()
);

-- TABLA: payments (registro del intento / QR)
create table if not exists payments (
  id uuid default gen_random_uuid() primary key,
  order_id uuid references orders(id) on delete cascade,
  method text not null, -- 'nequi' u otro
  qr_image_url text, -- enlace a imagen QR provista (supabase storage)
  external_payment_id text, -- id del proveedor (si aplica)
  amount numeric(12,2) not null check (amount >= 0),
  status payment_status default 'pending',
  expires_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- TABLA: inventory_movements
create table if not exists inventory_movements (
  id uuid default gen_random_uuid() primary key,
  product_id uuid references products(id) on delete cascade,
  change integer not null, -- negativo para salidas, positivo para entradas
  reason inventory_reason not null,
  related_order uuid references orders(id) on delete set null,
  notes text,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz default now()
);

-- TABLA: notifications
create table if not exists notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references users(id) on delete cascade,
  title text not null,
  message text not null,
  medium notification_medium not null,
  delivered boolean default false,
  delivered_at timestamptz,
  metadata jsonb,
  created_at timestamptz default now()
);

-- TABLA: audit_logs
create table if not exists audit_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references users(id) null,
  action text not null,
  resource_type text,
  resource_id uuid null,
  metadata jsonb,
  created_at timestamptz default now()
);

-- TRIGGERS: actualizar updated_at
create or replace function set_timestamp()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- attach to tables that have updated_at
create trigger trg_products_updated before update on products for each row execute function set_timestamp();
create trigger trg_promotions_updated before update on promotions for each row execute function set_timestamp();
create trigger trg_users_updated before update on users for each row execute function set_timestamp();
create trigger trg_orders_updated before update on orders for each row execute function set_timestamp();
create trigger trg_payments_updated before update on payments for each row execute function set_timestamp();
create trigger trg_carts_updated before update on carts for each row execute function set_timestamp();

-- TRIGGER / FUNCTION: cuando una orden cambie a 'confirmed' descontar stock y registrar movimiento
create or replace function fn_on_order_confirmed()
returns trigger as $$
declare
  v_item record;
begin
  -- Si cambia a confirmed desde otro estado:
  if (new.status = 'confirmed' and (tg_op = 'UPDATE') and (old.status is distinct from new.status)) then
    for v_item in select * from order_items where order_id = new.id loop
      -- descontar stock (asegurar no negativo)
      update products set stock = greatest(stock - v_item.quantity, 0), updated_at = now()
        where id = v_item.product_id;

      -- registrar movimiento (venta)
      insert into inventory_movements(product_id, change, reason, related_order, created_by, created_at)
      values (v_item.product_id, - v_item.quantity, 'sale', new.id, new.user_id, now());
    end loop;
  end if;
  return new;
end;
$$ language plpgsql;

create trigger trg_order_confirmed
after update on orders
for each row
when (old.status is distinct from new.status)
execute function fn_on_order_confirmed();

-- VISTAS ÚTILES
create or replace view vw_product_availability as
select p.id, p.name, p.price, p.stock, p.is_active,
       case when p.stock > 0 and p.is_active then true else false end as available
from products p;

-- FUNCIÓN: buscar promociones activas aplicables (uso desde backend)
create or replace function fn_active_promotions_for_cart(cart_total numeric, cart_qty integer, product_uuid uuid)
returns table (
  promo_id uuid,
  name text,
  discount_type promotion_discount_type,
  discount_value numeric
) as $$
begin
  return query
  select id, name, discount_type, discount_value
  from promotions
  where active = true
    and (start_date is null or start_date <= now())
    and (end_date is null or end_date >= now())
    and ( (applies_to_product is null and applies_to_category is null and cart_total >= min_total and cart_qty >= min_quantity)
          or (applies_to_product = product_uuid)
        );
end;
$$ language plpgsql;

-- INDEXES adicionales
create index if not exists idx_orders_user on orders (user_id, created_at);
create index if not exists idx_inventory_product on inventory_movements (product_id, created_at);
create index if not exists idx_payments_order on payments (order_id, status);

-- Ejemplo de datos iniciales (opcional)
insert into roles (key, description) 
values ('client','Cliente - puede comprar y ver historial'), ('admin','Administrador - gestiona catalogo y ventas')
on conflict (key) do nothing;
