# Fallos Judiciales

Portal privado para organizar fallos en las carpetas **Extradición**, **Medidas** y **Autos de mérito**, cada una con su subcarpeta **Jurisprudencia**.

Despliegue: https://website-analysis-kappa.vercel.app/

## Acceso

El inicio de sesión existente requiere configurar estas variables de entorno en el servidor o proveedor de despliegue:

- `APP_USER`: usuario autorizado.
- `APP_PASSWORD`: contraseña autorizada.
- `SESSION_SECRET`: clave aleatoria de firma de sesiones. Si no se define, la aplicación usa `APP_PASSWORD`.

No hay credenciales predeterminadas. Sin `APP_USER` y `APP_PASSWORD`, el acceso queda cerrado y el formulario informa que falta configurar el servidor. Las sesiones duran ocho horas.

## Almacenamiento actual

Los datos y archivos se guardan en el navegador que los carga (`localStorage` e IndexedDB). No se sincronizan entre dispositivos ni usuarios y no hay actualmente una base de datos o almacenamiento de archivos compartido en el servidor. Para compartir fallos entre usuarios o conservarlos centralmente, hace falta definir y conectar un servicio de almacenamiento protegido.
