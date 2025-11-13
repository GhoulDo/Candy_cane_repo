-- ============================
-- SISTEMA FINANCIERO COMPLETO
-- Gestión de dinero del negocio y flujo de caja
-- 
-- NOTA: Este script es INDEPENDIENTE y puede ejecutarse
-- sin necesidad de los scripts 04 (accounting).
-- ============================

-- TABLA: financial_accounts (Cuentas bancarias y de caja)
create table if not exists financial_accounts (
  id uuid default gen_random_uuid() primary key,
  name text not null, -- "Caja Principal", "Banco Nequi", "Cuenta Personal"
  account_type text not null check (account_type in ('cash','bank','personal','business')),
  account_number text,
  initial_balance numeric(15,2) default 0,
  current_balance numeric(15,2) default 0,
  is_active boolean default true,
  is_personal boolean default false, -- true para dinero personal
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- TABLA: financial_transactions (Movimientos financieros)
create table if not exists financial_transactions (
  id uuid default gen_random_uuid() primary key,
  transaction_number text unique not null, -- "TXN-2025-001"
  account_id uuid references financial_accounts(id),
  transaction_type text not null check (transaction_type in ('income','expense','transfer')),
  category text not null, -- "Venta", "Compra Materia Prima", "Sueldos", etc.
  description text not null,
  amount numeric(15,2) not null check (amount > 0),
  balance_before numeric(15,2) not null,
  balance_after numeric(15,2) not null,
  related_order uuid references orders(id) on delete set null,
  related_entry uuid, -- Referencia opcional a accounting_entries si existe
  created_by uuid references users(id),
  created_at timestamptz default now()
);

-- TABLA: financial_categories (Categorías de transacciones)
create table if not exists financial_categories (
  id uuid default gen_random_uuid() primary key,
  name text not null unique,
  type text not null check (type in ('income','expense')),
  description text,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- TRIGGERS para actualizar balances
create or replace function fn_update_account_balance()
returns trigger as $$
declare
  v_account record;
  v_new_balance numeric(15,2);
begin
  -- Obtener cuenta actual
  select * into v_account from financial_accounts where id = new.account_id;
  
  -- Calcular nuevo balance
  if new.transaction_type = 'income' then
    v_new_balance := new.balance_after;
  elsif new.transaction_type = 'expense' then
    v_new_balance := new.balance_after;
  elsif new.transaction_type = 'transfer' then
    v_new_balance := new.balance_after;
  end if;
  
  -- Actualizar balance de la cuenta
  update financial_accounts 
  set current_balance = v_new_balance,
      updated_at = now()
  where id = new.account_id;
  
  return new;
end;
$$ language plpgsql;

create trigger trg_update_account_balance
after insert on financial_transactions
for each row
execute function fn_update_account_balance();

-- FUNCIÓN: Registrar ingreso por venta confirmada
create or replace function fn_record_sale_income(order_uuid uuid)
returns uuid as $$
declare
  v_order record;
  v_transaction_id uuid;
  v_transaction_number text;
  v_cash_account uuid;
  v_balance_before numeric(15,2);
  v_balance_after numeric(15,2);
begin
  -- Obtener orden
  select * into v_order from orders where id = order_uuid;
  
  if v_order is null or v_order.status != 'confirmed' then
    raise exception 'Orden no válida o no confirmada: %', order_uuid;
  end if;
  
  -- Obtener cuenta de caja principal
  select id, current_balance into v_cash_account, v_balance_before
  from financial_accounts 
  where account_type = 'cash' and is_personal = false and is_active = true
  limit 1;
  
  if v_cash_account is null then
    raise exception 'No existe cuenta de caja activa';
  end if;
  
  -- Generar número de transacción
  select 'TXN-' || to_char(now(), 'YYYY-MM-') || 
         lpad((coalesce(max(substring(transaction_number from '\d+$')::integer), 0) + 1)::text, 3, '0')
  into v_transaction_number
  from financial_transactions 
  where transaction_number like 'TXN-' || to_char(now(), 'YYYY-MM-') || '%';
  
  -- Calcular balances
  v_balance_after := v_balance_before + v_order.total;
  
  -- Registrar transacción
  insert into financial_transactions (
    transaction_number,
    account_id,
    transaction_type,
    category,
    description,
    amount,
    balance_before,
    balance_after,
    related_order,
    created_by
  ) values (
    v_transaction_number,
    v_cash_account,
    'income',
    'Venta',
    'Ingreso por venta #' || v_order.id,
    v_order.total,
    v_balance_before,
    v_balance_after,
    order_uuid,
    v_order.user_id
  ) returning id into v_transaction_id;
  
  return v_transaction_id;
end;
$$ language plpgsql;

-- TRIGGER: Registrar ingreso cuando orden se confirma
create or replace function fn_record_income_on_confirm()
returns trigger as $$
begin
  if (new.status = 'confirmed' and old.status != 'confirmed') then
    perform fn_record_sale_income(new.id);
  end if;
  return new;
end;
$$ language plpgsql;

create trigger trg_record_income_on_confirm
after update on orders
for each row
when (old.status is distinct from new.status and new.status = 'confirmed')
execute function fn_record_income_on_confirm();

-- FUNCIÓN: Registrar egreso (compra/gasto)
create or replace function fn_record_expense(
  p_account_id uuid,
  p_category text,
  p_description text,
  p_amount numeric,
  p_created_by uuid
) returns uuid as $$
declare
  v_transaction_id uuid;
  v_transaction_number text;
  v_account record;
begin
  -- Obtener cuenta
  select * into v_account from financial_accounts where id = p_account_id;
  
  if v_account is null then
    raise exception 'Cuenta no encontrada';
  end if;
  
  -- Verificar que hay saldo suficiente
  if v_account.current_balance < p_amount then
    raise exception 'Saldo insuficiente. Disponible: %, Solicitado: %', v_account.current_balance, p_amount;
  end if;
  
  -- Generar número de transacción
  select 'TXN-' || to_char(now(), 'YYYY-MM-') || 
         lpad((coalesce(max(substring(transaction_number from '\d+$')::integer), 0) + 1)::text, 3, '0')
  into v_transaction_number
  from financial_transactions 
  where transaction_number like 'TXN-' || to_char(now(), 'YYYY-MM-') || '%';
  
  -- Registrar transacción
  insert into financial_transactions (
    transaction_number,
    account_id,
    transaction_type,
    category,
    description,
    amount,
    balance_before,
    balance_after,
    created_by
  ) values (
    v_transaction_number,
    p_account_id,
    'expense',
    p_category,
    p_description,
    p_amount,
    v_account.current_balance,
    v_account.current_balance - p_amount,
    p_created_by
  ) returning id into v_transaction_id;
  
  return v_transaction_id;
end;
$$ language plpgsql;

-- ÍNDICES para performance
create index if not exists idx_financial_transactions_account on financial_transactions (account_id, created_at);
create index if not exists idx_financial_transactions_type on financial_transactions (transaction_type, created_at);
create index if not exists idx_financial_transactions_order on financial_transactions (related_order);
create index if not exists idx_financial_accounts_active on financial_accounts (is_active, is_personal);

-- DATOS INICIALES
insert into financial_accounts (name, account_type, account_number, initial_balance, current_balance, is_personal) values
('Caja Principal', 'cash', 'CASH-001', 0, 0, false),
('Banco Nequi', 'bank', 'NEQUI-001', 0, 0, false),
('Dinero Personal', 'cash', 'PERSONAL-001', 0, 0, true)
on conflict do nothing;

insert into financial_categories (name, type, description) values
-- Ingresos
('Ventas', 'income', 'Ingresos por venta de productos'),
('Servicios', 'income', 'Ingresos por servicios prestados'),
-- Egresos
('Compra Materia Prima', 'expense', 'Compra de ingredientes y materias primas'),
('Sueldos', 'expense', 'Pago de salarios'),
('Alquiler', 'expense', 'Alquiler de local'),
('Servicios Públicos', 'expense', 'Luz, agua, internet'),
('Marketing', 'expense', 'Publicidad y marketing'),
('Mantenimiento', 'expense', 'Reparaciones y mantenimiento')
on conflict (name) do nothing;

