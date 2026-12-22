# Backend y publicación de Miaubit

El equipo mantiene un único servicio en Cloudflare: el Worker `miaubit` sirve el juego y la API; D1 `miaubit-progress` guarda los datos. Clerk administra las cuentas. La instalación actual está en <https://miaubit.aventuras-miaubit.workers.dev> y usa **Clerk de desarrollo**. No se cambió de proveedor ni se migró el progreso existente.

## Datos y acceso

| Tabla | Contenido | Identificador |
| --- | --- | --- |
| `learning_progress` | Última misión y fecha del guardado | ID de usuario verificado por Clerk |
| `completed_missions` | Misiones completadas y fecha | Usuario + misión, sin duplicados |
| `project_progress` | Archivos, carpetas, niveles y revisión del taller | ID de usuario verificado por Clerk |

`server/clerk.js` verifica el token antes de atender los datos de una cuenta. `server/api.js` aplica límites y valida el contenido. Los guardados de misiones se unen; los proyectos usan revisión atómica y rechazan con 409 una copia desactualizada. Los logros se derivan de las finalizaciones. No se necesitan contraseñas ni datos de Google/Apple en D1 para estas funciones.

## Publicar desde una copia actualizada

Revisar primero el estado de Git y actualizar `main` sin sobrescribir trabajo local. Instalar las versiones fijadas con `npm ci`. En un equipo nuevo, autorizar Wrangler con `npm run cloudflare -- login`. La autorización se guarda fuera de Git en `.sites-runtime/`.

```sh
npm run test:accounts
npm run test:api
npm run test:navigation
npm run cloudflare -- d1 migrations list miaubit-progress --remote
```

Las comprobaciones completas del motor, mapas, logros, proyectos, Java y ambos builds están en GitHub Actions. Publicar una revisión cuyo CI haya terminado correctamente.

Si hay migraciones pendientes, revisar el SQL nuevo y preservar una copia antes de aplicarlo. No recrear la base ni modificar las migraciones ya ejecutadas. D1 dispone de [Time Travel para restauración](https://developers.cloudflare.com/d1/reference/time-travel/) y de [exportación de datos](https://developers.cloudflare.com/d1/best-practices/import-export-data/). Las copias con progreso de usuarios deben permanecer privadas, fuera de Git.

```sh
# Solo cuando existen migraciones nuevas revisadas:
npm run cloudflare -- d1 migrations apply miaubit-progress --remote

# Publicación y comprobación de la instalación actual:
npm run deploy:cloudflare
npm run check:deploy
```

`deploy:cloudflare` construye automáticamente el frontend mediante Wrangler y publica el Worker con los bindings existentes. Los secretos no se incluyen en el build ni en Git. El despliegue se ejecuta manualmente con la autorización local; GitHub Actions valida el código, pero no publica versiones automáticamente.

## Comprobación de una versión

`npm run check:deploy` hace solicitudes de lectura al sitio publicado: salud de D1, configuración pública de Clerk, rechazo anónimo de progreso y proyectos, entrada con los tres modos y archivo PNG de la marca. No crea cuentas ni modifica avances. Para otra instalación: `npm run check:deploy -- https://origen-del-juego.example`.

`GET /api/health` y `HEAD /api/health` comprueban configuración presente y las columnas utilizadas por la API, sin leer filas personales. Devuelven 200 cuando están disponibles y 503 si no lo están. Esta comprobación no certifica el acceso a Google/Apple ni las credenciales externas de Clerk. No incluirla en consultas por fotograma ni en un sondeo frecuente desde cada jugador.

Después de cambios de autenticación o persistencia, completar con una cuenta de prueba el recorrido de registro, acceso, misión guardada, recuperación en otro navegador y cierre de sesión. Comprobar el conflicto de código entre dos pestañas y la recuperación después de un corte de conexión.

## Vista previa al compartir

La entrada, la aventura y el Modo Proyecto incluyen etiquetas Open Graph y Twitter Card directamente en el HTML. La portada pixel art del último tráiler se sirve públicamente en `/assets/miaubit-social-v1.png`, con dimensiones nativas de 960 × 540. Leer la tarjeta y la imagen no requiere una cuenta. Los enlaces canónicos conservan solo la página, sin parámetros de invitado, registro ni campaña.

Si cambia el dominio, actualizar las URLs absolutas de estas etiquetas y las pruebas de recursos. Al sustituir la portada, usar un nombre de archivo nuevo para distinguirla de imágenes almacenadas por las aplicaciones de mensajería. El tamaño y formato de la tarjeta dependen de cada aplicación y de los ajustes de quien comparte.

`node tests/assets.mjs`, después de `npm run build`, comprueba la respuesta anónima de la portada, sus bytes y dimensiones, y las etiquetas entregadas a un agente de WhatsApp en las tres páginas.

## Antes del lanzamiento definitivo

La instancia de desarrollo permite preparar y probar el juego con la dirección gratuita actual. Para activar Clerk en producción hace falta un dominio propio con DNS y configurar las credenciales OAuth de los proveedores. Los usuarios de desarrollo no se copian automáticamente a la instancia de producción: planificar esa transición antes de invitar a jugadores a crear cuentas definitivas. Seguir la [guía oficial de producción de Clerk](https://clerk.com/docs/guides/development/deployment/production).
