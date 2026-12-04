# Contrato de la API de Miaubit · v1

Este documento describe la API que consume la interfaz y que implementa el backend de Cloudflare. El equipo mantiene también la base D1 y el despliegue; los cambios del frontend y del servidor se revisan contra este contrato.

| Parte | Responsable |
| --- | --- |
| Login, registro, diseño y navegación del juego | Frontend de Miaubit |
| Obtener el token de sesión y enviar solicitudes HTTP | `web/account.js` y `shared/api-client.js` |
| Endpoints, validación de sesión, reglas de guardado y base de datos | `server/`, `db/schema.ts` y migraciones de `drizzle/` |
| Identidad, contraseña, Google y Apple | Clerk, integrado en frontend y backend |
| Publicación y comprobación del servicio | `wrangler.jsonc` y `npm run check:deploy` |

La interfaz no accede directamente a D1. El Worker obtiene la identidad de una sesión verificada y realiza las consultas asociadas a esa cuenta. No hay una segunda tabla de contraseñas en el proyecto: esa responsabilidad permanece en Clerk.

## Dirección del servicio

Las tres páginas de entrada (`web/index.html`, `web/aventura.html`, `web/proyectos.html`) contienen:

```html
<meta name="miaubit-api-base" content="">
```

Vacío usa el mismo origen del juego, que es la configuración publicada en Cloudflare. Si en el futuro se separa el servicio, configurar el mismo origen HTTPS en las tres páginas, por ejemplo `https://api.example.com` (dominio ilustrativo). No incluir `/api`, rutas, parámetros, claves ni credenciales. El cliente añade las rutas del contrato. Para desarrollo admite HTTP únicamente en `localhost`, `127.0.0.1` o `[::1]`.

Esta configuración forma parte del build del frontend; no se recibe por parámetros de la URL ni cambia desde un formulario. Los cambios se revisan antes de publicar. No activar el destino nuevo hasta comprobar sus respuestas, CORS y la recuperación del avance existente.

## Identidad y transporte

- `GET /api/auth/config` es público y permite cargar Clerk.
- Las otras rutas requieren `Authorization: Bearer <token de sesión de Clerk>`. El cliente obtiene un token vigente del SDK antes de cada solicitud; no lo guarda en los respaldos.
- El backend verifica la firma, vigencia y origen autorizado del token con la integración oficial de Clerk. Obtiene el usuario desde la sesión verificada. No confía en un `user_id`, correo ni cabecera de identidad enviados por el jugador.
- Asociar el progreso al ID de Clerk. Si la base tiene IDs internos, usar una relación única con ese ID externo. No usar el correo como clave del progreso.
- Las respuestas son JSON con `Content-Type: application/json` y `Cache-Control: no-store`. No usar redirecciones en estas rutas: el cliente las rechaza.
- El cliente conserva la respuesta HTTP original, incluyendo 401, 409 y 503, y admite cancelar solicitudes con `AbortSignal`.

Si el backend tiene un origen diferente, debe atender `OPTIONS` sin exigir una sesión y permitir únicamente los orígenes reales del frontend: el juego publicado y, en desarrollo, `http://127.0.0.1:4173`. Permitir métodos `GET, POST, OPTIONS` y cabeceras `Authorization, Content-Type`; incluir `Vary: Origin` al responder según el origen. El navegador envía el token Bearer, sin cookies al servidor externo. La comprobación del `Origin` de un POST debe admitir el origen del juego, no asumir que es igual al del backend.

Referencia: [solicitudes autenticadas con Clerk](https://clerk.com/docs/guides/development/making-requests), [usuarios de Clerk en una base propia](https://clerk.com/docs/guides/development/webhooks/syncing).

## Configuración del login

`GET /api/auth/config` → HTTP 200:

```json
{
  "provider": "clerk",
  "configured": true,
  "publishableKey": "CLAVE_PUBLICA_REAL_DE_LA_APLICACION_CLERK"
}
```

El valor del ejemplo es un marcador, no una clave válida. Usar la misma aplicación/instancia de Clerk en frontend y backend. Nunca devolver `CLERK_SECRET_KEY`. Si falta la configuración, responder `{ "provider": "clerk", "configured": false, "publishableKey": null }`; el login muestra el estado no disponible y permite probar como invitado.

El proveedor `sites` existe por compatibilidad con el Site anterior. La instalación de Cloudflare usa `clerk`.

## Salud del despliegue

`GET /api/health` → HTTP 200: `{ "status": "ok" }`.

Esta ruta pública comprueba que estén presentes las variables de cuentas y que D1 pueda consultar las columnas necesarias de las tres tablas. Las consultas usan `LIMIT 0`: no leen filas de jugadores ni modifican el avance. Si falta configuración, una columna o el acceso a D1, responde HTTP 503 con `{ "status": "unavailable" }`. No devuelve claves, identificadores de cuentas, detalles SQL ni errores internos. Admite `HEAD` con el mismo estado y sin cuerpo; otros métodos reciben HTTP 405.

Una respuesta correcta no verifica los proveedores sociales de Clerk ni sustituye una prueba de registro y recuperación de progreso con cuenta. Esta ruta pertenece al despliegue Cloudflare; no se añade al Worker antiguo de Sites.

## Misiones

`GET /api/progress` → HTTP 200:

```json
{ "completed": ["m01", "m02"], "lastMission": "m03" }
```

Para un jugador nuevo: `{ "completed": [], "lastMission": null }`. Los IDs válidos son `m01` a `m90`.

`POST /api/progress`, cuerpo JSON:

```json
{ "mission": "m03", "completed": ["m01", "m02", "m03"] }
```

Respuesta HTTP 200: `{ "saved": true }`.

El backend une las misiones recibidas con las existentes; una pestaña antigua no borra finalizaciones nuevas. Cada misión se guarda una sola vez por usuario. Actualiza la última misión con `mission`. No aceptar IDs desconocidos, más de 90 entradas o cuerpos mayores a 12 000 caracteres. El guardado debe ser atómico.

Los logros se calculan en el frontend a partir de `completed`. No requieren una tabla ni un endpoint paralelo.

## Modo Proyecto

`GET /api/projects` → HTTP 200, ejemplo inicial:

```json
{ "state": { "version": 1, "projects": {} }, "version": 0 }
```

Hay dos versiones distintas: `state.version` identifica el formato del documento (actualmente 1); `version` fuera de `state` identifica la revisión almacenada en el servidor y empieza en 0.

`POST /api/projects`, ejemplo mínimo de un proyecto:

```json
{
  "state": {
    "version": 1,
    "projects": {
      "control": {
        "level": 0,
        "done": [],
        "workspace": {
          "name": "Mi control",
          "folders": ["src"],
          "files": { "src/Boton.java": "class Boton {}" }
        }
      }
    }
  },
  "version": 0
}
```

Respuesta HTTP 200: `{ "saved": true, "version": 1 }`. Cada guardado incrementa la revisión. Comprobar y actualizar la revisión en una única operación atómica. Si la revisión recibida ya no es la actual, responder HTTP 409 sin sobrescribir datos. La interfaz conserva el respaldo local y ofrece descargarlo o cargar la versión remota.

Los proyectos admitidos son `control`, `cosecha` y `piloto`. `level` está entre 0 y 4; `done` contiene como máximo cinco índices válidos entre 0 y 4. El documento completo tiene un límite de 500 000 bytes UTF-8. Cada workspace admite un nombre de hasta 30 caracteres, hasta 40 carpetas y 30 archivos Java; cada archivo admite hasta 20 000 caracteres. `workspace.plan` es opcional y contiene hasta 16 valores de texto de hasta 24 caracteres. Las reglas completas de rutas y validación están en `validProjects()` de `server/api.js`.

## Errores y estados

Formato: `{ "error": "Mensaje legible" }`.

| HTTP | Significado para la interfaz |
| --- | --- |
| 400 | Cuerpo o identificadores inválidos |
| 401 | Falta la sesión o ya no es válida |
| 403 | Origen del frontend no autorizado |
| 405 | Método no admitido |
| 409 | Conflicto de revisión de proyectos |
| 413 | Cuerpo demasiado grande |
| 415 | El contenido no es JSON |
| 503 | Configuración o almacenamiento no disponible; se conserva el respaldo y puede reintentarse |

Una cuenta nueva devuelve documentos vacíos con HTTP 200, no 404. Un error no borra ni reemplaza el avance local. El modo invitado permanece en la pestaña y no envía guardados privados ni se importa automáticamente a una cuenta.

## Cambios y publicación

1. Mantener sincronizados el contrato, la validación del servidor y las solicitudes del frontend.
2. Si cambia el esquema, modificar `db/schema.ts` y generar una migración nueva. No editar migraciones ya aplicadas ni cambiar IDs de Clerk de registros existentes.
3. Ejecutar `npm run test:api` para el transporte y `npm run test:accounts` para salud, verificación de sesiones, aislamiento y conflictos de guardado con SQLite real.
4. Revisar migraciones remotas, publicar y ejecutar `npm run check:deploy`; los comandos y sus límites están en [operación del backend](operacion-backend.md).
5. Ante cambios de cuentas o sincronización, comprobar también registro, misión recuperada desde otro dispositivo y conflicto de proyectos con cuentas de prueba. Las comprobaciones automáticas no sustituyen este recorrido real.
