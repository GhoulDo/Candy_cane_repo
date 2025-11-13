-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Seguridad a nivel de fila para proteger datos
-- =====================================================

-- Habilitar RLS en todas las tablas
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- POLÍTICAS PARA USERS
-- =====================================================

-- Los usuarios pueden ver su propio perfil
CREATE POLICY "Users can view own profile" ON users
  FOR SELECT
  USING (auth.uid() = auth_id);

-- Los usuarios pueden actualizar su propio perfil
CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE
  USING (auth.uid() = auth_id);

-- Los administradores pueden ver todos los usuarios
CREATE POLICY "Admins can view all users" ON users
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE auth_id = auth.uid() AND role = 'admin'
    )
  );

-- Los administradores pueden actualizar cualquier usuario
CREATE POLICY "Admins can update users" ON users
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE auth_id = auth.uid() AND role = 'admin'
    )
  );

-- Permitir inserción de nuevos usuarios (registro)
CREATE POLICY "Allow user registration" ON users
  FOR INSERT
  WITH CHECK (auth.uid() = auth_id);

-- =====================================================
-- POLÍTICAS PARA CATEGORIES
-- =====================================================

-- Todos pueden ver categorías activas
CREATE POLICY "Anyone can view active categories" ON categories
  FOR SELECT
  USING (is_active = true);

-- Los administradores pueden gestionar categorías
CREATE POLICY "Admins can manage categories" ON categories
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE auth_id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- POLÍTICAS PARA PRODUCTS
-- =====================================================

-- Todos pueden ver productos activos
CREATE POLICY "Anyone can view active products" ON products
  FOR SELECT
  USING (is_active = true);

-- Los administradores pueden ver todos los productos
CREATE POLICY "Admins can view all products" ON products
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE auth_id = auth.uid() AND role = 'admin'
    )
  );

-- Los administradores pueden gestionar productos
CREATE POLICY "Admins can manage products" ON products
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE auth_id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- POLÍTICAS PARA PROMOTIONS
-- =====================================================

-- Todos pueden ver promociones activas
CREATE POLICY "Anyone can view active promotions" ON promotions
  FOR SELECT
  USING (is_active = true AND NOW() BETWEEN start_date AND end_date);

-- Los administradores pueden gestionar promociones
CREATE POLICY "Admins can manage promotions" ON promotions
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE auth_id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- POLÍTICAS PARA CARTS
-- =====================================================

-- Los usuarios pueden ver su propio carrito
CREATE POLICY "Users can view own cart" ON carts
  FOR SELECT
  USING (
    user_id IN (
      SELECT id FROM users WHERE auth_id = auth.uid()
    )
  );

-- Los usuarios pueden crear su carrito
CREATE POLICY "Users can create own cart" ON carts
  FOR INSERT
  WITH CHECK (
    user_id IN (
      SELECT id FROM users WHERE auth_id = auth.uid()
    )
  );

-- Los usuarios pueden actualizar su carrito
CREATE POLICY "Users can update own cart" ON carts
  FOR UPDATE
  USING (
    user_id IN (
      SELECT id FROM users WHERE auth_id = auth.uid()
    )
  );

-- Los usuarios pueden eliminar su carrito
CREATE POLICY "Users can delete own cart" ON carts
  FOR DELETE
  USING (
    user_id IN (
      SELECT id FROM users WHERE auth_id = auth.uid()
    )
  );

-- =====================================================
-- POLÍTICAS PARA CART_ITEMS
-- =====================================================

-- Los usuarios pueden ver items de su carrito
CREATE POLICY "Users can view own cart items" ON cart_items
  FOR SELECT
  USING (
    cart_id IN (
      SELECT c.id FROM carts c
      JOIN users u ON c.user_id = u.id
      WHERE u.auth_id = auth.uid()
    )
  );

-- Los usuarios pueden agregar items a su carrito
CREATE POLICY "Users can add items to own cart" ON cart_items
  FOR INSERT
  WITH CHECK (
    cart_id IN (
      SELECT c.id FROM carts c
      JOIN users u ON c.user_id = u.id
      WHERE u.auth_id = auth.uid()
    )
  );

-- Los usuarios pueden actualizar items de su carrito
CREATE POLICY "Users can update own cart items" ON cart_items
  FOR UPDATE
  USING (
    cart_id IN (
      SELECT c.id FROM carts c
      JOIN users u ON c.user_id = u.id
      WHERE u.auth_id = auth.uid()
    )
  );

-- Los usuarios pueden eliminar items de su carrito
CREATE POLICY "Users can delete own cart items" ON cart_items
  FOR DELETE
  USING (
    cart_id IN (
      SELECT c.id FROM carts c
      JOIN users u ON c.user_id = u.id
      WHERE u.auth_id = auth.uid()
    )
  );

-- =====================================================
-- POLÍTICAS PARA ORDERS
-- =====================================================

-- Los usuarios pueden ver sus propias órdenes
CREATE POLICY "Users can view own orders" ON orders
  FOR SELECT
  USING (
    user_id IN (
      SELECT id FROM users WHERE auth_id = auth.uid()
    )
  );

-- Los usuarios pueden crear órdenes
CREATE POLICY "Users can create orders" ON orders
  FOR INSERT
  WITH CHECK (
    user_id IN (
      SELECT id FROM users WHERE auth_id = auth.uid()
    )
  );

-- Los administradores pueden ver todas las órdenes
CREATE POLICY "Admins can view all orders" ON orders
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE auth_id = auth.uid() AND role = 'admin'
    )
  );

-- Los administradores pueden actualizar órdenes
CREATE POLICY "Admins can update orders" ON orders
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE auth_id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- POLÍTICAS PARA ORDER_ITEMS
-- =====================================================

-- Los usuarios pueden ver items de sus órdenes
CREATE POLICY "Users can view own order items" ON order_items
  FOR SELECT
  USING (
    order_id IN (
      SELECT o.id FROM orders o
      JOIN users u ON o.user_id = u.id
      WHERE u.auth_id = auth.uid()
    )
  );

-- Los usuarios pueden crear items de orden
CREATE POLICY "Users can create order items" ON order_items
  FOR INSERT
  WITH CHECK (
    order_id IN (
      SELECT o.id FROM orders o
      JOIN users u ON o.user_id = u.id
      WHERE u.auth_id = auth.uid()
    )
  );

-- Los administradores pueden ver todos los items
CREATE POLICY "Admins can view all order items" ON order_items
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE auth_id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- POLÍTICAS PARA PAYMENTS
-- =====================================================

-- Los usuarios pueden ver pagos de sus órdenes
CREATE POLICY "Users can view own payments" ON payments
  FOR SELECT
  USING (
    order_id IN (
      SELECT o.id FROM orders o
      JOIN users u ON o.user_id = u.id
      WHERE u.auth_id = auth.uid()
    )
  );

-- Los usuarios pueden crear pagos
CREATE POLICY "Users can create payments" ON payments
  FOR INSERT
  WITH CHECK (
    order_id IN (
      SELECT o.id FROM orders o
      JOIN users u ON o.user_id = u.id
      WHERE u.auth_id = auth.uid()
    )
  );

-- Los usuarios pueden actualizar sus pagos
CREATE POLICY "Users can update own payments" ON payments
  FOR UPDATE
  USING (
    order_id IN (
      SELECT o.id FROM orders o
      JOIN users u ON o.user_id = u.id
      WHERE u.auth_id = auth.uid()
    )
  );

-- Los administradores pueden gestionar todos los pagos
CREATE POLICY "Admins can manage all payments" ON payments
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE auth_id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- POLÍTICAS PARA INVENTORY_MOVEMENTS
-- =====================================================

-- Los administradores pueden ver movimientos de inventario
CREATE POLICY "Admins can view inventory movements" ON inventory_movements
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE auth_id = auth.uid() AND role = 'admin'
    )
  );

-- Los administradores pueden crear movimientos
CREATE POLICY "Admins can create inventory movements" ON inventory_movements
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE auth_id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- POLÍTICAS PARA NOTIFICATIONS
-- =====================================================

-- Los usuarios pueden ver sus notificaciones
CREATE POLICY "Users can view own notifications" ON notifications
  FOR SELECT
  USING (
    user_id IN (
      SELECT id FROM users WHERE auth_id = auth.uid()
    )
  );

-- Los usuarios pueden actualizar sus notificaciones
CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE
  USING (
    user_id IN (
      SELECT id FROM users WHERE auth_id = auth.uid()
    )
  );

-- Los administradores pueden crear notificaciones
CREATE POLICY "Admins can create notifications" ON notifications
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE auth_id = auth.uid() AND role = 'admin'
    )
  );

-- =====================================================
-- POLÍTICAS PARA AUDIT_LOGS
-- =====================================================

-- Solo los administradores pueden ver logs de auditoría
CREATE POLICY "Admins can view audit logs" ON audit_logs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE auth_id = auth.uid() AND role = 'admin'
    )
  );

-- Permitir inserción de logs (sistema)
CREATE POLICY "Allow audit log creation" ON audit_logs
  FOR INSERT
  WITH CHECK (true);
