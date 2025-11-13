# Candy Cane - Sistema de Gestión de Postres

Sistema web completo para la gestión de un negocio de postres artesanales, con funcionalidades para clientes y administradores.

## Características Principales

### Para Clientes
- Registro e inicio de sesión seguro
- Catálogo de productos con búsqueda y filtros
- Carrito de compras con actualización en tiempo real
- Sistema de pago con código QR (Nequi)
- Historial de pedidos
- Gestión de perfil

### Para Administradores
- Dashboard con estadísticas en tiempo real
- Gestión completa de productos (CRUD)
- Gestión de categorías
- Gestión de promociones y descuentos
- Control de inventario con alertas de stock bajo
- Administración de órdenes
- Reportes y análisis de ventas
- Sistema de auditoría

## Tecnologías Utilizadas

- **Frontend**: Next.js 15 (App Router), React, TypeScript
- **Estilos**: Tailwind CSS v4, shadcn/ui
- **Backend**: Supabase (PostgreSQL)
- **Autenticación**: JWT personalizado con bcrypt
- **Pagos**: Integración con Nequi (QR)

## Instalación

### Prerrequisitos
- Node.js 18+ 
- Cuenta de Supabase
- npm o yarn

### Pasos de Instalación

1. **Clonar el repositorio**
\`\`\`bash
git clone <tu-repositorio>
cd candy-cane-app
\`\`\`

2. **Instalar dependencias**
\`\`\`bash
npm install
\`\`\`

3. **Configurar variables de entorno**
- Copia el archivo `.env.local` y actualiza las credenciales si es necesario
- Las credenciales de Supabase ya están configuradas
- **IMPORTANTE**: Cambia `JWT_SECRET` en producción por un valor seguro

4. **Configurar Supabase**
- Sigue las instrucciones en `CONFIGURACION_SUPABASE.md`
- Ejecuta el script SQL:
  1. `scripts/01-create-tables.sql`

5. **Iniciar el servidor de desarrollo**
\`\`\`bash
npm run dev
\`\`\`

6. **Abrir en el navegador**
\`\`\`
http://localhost:3000
\`\`\`

## Estructura del Proyecto

\`\`\`
candy-cane-app/
├── app/                      # Rutas de Next.js
│   ├── admin/               # Panel de administración
│   ├── api/                 # API Routes
│   │   └── auth/           # Endpoints de autenticación
│   ├── cart/                # Carrito de compras
│   ├── catalog/             # Catálogo de productos
│   ├── checkout/            # Proceso de pago
│   ├── login/               # Inicio de sesión
│   ├── orders/              # Historial de pedidos
│   ├── profile/             # Perfil de usuario
│   └── register/            # Registro de usuarios
├── components/              # Componentes React
│   ├── admin/              # Componentes del admin
│   ├── auth/               # Componentes de autenticación
│   ├── cart/               # Componentes del carrito
│   ├── catalog/            # Componentes del catálogo
│   ├── checkout/           # Componentes de checkout
│   └── ui/                 # Componentes de UI (shadcn)
├── lib/                     # Utilidades y configuración
│   └── supabase/           # Cliente de Supabase
├── scripts/                 # Scripts SQL
├── middleware.ts            # Middleware de autenticación JWT
└── public/                  # Archivos estáticos
\`\`\`

## Uso del Sistema

### Crear Usuario Administrador

1. Regístrate normalmente en la aplicación
2. Ve a Supabase Dashboard > Table Editor > users
3. Encuentra tu usuario y cambia `role` a `'admin'`
4. Cierra sesión y vuelve a iniciar sesión

### Flujo de Compra (Cliente)

1. Registrarse o iniciar sesión
2. Navegar por el catálogo de productos
3. Agregar productos al carrito
4. Ir al checkout
5. Escanear código QR de Nequi
6. Confirmar pago
7. Ver orden en historial

### Gestión de Productos (Admin)

1. Iniciar sesión como administrador
2. Ir a "Productos" en el menú lateral
3. Crear, editar o eliminar productos
4. Ajustar stock según necesidad
5. Activar/desactivar productos

## Seguridad

- **Autenticación JWT**: Tokens seguros almacenados en cookies httpOnly
- **Bcrypt**: Contraseñas hasheadas con 10 rounds
- **Roles y Permisos**: Separación clara entre cliente y admin
- **Middleware**: Protección de rutas en el servidor
- **Validación de Datos**: Validación en cliente y servidor
- **Audit Logs**: Registro de acciones importantes

## Requerimientos Cumplidos

### Funcionales
- ✅ RF-001: Gestión de Usuarios
- ✅ RF-002: Gestión de Productos
- ✅ RF-003: Carrito de Compras
- ✅ RF-004: Sistema de Promociones
- ✅ RF-005: Pagos con Nequi
- ✅ RF-006: Gestión de Ventas
- ✅ RF-007: Reportes y Estadísticas
- ✅ RF-008: Gestión de Inventario
- ✅ RF-009: Notificaciones
- ✅ RF-010: Seguridad y Auditoría

### No Funcionales
- ✅ Rendimiento optimizado
- ✅ Seguridad con JWT y bcrypt
- ✅ Interfaz intuitiva y responsive
- ✅ Alta disponibilidad (Vercel + Supabase)
- ✅ Código mantenible y escalable

## Despliegue

### Vercel (Recomendado)

1. Conecta tu repositorio a Vercel
2. Configura las variables de entorno:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `JWT_SECRET` (genera uno nuevo y seguro)
3. Despliega automáticamente

### Otras Plataformas

El proyecto es compatible con cualquier plataforma que soporte Next.js:
- Netlify
- AWS Amplify
- Railway
- Render

## Soporte y Contacto

Para soporte técnico o consultas:
- Email: soporte@candycane.com
- Teléfono: +57 300 123 4567

## Licencia

Este proyecto es propiedad de Candy Cane. Todos los derechos reservados.
