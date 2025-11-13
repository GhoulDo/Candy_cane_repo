-- =============================================
-- 07-cash-closures.sql
-- Cierres diarios de caja y movimientos (ingresos/egresos)
-- Modela la lógica del archivo Excel descrita por el dueño
-- =============================================

-- Enums
do $$ begin
  create type cash_movement_type as enum ('income','expense');
exception when duplicate_object then null; end $$;

do $$ begin
  create type cash_category_type as enum (
    'sales',          -- Ventas
    'supplies',       -- Insumos / Materia prima
    'services',       -- Servicios / Varios
    'production',     -- Nómina / Producción
    'bank',           -- Bancario
    'admin',          -- Administrativo
    'misc'            -- Ingresos/Egresos varios
  );
exception when duplicate_object then null; end $$;

-- Función genérica para updated_at
create or replace function set_timestamp()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;$$ language plpgsql;

-- Tabla: cierres de caja diarios
create table if not exists cash_closures (
  id uuid primary key default gen_random_uuid(),
  closure_date date not null,             -- FECHA del cierre (día)
  site text,                              -- SEDE (texto libre o FK si lo deseas)
  responsible_id uuid references users(id) on delete set null, -- RESPONSABLE
  opening_cash_balance numeric(14,2) not null default 0,       -- SALDO CAJA DÍA ANTERIOR (E8)
  bank_amount_day numeric(14,2) not null default 0,            -- CUENTA BANCARIA del día (E28)

  -- Campos derivados cacheados (se recalculan por trigger)
  total_income numeric(14,2) not null default 0,               -- TOTAL INGRESOS (D25)
  total_expense numeric(14,2) not null default 0,              -- TOTAL EGRESOS (E25)
  net_day numeric(14,2) not null default 0,                    -- NETO DÍA = ingresos - egresos (E26)
  petty_cash_final numeric(14,2) not null default 0,           -- CAJA MENOR FINAL = saldo_anterior + neto_dia - banco_dia (E29)
  total_available numeric(14,2) not null default 0,            -- SALDO DISPONIBLE = banco_dia + caja_menor_final (E27)

  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint uq_cash_closures_unique_by_site_date unique (site, closure_date)
);

create trigger trg_cash_closures_updated
before update on cash_closures
for each row execute function set_timestamp();

-- Tabla: movimientos del cierre
create table if not exists cash_movements (
  id uuid primary key default gen_random_uuid(),
  closure_id uuid not null references cash_closures(id) on delete cascade,
  movement_date date not null default current_date,            -- fecha del movimiento (coherente con el cierre)

  description text not null,                                   -- DESCRIPCIÓN (A)
  category cash_category_type not null default 'misc',         -- categoría
  movement_type cash_movement_type not null,                   -- ingreso/egreso

  quantity numeric(14,3),                                      -- CANTIDAD (B)
  unit_price numeric(14,2),                                    -- PRECIO (C)
  manual_amount numeric(14,2),                                 -- monto manual (cuando no hay qty*price)

  -- Monto calculado: si manual_amount está, se usa ese; si no, qty*unit_price. Se almacena para consultas rápidas.
  computed_amount numeric(14,2) generated always as (
    coalesce(manual_amount, (quantity * unit_price))
  ) stored,

  observations text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Validaciones
  constraint ck_cash_movements_amount_choice check (
    -- Exactly one of (manual_amount) XOR (quantity & unit_price) must be provided
    (
      (manual_amount is not null and quantity is null and unit_price is null)
      or
      (manual_amount is null and quantity is not null and unit_price is not null)
    )
  ),
  constraint ck_cash_movements_non_negative check (
    computed_amount is not null and computed_amount >= 0
  )
);

create index if not exists idx_cash_movements_closure on cash_movements(closure_id, movement_date);

create trigger trg_cash_movements_updated
before update on cash_movements
for each row execute function set_timestamp();

-- Vista: totales calculados por cierre (fuente de la verdad para derivar)
create or replace view vw_cash_closure_totals as
select
  c.id as closure_id,
  coalesce(sum(case when m.movement_type = 'income' then m.computed_amount else 0 end), 0)::numeric(14,2) as total_income,
  coalesce(sum(case when m.movement_type = 'expense' then m.computed_amount else 0 end), 0)::numeric(14,2) as total_expense
from cash_closures c
left join cash_movements m on m.closure_id = c.id
group by c.id;

-- Función: recalcular y cachear totales en cash_closures
create or replace function fn_recompute_cash_closure(_closure_id uuid)
returns void as $$
declare
  v_income numeric(14,2);
  v_expense numeric(14,2);
  v_opening numeric(14,2);
  v_bank numeric(14,2);
begin
  select total_income, total_expense into v_income, v_expense
  from vw_cash_closure_totals where closure_id = _closure_id;

  if v_income is null then v_income := 0; end if;
  if v_expense is null then v_expense := 0; end if;

  select opening_cash_balance, bank_amount_day into v_opening, v_bank
  from cash_closures where id = _closure_id;

  if v_opening is null then v_opening := 0; end if;
  if v_bank is null then v_bank := 0; end if;

  update cash_closures set
    total_income = v_income,
    total_expense = v_expense,
    net_day = v_income - v_expense,
    petty_cash_final = v_opening + (v_income - v_expense) - v_bank,
    total_available = (v_opening + (v_income - v_expense) - v_bank) + v_bank,
    updated_at = now()
  where id = _closure_id;
end;$$ language plpgsql;

-- Trigger: al cambiar movimientos, recalc del cierre
create or replace function trg_after_cash_movement_change()
returns trigger as $$
begin
  perform fn_recompute_cash_closure(
    case when tg_op in ('DELETE') then old.closure_id else new.closure_id end
  );
  return null; -- statement-level effect
end;$$ language plpgsql;

drop trigger if exists trg_cash_movements_after_change on cash_movements;
create trigger trg_cash_movements_after_change
after insert or update or delete on cash_movements
for each row execute function trg_after_cash_movement_change();

-- Trigger: al cambiar campos base del cierre (opening/bank), recalc
create or replace function trg_after_cash_closure_change()
returns trigger as $$
begin
  perform fn_recompute_cash_closure(new.id);
  return new;
end;$$ language plpgsql;

drop trigger if exists trg_cash_closures_after_change on cash_closures;
create trigger trg_cash_closures_after_change
after insert or update of opening_cash_balance, bank_amount_day on cash_closures
for each row execute function trg_after_cash_closure_change();

-- RLS: sólo administradores
alter table cash_closures enable row level security;
alter table cash_movements enable row level security;

-- Helper: rol desde JWT (custom JWT) -> asume claim "role"
create or replace function jwt_role()
returns text as $$
  select coalesce(current_setting('request.jwt.claims', true)::jsonb ->> 'role', 'client');
$$ language sql stable;

-- Políticas
do $$ begin
  drop policy if exists p_admin_all_cash_closures on cash_closures;
  drop policy if exists p_admin_all_cash_movements on cash_movements;
exception when undefined_object then null; end $$;

create policy p_admin_all_cash_closures on cash_closures
  for all using (jwt_role() = 'admin') with check (jwt_role() = 'admin');

create policy p_admin_all_cash_movements on cash_movements
  for all using (jwt_role() = 'admin') with check (jwt_role() = 'admin');

-- Índices útiles
create index if not exists idx_cash_closures_date_site on cash_closures(closure_date, site);

-- Notar: las categorías están modeladas como enum (cash_category_type),
-- por lo que no se requiere sembrado adicional.

-- Helper View: detalle con signos para reporting (ingresos +, egresos -)
create or replace view vw_cash_movements_signed as
select
  m.*, case when m.movement_type = 'income' then m.computed_amount else -m.computed_amount end as signed_amount
from cash_movements m;

-- Consistencia: recalc masivo por si ya existen datos
do $$
declare r record;
begin
  for r in select id from cash_closures loop
    perform fn_recompute_cash_closure(r.id);
  end loop;
end$$;


