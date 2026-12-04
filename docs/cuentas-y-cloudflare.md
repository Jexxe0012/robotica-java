# Cuentas de jugadores y despliegue independiente

Esta integración usa **Clerk** para registro, inicio de sesión con correo o nombre de usuario y conexión con Google y Apple. **Cloudflare Workers** sirve la API y los archivos estáticos, y **D1** guarda el avance. No requiere una cuenta de ChatGPT para jugar en este despliegue.

## Estado de esta entrega

La integración de cuentas ya está incorporada en `main`. Los integrantes crearon las cuentas de Cloudflare y Clerk y eligieron correo, nombre de usuario, Google y Apple. La aplicación existente de Clerk **Miaubit** quedó enlazada mediante el CLI oficial; las claves de desarrollo están en `.env` (ignorado por Git) y en los secretos del Worker. Se creó la base `miaubit-progress` y se aplicaron las dos migraciones. No se migraron datos del Site privado.

La dirección gratuita elegida para las pruebas es <https://miaubit.aventuras-miaubit.workers.dev>. El subdominio de cuenta de Workers se puede cambiar desde Workers & Pages; al hacerlo, todas las rutas `workers.dev` de esa cuenta usan el nuevo nombre y la dirección anterior deja de funcionar. Actualiza `APP_ORIGIN` en `wrangler.jsonc`, vuelve a publicar y comprueba el origen de Clerk. Esta instalación usa la instancia **de desarrollo** de Clerk: no equivale a configurar su instancia de producción. La pantalla muestra esa condición. Se verificaron en el navegador los formularios reales: acceso con correo o usuario, botones Google y Apple y registro con usuario, correo y contraseña. También se verificó el servidor publicado con una cuenta técnica temporal, dos sesiones independientes emitidas por el frontend de Clerk, restauración de misiones y código de proyectos y rechazo de un guardado de proyecto desactualizado. La cuenta técnica, sus sesiones y sus datos en D1 se retiraron al terminar. Los integrantes deben comprobar la autorización de sus propias cuentas de Google/Apple y el flujo en sus dispositivos antes del evento.

## Crear y configurar Clerk

1. Crear una cuenta en <https://dashboard.clerk.com/> y una aplicación llamada **Miaubit**.
2. Activar las opciones deseadas de correo, nombre de usuario y contraseña y las conexiones sociales de Google y Apple. Las opciones visibles en el formulario dependen de esa configuración real; no se dibujan botones que simulen conexiones no configuradas.
3. Para probar localmente, usar la instancia de desarrollo y copiar `.env.example` a `.env`. Completar `CLERK_PUBLISHABLE_KEY` y `CLERK_SECRET_KEY` en ese archivo, desde el panel de Clerk. Mantener `APP_ORIGIN=http://127.0.0.1:4173`.
4. Ejecutar `npm run dev` y abrir <http://127.0.0.1:4173/>. Comprobar correo, registro y Google con cuentas reales de prueba.
5. Para producción, crear/configurar la instancia de producción de Clerk para el dominio final. Google requiere credenciales OAuth propias de Google Cloud en producción; las credenciales compartidas de desarrollo sirven para las pruebas. Registrar las URLs y dominios que indique el panel de Clerk. No presentar una instancia de desarrollo como lanzamiento de producción.

Apple también necesita credenciales propias y una cuenta de Apple Developer para su configuración de producción. Activar su botón en la instancia de desarrollo no completa esa configuración. Referencia: [conexión con Apple](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/apple).

La clave pública se entrega al navegador mediante `GET /api/auth/config`. La clave secreta permanece en el servidor. `CLERK_JWT_KEY` es opcional y contiene la clave pública PEM para verificar las firmas sin una consulta de claves en cada instancia. El SDK de backend fijado también requiere `CLERK_SECRET_KEY`.

Referencias oficiales: [inicio con JavaScript](https://clerk.com/docs/js-frontend/getting-started/quickstart), [conexiones sociales](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/overview), [Google](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/google).

## Publicar en Cloudflare

Desde una cuenta de Cloudflare creada por los integrantes:

```sh
npm run cloudflare -- login
npm run cloudflare -- d1 create miaubit-progress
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

Configurar `APP_ORIGIN` con el origen HTTPS exacto del juego, sin ruta, tanto para las verificaciones del servidor como para la configuración de dominios de Clerk. `CLERK_PUBLISHABLE_KEY` y `CLERK_SECRET_KEY` ya están configuradas como secretos del Worker. Para otra instalación, la pública también puede ser una variable de runtime; la clave secreta siempre se configura como secreto:

```sh
npm run cloudflare -- secret put CLERK_SECRET_KEY
npm run cloudflare -- d1 migrations apply miaubit-progress --remote
npm run deploy:cloudflare
```

El comando de secreto pide el valor de forma interactiva. Nunca ponerlo en argumentos, commits, capturas ni mensajes. Las variables/secrets también pueden configurarse desde el panel del Worker. Publicar con los valores definitivos aplicados y verificar el origen real. `npm run deploy:cloudflare` ejecuta el build automáticamente mediante Wrangler. `npm run deploy:cloudflare -- --dry-run` solo construye y valida el paquete, sin publicarlo. Los comandos npm usan `scripts/cloudflare.mjs` para reutilizar la autorización local de Wrangler en `.sites-runtime/cloudflare-config`, excluida de Git. En otro equipo, iniciar sesión de nuevo con `npm run cloudflare -- login`.

`npm run build:cloudflare` produce los recursos en `dist/public`. Phaser y las ilustraciones son archivos estáticos, separados del Worker. `/api/*` y las redirecciones antiguas `/cuenta` y `/cuenta.html` pasan primero por el servidor. El comando `npm run build` conserva el formato anterior de OpenAI Sites para la instalación existente.

## Entrada al juego

La presentación del login reutiliza el paisaje original de las Pléyades y el retrato de Miaubit. El violeta de la marca conserva los colores del personaje; las acciones del formulario mantienen el ámbar y el verde oscuro del juego. En móvil la marca y el formulario preceden al paisaje, y los controles usan tipografía de lectura. La cuadrícula decorativa del tema general se desactiva en esta página.

`/` sirve el login y registro. Una sesión activa muestra el menú principal, con Modo Historia, Modo Proyecto y Logros. El retorno predeterminado del login y registro es `/?menu=1`; `/?manage=1` permite consultar la cuenta o cerrar sesión. El mapa, las misiones y los proyectos esperan la comprobación de acceso antes de mostrarse. Los enlaces directos conservan su destino al solicitar el login; se admiten únicamente destinos del propio juego para impedir redirecciones externas.

**Probar el juego sin cuenta** permite entrar explícitamente como invitado durante esa pestaña y elegir entre las mismas tres opciones. El menú no se muestra a un visitante sin sesión únicamente por pedir `?menu=1`. Su avance sigue en `sessionStorage`, separado del guardado de las cuentas. Cerrar sesión elimina esa autorización de invitado y vuelve al login. `/cuenta.html` y `/cuenta` redirigen a la nueva entrada sin perder los parámetros.

El destino de las solicitudes del frontend está centralizado en `shared/api-client.js`. La meta `miaubit-api-base` de las tres páginas de entrada queda vacía para usar el Worker actual, mantenido por el equipo junto con D1 y el despliegue. El [contrato de la API](backend-contract.md) describe los endpoints y las reglas de guardado; la [guía de operación](operacion-backend.md) explica cómo comprobar y publicar el servicio.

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

Antes de compartir el enlace, completar estas pruebas con las cuentas y el dominio reales: crear cuenta con correo, entrar con Google, cerrar sesión, volver a entrar, completar una misión en un equipo y recuperarla en otro, comprobar los proyectos y probar un corte de conexión. La validación técnica del servidor ya se realizó con sesiones temporales; la comprobación de Google/Apple y del uso en dispositivos reales corresponde a los integrantes.
