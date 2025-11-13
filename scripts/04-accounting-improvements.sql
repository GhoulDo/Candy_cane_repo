-- ============================
-- MEJORAS CONTABLES RECOMENDADAS
-- ============================

-- 1. TABLA: financial_periods (Períodos contables)
create table if not exists financial_periods (
  id uuid default gen_random_uuid() primary key,
  name text not null, -- "Enero 2025", "Q1 2025"
  start_date date not null,
  end_date date not null,
  is_closed boolean default false,
  created_at timestamptz default now()
);

-- 2. TABLA: accounting_entries (Asientos contables)
create table if not exists accounting_entries (
  id uuid default gen_random_uuid() primary key,
  entry_number text unique not null, -- Consecutivo: "AST-2025-001"
  description text not null,
  entry_date date not null,
  period_id uuid references financial_periods(id),
  order_id uuid references orders(id) on delete set null,
  created_by uuid references users(id),
  is_balanced boolean default false, -- debe = haber
  total_debit numeric(15,2) default 0,
  total_credit numeric(15,2) default 0,
  created_at timestamptz default now()
);

-- 3. TABLA: chart_of_accounts (Plan de cuentas)
create table if not exists chart_of_accounts (
  id uuid default gen_random_uuid() primary key,
  code text unique not null, -- "1105", "4135"
  name text not null, -- "Caja", "Ventas"
  account_type text not null check (account_type in ('asset','liability','equity','revenue','expense')),
  parent_id uuid references chart_of_accounts(id), -- Para subcuentas
  is_active boolean default true,
  created_at timestamptz default now()
);

-- 4. TABLA: accounting_entry_lines (Detalle de asientos)
create table if not exists accounting_entry_lines (
  id uuid default gen_random_uuid() primary key,
  entry_id uuid references accounting_entries(id) on delete cascade,
  account_id uuid references chart_of_accounts(id),
  description text,
  debit_amount numeric(15,2) default 0 check (debit_amount >= 0),
  credit_amount numeric(15,2) default 0 check (credit_amount >= 0),
  created_at timestamptz default now(),
  
  -- Regla contable: no puede tener débito Y crédito al mismo tiempo
  constraint chk_debit_or_credit check (
    (debit_amount > 0 and credit_amount = 0) or 
    (debit_amount = 0 and credit_amount > 0)
  )
);

-- 5. TABLA: daily_sales_summary (Resumen diario de ventas)
create table if not exists daily_sales_summary (
  id uuid default gen_random_uuid() primary key,
  summary_date date unique not null,
  total_orders integer default 0,
  total_revenue numeric(15,2) default 0,
  total_cost numeric(15,2) default 0,
  gross_profit numeric(15,2) default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ÍNDICES para performance contable
create index if not exists idx_accounting_entries_date on accounting_entries (entry_date);
create index if not exists idx_accounting_entries_period on accounting_entries (period_id);
create index if not exists idx_chart_accounts_type on chart_of_accounts (account_type);
create index if not exists idx_daily_sales_date on daily_sales_summary (summary_date);

-- FUNCIÓN: Generar asiento contable automático para venta
create or replace function fn_create_sale_accounting_entry(order_uuid uuid)
returns uuid as $$
declare
  v_order record;
  v_entry_id uuid;
  v_entry_number text;
  v_cash_account uuid;
  v_sales_account uuid;
  v_period_id uuid;
begin
  -- Obtener datos de la orden
  select * into v_order from orders where id = order_uuid;
  
  if v_order is null then
    raise exception 'Orden no encontrada: %', order_uuid;
  end if;
  
  -- Generar número consecutivo
  select 'AST-' || to_char(now(), 'YYYY-MM-') || 
         lpad((coalesce(max(substring(entry_number from '\d+$')::integer), 0) + 1)::text, 3, '0')
  into v_entry_number
  from accounting_entries 
  where entry_number like 'AST-' || to_char(now(), 'YYYY-MM-') || '%';
  
  -- Buscar cuentas del plan contable
  select id into v_cash_account from chart_of_accounts where code = '1105' limit 1; -- Caja
  select id into v_sales_account from chart_of_accounts where code = '4135' limit 1; -- Ventas
  
  -- Buscar período actual
  select id into v_period_id from financial_periods 
  where v_order.created_at::date between start_date and end_date and not is_closed limit 1;
  
  -- Crear asiento contable
  insert into accounting_entries (entry_number, description, entry_date, period_id, order_id, total_debit, total_credit)
  values (v_entry_number, 'Venta #' || v_order.id, v_order.created_at::date, v_period_id, v_order.id, v_order.total, v_order.total)
  returning id into v_entry_id;
  
  -- Línea débito: Caja (Activo aumenta)
  insert into accounting_entry_lines (entry_id, account_id, description, debit_amount)
  values (v_entry_id, v_cash_account, 'Efectivo recibido por venta', v_order.total);
  
  -- Línea crédito: Ventas (Ingreso aumenta)
  insert into accounting_entry_lines (entry_id, account_id, description, credit_amount)
  values (v_entry_id, v_sales_account, 'Ingresos por venta de productos', v_order.total);
  
  -- Marcar asiento como balanceado
  update accounting_entries set is_balanced = true where id = v_entry_id;
  
  return v_entry_id;
end;
$$ language plpgsql;

-- TRIGGER: Crear asiento contable cuando orden se confirma
create or replace function fn_create_accounting_on_order_confirmed()
returns trigger as $$
begin
  if (new.status = 'confirmed' and old.status != 'confirmed') then
    perform fn_create_sale_accounting_entry(new.id);
  end if;
  return new;
end;
$$ language plpgsql;

create trigger trg_accounting_on_order_confirmed
after update on orders
for each row
when (old.status is distinct from new.status and new.status = 'confirmed')
execute function fn_create_accounting_on_order_confirmed();

-- DATOS INICIALES: Plan de cuentas básico
insert into chart_of_accounts (code, name, account_type) values
('1000', 'ACTIVOS', 'asset'),
('1100', 'ACTIVO CORRIENTE', 'asset'),
('1105', 'Caja', 'asset'),
('1110', 'Bancos', 'asset'),
('1305', 'Inventarios', 'asset'),
('2000', 'PASIVOS', 'liability'),
('2100', 'PASIVO CORRIENTE', 'liability'),
('2205', 'Proveedores', 'liability'),
('3000', 'PATRIMONIO', 'equity'),
('3105', 'Capital Social', 'equity'),
('4000', 'INGRESOS', 'revenue'),
('4135', 'Ventas', 'revenue'),
('5000', 'COSTOS', 'expense'),
('5135', 'Costo de Ventas', 'expense'),
('6000', 'GASTOS', 'expense'),
('6105', 'Gastos Administrativos', 'expense')
on conflict (code) do nothing;

-- PERÍODO CONTABLE INICIAL
insert into financial_periods (name, start_date, end_date) 
values ('Enero 2025', '2025-01-01', '2025-01-31'),
       ('Febrero 2025', '2025-02-01', '2025-02-28'),
       ('Marzo 2025', '2025-03-01', '2025-03-31')
on conflict do nothing;