# Cuentas de jugadores y despliegue independiente

Esta integración usa **Clerk** para registro, inicio de sesión con correo y conexión con Google. **Cloudflare Workers** sirve la API y los archivos estáticos, y **D1** guarda el avance. No requiere una cuenta de ChatGPT para jugar en este despliegue.

## Estado de esta entrega

El código está preparado en `feat/clerk-player-accounts`. Falta crear las cuentas de Cloudflare y Clerk, configurar sus valores y publicar. No se crearon cuentas externas, no hay secretos en el repositorio y no se migraron datos del Site privado. Hasta configurar Clerk, la interfaz permite probar el juego como invitado y muestra que las cuentas todavía no están disponibles.

## Crear y configurar Clerk

1. Crear una cuenta en <https://dashboard.clerk.com/> y una aplicación llamada **Miaubit**.
2. Activar **Email** con contraseña y **Google** como conexión social habilitada para registro e inicio de sesión. Las opciones visibles en el formulario dependen de esa configuración real.
3. Para probar localmente, usar la instancia de desarrollo y copiar `.env.example` a `.env`. Completar `CLERK_PUBLISHABLE_KEY` y `CLERK_SECRET_KEY` en ese archivo, desde el panel de Clerk. Mantener `APP_ORIGIN=http://127.0.0.1:4173`.
4. Ejecutar `npm run dev` y abrir <http://127.0.0.1:4173/cuenta.html>. Comprobar correo, registro y Google con cuentas reales de prueba.
5. Para producción, crear/configurar la instancia de producción de Clerk para el dominio final. Google requiere credenciales OAuth propias de Google Cloud en producción; las credenciales compartidas de desarrollo sirven para las pruebas. Registrar las URLs y dominios que indique el panel de Clerk. No presentar una instancia de desarrollo como lanzamiento de producción.

La clave pública se entrega al navegador mediante `GET /api/auth/config`. La clave secreta permanece en el servidor. `CLERK_JWT_KEY` es opcional y contiene la clave pública PEM para verificar las firmas sin una consulta de claves en cada instancia. El SDK de backend fijado también requiere `CLERK_SECRET_KEY`.

Referencias oficiales: [inicio con JavaScript](https://clerk.com/docs/js-frontend/getting-started/quickstart), [conexiones sociales](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/overview), [Google](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/google).

## Publicar en Cloudflare

Desde una cuenta de Cloudflare creada por los integrantes:

```sh
npx wrangler login
npx wrangler d1 create miaubit-progress
```

Copiar el **database_id real** devuelto por el segundo comando a `wrangler.jsonc`, sustituyendo el arreglo vacío por el binding siguiente. No inventar un identificador:

```json
"d1_databases": [{
  "binding": "DB",
  "database_name": "miaubit-progress",
  "database_id": "ID_REAL_DEVUELTO_POR_CLOUDFLARE",
  "migrations_dir": "drizzle"
}]
```

Configurar `APP_ORIGIN` con el origen HTTPS exacto del juego, sin ruta, tanto para las verificaciones del servidor como para la configuración de dominios de Clerk. Poner la clave pública en las variables de runtime de Cloudflare (`CLERK_PUBLISHABLE_KEY`); la clave secreta se configura como secreto:

```sh
npx wrangler secret put CLERK_SECRET_KEY
npx wrangler d1 migrations apply miaubit-progress --remote
npm run deploy:cloudflare
```

El comando de secreto pide el valor de forma interactiva. Nunca ponerlo en argumentos, commits, capturas ni mensajes. Las variables/secrets también pueden configurarse desde el panel del Worker. Publicar con los valores definitivos aplicados y verificar el origen real. `npm run deploy:cloudflare` ejecuta el build automáticamente mediante Wrangler. `npx wrangler deploy --dry-run` solo construye y valida el paquete, sin publicarlo.

`npm run build:cloudflare` produce los recursos en `dist/public`. Phaser y las ilustraciones son archivos estáticos, separados del Worker. Solo `/api/*` pasa primero por el servidor. El comando `npm run build` conserva el formato anterior de OpenAI Sites para la instalación existente.

## Identidad, persistencia y recuperación

- El backend verifica la firma, vigencia y origen autorizado del token con el SDK oficial de Clerk. Acepta exclusivamente sesiones de usuario. El ID se obtiene de la sesión verificada, nunca del cuerpo enviado por el navegador ni de las antiguas cabeceras de Sites.
- `completed_missions` conserva las finalizaciones como un conjunto: un guardado antiguo no borra misiones resueltas. `learning_progress` guarda la última misión seleccionada. Los logros se calculan a partir de esas finalizaciones.
- Cada cuenta tiene un respaldo local distinto, con los cambios pendientes. Cuando vuelve la conexión se intenta sincronizar. Los tokens no se escriben en el respaldo del juego; su administración corresponde al SDK de Clerk.
- El modo invitado conserva el avance en `sessionStorage`, únicamente en esa pestaña. Se indica que hay que entrar **antes de empezar** para guardarlo con cuenta. El progreso invitado no se incorpora automáticamente a otra cuenta, para evitar mezclar jugadores en un equipo compartido.
- `project_progress` guarda el código, carpetas y niveles de los tres proyectos. Cada documento tiene una versión. Un guardado desde otra pestaña/dispositivo con una versión antigua recibe HTTP 409: se conserva su copia local y se ofrecen descargarla y cargar la versión de la cuenta.
- Los antiguos proyectos de `miaubit-proyectos-v1` se conservan. **Importar proyectos anteriores de este navegador** los incorpora explícitamente a la cuenta actual, sin reemplazar proyectos que ya existan allí. Antes de usarlo en un equipo compartido, comprobar de quién son esos proyectos.
- El ID de un usuario en el Site anterior no coincide con el de Clerk. La migración del progreso histórico entre ambos requiere vincular cuentas con consentimiento explícito; no se asocian registros solo por conocer un correo.
- El guardado de aventura cubre finalizaciones y última misión. Los borradores de código no enviados de las 90 misiones siguen siendo de la sesión; el código del Modo Proyecto sí se sincroniza.
- El contenido educativo y las soluciones siguen siendo públicos para el navegador. Este guardado no convierte el juego en un sistema de exámenes ni protege puntuaciones contra modificaciones del propio cliente.

## Verificación previa al evento

`npm run test:accounts` usa firmas RSA reales de prueba y el SDK de Clerk, con SQLite real, para comprobar rechazo de tokens falsos/vencidos, origen incorrecto y suplantación por cabeceras, aislamiento entre usuarios, acumulación de misiones, control de versiones de proyectos y respaldos separados.

Antes de compartir el enlace, completar estas pruebas con las cuentas y el dominio reales: crear cuenta con correo, entrar con Google, cerrar sesión, volver a entrar, completar una misión en un equipo y recuperarla en otro, comprobar los proyectos y probar un corte de conexión. Esas pruebas externas quedan pendientes hasta disponer de las cuentas y sus valores.
