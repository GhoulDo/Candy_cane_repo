-- =====================================================
-- DATOS INICIALES (SEED DATA)
-- Datos de ejemplo para probar el sistema
-- =====================================================

-- Insertar categorías iniciales
INSERT INTO categories (name, description, is_active, display_order) VALUES
  ('Tortas', 'Deliciosas tortas para toda ocasión', true, 1),
  ('Cupcakes', 'Cupcakes decorados con amor', true, 2),
  ('Galletas', 'Galletas artesanales crujientes', true, 3),
  ('Postres Fríos', 'Mousses, cheesecakes y más', true, 4),
  ('Brownies', 'Brownies de chocolate irresistibles', true, 5)
ON CONFLICT (name) DO NOTHING;

-- Insertar productos de ejemplo
INSERT INTO products (category_id, name, description, ingredients, price, stock, is_active) 
SELECT 
  c.id,
  'Torta de Chocolate',
  'Deliciosa torta de chocolate con cobertura de ganache',
  'Harina, huevos, chocolate, azúcar, mantequilla',
  45000,
  10,
  true
FROM categories c WHERE c.name = 'Tortas'
ON CONFLICT DO NOTHING;

INSERT INTO products (category_id, name, description, ingredients, price, stock, is_active) 
SELECT 
  c.id,
  'Torta de Vainilla',
  'Suave torta de vainilla con crema de mantequilla',
  'Harina, huevos, vainilla, azúcar, mantequilla, leche',
  40000,
  8,
  true
FROM categories c WHERE c.name = 'Tortas'
ON CONFLICT DO NOTHING;

INSERT INTO products (category_id, name, description, ingredients, price, stock, is_active) 
SELECT 
  c.id,
  'Cupcakes de Red Velvet',
  'Set de 6 cupcakes de red velvet con frosting de queso crema',
  'Harina, cacao, colorante rojo, queso crema, azúcar',
  25000,
  15,
  true
FROM categories c WHERE c.name = 'Cupcakes'
ON CONFLICT DO NOTHING;

INSERT INTO products (category_id, name, description, ingredients, price, stock, is_active) 
SELECT 
  c.id,
  'Galletas con Chispas de Chocolate',
  'Docena de galletas con chispas de chocolate',
  'Harina, mantequilla, azúcar, chispas de chocolate, huevos',
  18000,
  20,
  true
FROM categories c WHERE c.name = 'Galletas'
ON CONFLICT DO NOTHING;

INSERT INTO products (category_id, name, description, ingredients, price, stock, is_active) 
SELECT 
  c.id,
  'Cheesecake de Frutos Rojos',
  'Cheesecake cremoso con salsa de frutos rojos',
  'Queso crema, galletas, fresas, arándanos, azúcar',
  35000,
  6,
  true
FROM categories c WHERE c.name = 'Postres Fríos'
ON CONFLICT DO NOTHING;

INSERT INTO products (category_id, name, description, ingredients, price, stock, is_active) 
SELECT 
  c.id,
  'Brownies Clásicos',
  'Set de 4 brownies de chocolate intenso',
  'Chocolate, mantequilla, huevos, azúcar, harina',
  22000,
  12,
  true
FROM categories c WHERE c.name = 'Brownies'
ON CONFLICT DO NOTHING;

-- Insertar una promoción de ejemplo
INSERT INTO promotions (name, description, discount_type, discount_value, min_purchase_amount, start_date, end_date, is_active)
VALUES (
  'Descuento de Bienvenida',
  '10% de descuento en tu primera compra',
  'percentage',
  10,
  30000,
  NOW(),
  NOW() + INTERVAL '30 days',
  true
)
ON CONFLICT DO NOTHING;

-- Nota: Los usuarios se crearán automáticamente cuando se registren
-- a través de Supabase Auth y el trigger correspondiente
