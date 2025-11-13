# Configuración de Supabase para Candy Cane

Este documento explica cómo configurar correctamente Supabase para el sistema Candy Cane.

## 1. Configuración Inicial

### Variables de Entorno

El archivo `.env.local` ya está configurado con tus credenciales de Supabase:

\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=https://kgvljzenjflkmriuvcdu.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_clave_anon
JWT_SECRET=candy-cane-super-secret-key-change-this-in-production-2024
\`\`\`

**IMPORTANTE**: El sistema usa autenticación personalizada con JWT y bcrypt, NO Supabase Auth. La tabla `users` almacena directamente los password_hash.

## 2. Ejecutar Scripts SQL

Debes ejecutar los scripts SQL en el siguiente orden en el SQL Editor de Supabase:

### Paso 1: Crear Tablas
1. Ve a SQL Editor en tu dashboard de Supabase
2. Copia y pega el contenido de `scripts/01-create-tables.sql`
3. Ejecuta el script
4. Verifica que todas las tablas se crearon correctamente

**Nota**: El script crea la tabla `users` con los siguientes campos importantes:
- `id`: UUID generado automáticamente
- `email`: Correo único del usuario
- `password_hash`: Hash bcrypt de la contraseña (NO texto plano)
- `full_name`: Nombre completo del usuario
- `role`: 'client' o 'admin'
- `is_active`: Estado del usuario

## 3. Sistema de Autenticación

### Autenticación Personalizada con JWT

El sistema NO usa Supabase Auth. En su lugar:

1. **Registro**: 
   - El usuario se registra con email y contraseña
   - La contraseña se hashea con bcrypt (10 rounds)
   - Se crea un registro en la tabla `users`

2. **Login**:
   - Se verifica el email y contraseña
   - Se genera un JWT token con jose
   - El token se almacena en una cookie httpOnly

3. **Protección de Rutas**:
   - El middleware verifica el JWT en cada request
   - Las rutas `/admin/*` requieren role='admin'
   - Las rutas `/catalog`, `/cart`, etc. requieren autenticación

### Configurar JWT Secret

**IMPORTANTE**: En producción, cambia el `JWT_SECRET` en las variables de entorno:

1. Ve a tu proyecto en Vercel/plataforma de hosting
2. Agrega la variable de entorno `JWT_SECRET` con un valor seguro
3. Genera un secret fuerte: `openssl rand -base64 32`

## 4. Crear Usuario Administrador

Para crear tu primer usuario administrador:

1. Regístrate normalmente en la aplicación en `/register`
2. Ve a Table Editor > users en Supabase
3. Encuentra tu usuario recién creado
4. Cambia el campo `role` de `'client'` a `'admin'`
5. Cierra sesión y vuelve a iniciar sesión

## 5. Verificación

Para verificar que todo está configurado correctamente:

1. **Tablas**: Ve a Table Editor y verifica que existan todas las tablas
2. **Registro**: Intenta registrarte en `/register`
3. **Login**: Inicia sesión en `/login`
4. **Roles**: Verifica que los clientes vayan a `/catalog` y admins a `/admin`

## 6. Troubleshooting

### Error: "Could not find the 'password_hash' column"
- Asegúrate de haber ejecutado el script `01-create-tables.sql` correctamente
- Verifica que la tabla `users` tenga la columna `password_hash`

### Error: "Email ya está registrado"
- El email ya existe en la base de datos
- Usa otro email o recupera la contraseña

### No puedo iniciar sesión
- Verifica que el usuario tenga `is_active = true`
- Asegúrate de usar el email y contraseña correctos
- Revisa los logs del servidor para más detalles

### No puedo acceder al admin
- Verifica que tu usuario tenga `role = 'admin'` en la tabla users
- Cierra sesión y vuelve a iniciar sesión después de cambiar el rol
- Limpia las cookies del navegador si es necesario

## 7. Seguridad en Producción

Cuando despliegues a producción:

1. **Cambia JWT_SECRET** a un valor seguro y único
2. **Habilita HTTPS** en tu dominio
3. **Configura CORS** apropiadamente
4. **Implementa rate limiting** para prevenir ataques de fuerza bruta
5. **Habilita 2FA** para usuarios administradores (futuro)
6. **Configura backups automáticos** de la base de datos
7. **Monitorea intentos de login fallidos**

## 8. Mantenimiento

### Backup de Base de Datos
Supabase hace backups automáticos, pero puedes hacer backups manuales:
1. Ve a Database > Backups
2. Click en "Create backup"

### Monitoreo
1. Ve a Reports para ver estadísticas de uso
2. Configura alertas para errores críticos
3. Revisa los logs regularmente en Logs Explorer
4. Monitorea la tabla `audit_logs` para actividad sospechosa

### Gestión de Usuarios
- Usa la tabla `audit_logs` para rastrear acciones de usuarios
- Desactiva usuarios sospechosos con `is_active = false`
- Revisa regularmente los usuarios con role='admin'

## Soporte

Si tienes problemas con la configuración:
- Revisa la documentación oficial: https://supabase.com/docs
- Contacta al equipo de desarrollo
- Email: soporte@candycane.com
