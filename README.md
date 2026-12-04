# Fallos Judiciales

Portal privado para organizar fallos en las carpetas **Extradición**, **Medidas** y **Autos de mérito**, cada una con su subcarpeta **Jurisprudencia**. Los registros y documentos se comparten por medio de Supabase; el bucket de documentos debe permanecer privado.

## Preparar Supabase

1. Crea un proyecto en [supabase.com/dashboard](https://supabase.com/dashboard) e ingresa a **SQL Editor → New query**.
2. Copia y ejecuta el contenido de [`supabase/schema.sql`](supabase/schema.sql). Esto crea la tabla `public.fallos` y el bucket privado `fallos-judiciales`; no crea usuarios ni contraseñas de la aplicación.
3. En **Project Settings → API Keys** copia la **Project URL** y la clave secreta heredada `service_role` (no la clave `anon`/publishable). No compartas esa clave ni la pongas en variables `NEXT_PUBLIC_*`.

## Variables de entorno en Vercel

En **Project → Settings → Environment Variables**, agrega estas variables para Production (y Preview si corresponde):

- `APP_USER`: nombre de usuario de la aplicación.
- `APP_PASSWORD`: contraseña que vas a compartir solo con personas autorizadas. Esta versión usa un único usuario y contraseña compartidos.
- `SESSION_SECRET`: clave aleatoria larga para firmar las sesiones (puedes generar una con `openssl rand -base64 32`).
- `SUPABASE_URL`: Project URL de Supabase.
- `SUPABASE_SERVICE_ROLE_KEY`: clave heredada `service_role` del proyecto Supabase. Se usa solo en endpoints del servidor; nunca es enviada al navegador.

Guarda y vuelve a desplegar la aplicación después de configurar las variables. Las sesiones duran ocho horas.

## Compartir datos y archivos locales

Las cargas nuevas se guardan en Supabase y todos los usuarios que inicien sesión ven la misma lista, pueden editar carátula, tribunal, fecha, sumario y carpeta, y pueden abrir, descargar o eliminar los documentos. Las listas se actualizan automáticamente cada cinco segundos y al volver a la pestaña; no requiere habilitar Supabase Realtime. El bucket no es público: la aplicación consulta sus archivos por endpoints que verifican la cookie de sesión.

Todos los usuarios que comparten `APP_USER` y `APP_PASSWORD` tienen los mismos permisos para editar y borrar. No hay cuentas ni permisos individuales en esta versión.

Si ya hay fallos guardados en el navegador donde se cargaron originalmente, inicia sesión desde **ese mismo navegador, perfil y dirección de la aplicación (dominio)** después de configurar Supabase. Los navegadores aíslan el almacenamiento local por dominio; para que aparezca la migración, publica la actualización sobre el mismo dominio donde estaban los fallos. Aparecerá **Sincronizar fallos locales**. Al ejecutarlo, se envían los metadatos y archivos locales al servidor. La migración es repetible sin crear duplicados, muestra los registros que no pudo copiar y **conserva los datos originales del navegador** como respaldo. No borres los datos del navegador hasta confirmar la sincronización.

Las carpetas locales `EXTRADICION` y `AUTOS DE MERITO` se convierten a sus nombres actuales. Si aparece una carpeta antigua sin equivalente, se muestra como error y queda preservada para decidir su destino; no se reubica automáticamente. La carga está limitada a 4 MB por archivo por el límite de tamaño de las funciones de Vercel.
