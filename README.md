# Las aventuras de Miaubit · Java, lógica y POO

Aventura educativa en español con **90 misiones**, construida a partir de la primera versión Huerto Java. Se aprende a leer, predecir, ordenar, depurar y escribir código, con Miaubit en un entorno 2D pixel art y un inspector de variables, objetos, referencias y llamadas.

La identidad del sitio usa el símbolo de Miaubit y el nombre **Las aventuras de Miaubit** en el acceso, la historia y los proyectos. Consulta los [archivos y criterios de la marca](docs/branding.md).

El [workshop de IxDF San Salvador del 5 de diciembre de 2026](docs/workshop-ixdf.md) cuenta con enlaces directos a las rondas y una tarjeta descargable del evento desde el menú después de iniciar sesión.

La integración de **cuentas propias con Clerk** y el despliegue independiente en **Cloudflare Workers + D1** incorpora registro, acceso con correo o nombre de usuario, Google y Apple, respaldos separados por cuenta y sincronización de misiones y proyectos. El [sitio de pruebas para el evento](https://miaubit.aventuras-miaubit.workers.dev) usa la instancia de desarrollo de Clerk. Consulta [configuración, arquitectura y verificación del login](docs/cuentas-y-cloudflare.md).

El equipo mantiene el proyecto completo: interfaz, API, base de datos y despliegue. El backend utiliza Workers y D1; Clerk administra la identidad y las contraseñas. El [contrato de integración](docs/backend-contract.md) detalla endpoints, formatos, identidad, revisiones y pruebas. `shared/api-client.js` centraliza las solicitudes al mismo origen del juego. Consulta la [operación y publicación del backend](docs/operacion-backend.md) para comprobar el esquema y verificar una versión desplegada.

- **Repositorio:** [Jexxe0012/robotica-java](https://github.com/Jexxe0012/robotica-java).
- **Juego con cuentas propias:** [Abrir Miaubit](https://miaubit.aventuras-miaubit.workers.dev).
- **Instalación anterior privada:** [OpenAI Sites](https://huerto-java-josue.sandobaljosue16.chatgpt.site).
- **Comprobaciones automáticas:** [GitHub Actions](https://github.com/Jexxe0012/robotica-java/actions).

El proyecto enseña Java, mientras que la aplicación web y el intérprete están implementados en JavaScript. Phaser 4 renderiza el tablero 2D; el intérprete Java sigue determinando los movimientos y el resultado de cada misión. Los ejercicios descargables se ejecutan con un JDK real. No requiere Minecraft ni un servidor de Minecraft.

## La expedición de Miaubit

El juego abre primero el **login**, con opciones para iniciar sesión, crear una cuenta o probar como invitado. Después aparece un menú para elegir **Modo Historia**, **Modo Proyecto** o **Logros**. Una sesión activa abre ese menú sin repetir el formulario. Modo Historia recupera la región de la última misión guardada. La cabecera reúne el acceso a la cuenta, Modo Proyecto y la colección de **22 logros**. Los logros reconocen el avance real: primeras misiones, tipos de reto, regiones completadas, proyectos y las 20 misiones de POO. Las cuentas con progreso previo los reciben retroactivamente. Consulta el [modelo, los requisitos y la navegación de inicio y logros](docs/home-and-achievements.md).

El **Modo Proyecto** se abre desde el menú principal o la cabecera del juego y se desbloquea al completar las 90 misiones. Propone tres proyectos por niveles para integrar lo aprendido construyendo programas completos con Miaubit, sin introducir Java que no aparezca en las misiones. Su taller permite crear carpetas y archivos, programar con errores ubicados por archivo y línea, y ejecutar con el mismo intérprete, viendo a Miaubit caminar en un escenario propio. Sus tres proyectos se juegan completos: El control de Miaubit, que termina con un control virtual dibujado desde las clases del jugador; La cosecha de cristales, que lo convierte en un juego con marcador, energía y meta; y Piloto automático, que empieza con un plano de clases y termina con Luna patrullando sola mientras Miaubit sigue el control. El generador del arte de Miaubit está en `tools/miaubit-arte/`. Vive en `web/proyectos.html` y `web/proyectos/`, separado del modo aventura, consulta el progreso existente y sincroniza el avance y el código de proyectos con la cuenta. Consulta el [diseño, las reglas y las etapas del Modo Proyecto](docs/modo-proyecto.md).

La interfaz presenta un camino de diez misiones por capítulo, ilustraciones pixel art y Miaubit como personaje del escenario. El mapa incluye las 90 misiones originales, permite explorar cualquier capítulo y marca las finalizaciones reales del usuario. La aventura utiliza los estados del intérprete para animar a los robots.

Los **nueve capítulos** incorporan escenarios editables en formato Tiled, historias para sus diez misiones y luces que se restauran con las finalizaciones reales. Cada región tiene terreno, paleta y edificios propios: desde el archivo del Valle de Cristal hasta el observatorio de las Pléyades. La restauración completa requiere resolver las diez misiones de la región. La cámara permite ver el mapa, seguir a Miaubit o concentrarse en el área de programación. En móvil los controles de ejecución permanecen a mano; el cuaderno se abre desde **Entender el código**. El sonido es opcional y comienza apagado. Consulta la [arquitectura, edición de mapas y comprobaciones de la campaña](docs/campaign-adventure.md).

Para ejecutar el juego localmente después de clonar el repositorio:

```sh
git switch main
npm ci
npm run dev
```

Abrir `http://127.0.0.1:4173/` para iniciar sesión o registrarse. `/aventura.html#map-6` abre un capítulo, `/aventura.html#m51` una misión y `/aventura.html#logros` la colección. Los enlaces antiguos de la raíz conservan su destino al entrar. La marca de la cabecera vuelve al menú principal (`/?menu=1`); `/?manage=1` permite consultar la cuenta o cerrar sesión. Escape o **Mapa de capítulos** vuelve al camino y pausa la ejecución. **Pausar**, **Continuar**, **Paso a paso** y **Reiniciar prueba** permiten observar los cambios. La opción **Coordenadas** muestra las posiciones sin recargar la escena.

`web/journey.js` se ocupa del camino de capítulos, la navegación, el HUD y la lista de casillas accesible. La interfaz se conecta directamente con una única escena reutilizable en `web/adventure-scene.js`: carga las capas de la región, marca destinos y estaciones, y anima los objetos robot entre posiciones. Los personajes creados por Java conservan su identidad visual; los objetos que no son robots aparecen en el inspector. El tablero se puede inspeccionar con el ratón, el tacto o las flechas del teclado. El motor entrega instantáneas del estado después de cada instrucción; Phaser solo las presenta y nunca ejecuta Java. Un reinicio coloca a los personajes en el estado inicial. El movimiento reducido del sistema desactiva las animaciones. El panel «Objetos y variables» permite inspeccionar la POO en cualquier misión. La rueda y los gestos verticales sobre el tablero desplazan la página.

El paquete `phaser` se fija en `package-lock.json`; el build publica su distribución minificada junto con el Worker, sin descargarla desde un CDN al abrir el juego. Para desarrollo local, `scripts/dev.mjs` sirve esa distribución desde `node_modules`. Se conserva la licencia MIT de Phaser en `web/assets/PHASER-LICENSE.txt`.

Cada capítulo tiene un paisaje pixel art y una ruta propios. `web/worlds.js` define las nueve regiones: nombre, imagen, texto alternativo, diez posiciones de misiones y acentos de color. `web/worlds.css` adapta el mapa y el tablero a cada región. Los puntos del camino se superponen como botones accesibles; no forman parte de la ilustración. En móvil, los capítulos se recorren en una barra horizontal.

La interfaz utiliza una paleta de fantasía oscura: negro verdoso, bosque, jade y ámbar, con acentos propios por región. `web/retro.css` añade tipografía pixel, marcos con relieve, progreso segmentado y textura estática sobre los paisajes. Las acciones principales del mapa y de la misión usan un relleno ámbar. Los controles secundarios mantienen superficies oscuras. Las lecciones y el código usan tipografías de lectura y no llevan filtros ni líneas de pantalla. La fuente variable Pixelify Sans se sirve desde `web/assets/fonts/`, junto con su licencia OFL, sin depender de una descarga externa al abrir el juego. El cuaderno de Miaubit explica cada capítulo en lenguaje sencillo, conecta la idea con la misión actual y permite desplegar definiciones de las palabras y símbolos presentes en el código. Consulta la [paleta y los criterios de presentación](docs/retro-theme.md).

Miaubit es un gato robótico de cuerda, plateado y violeta, con ojos y llave dorados. Su retrato transparente conserva el nombre de archivo `web/assets/atlas-crt.png`; `web/assets/atlas-directions.png` contiene sus cuatro orientaciones en una hoja 2 × 2. El motor mantiene las direcciones este (0), sur (1), oeste (2) y norte (3). Girar cambia la orientación sin desplazar al personaje. La escena selecciona cada orientación directamente con Phaser; el renderizador CSS del personaje anterior se retiró.

Los nueve paisajes originales de `web/assets/maps/` se generaron con ImageGen, tomando referencias de Re:Zero buscadas en Pinterest, y se distribuyen como WebP de 1024 × 683. Estos paisajes ambientan la selección de misiones y el retrato de Miaubit. Los escenarios de ejecución usan los nueve mapas de mosaicos originales en JSON y SVG, con distribución distinta por región. Las coordenadas del tablero siguen siendo 6 × 5 y dependen del intérprete. Consulta la [dirección visual, regiones y referencias](docs/art-direction.md) y los [prompts completos de los paisajes](docs/art-prompts.json).

El build incorpora PNG y WebP como recursos binarios del Worker y conserva sus tipos MIME; el servidor local sirve los mismos archivos. Verificar el empaquetado con `npm run build` y después `node tests/assets.mjs`. Las comprobaciones incluyen nueve imágenes distintas, nueve rutas de diez puntos y las respuestas GET/HEAD. El motor Java, los evaluadores, los borradores de sesión y el contrato de persistencia se conservan.

El cambio de capítulo prepara y decodifica el paisaje antes de mostrarlo, anticipa la región siguiente y conserva hasta tres imágenes preparadas. Las URLs versionadas permiten reutilizar los recursos en la caché privada del navegador sin conservar versiones antiguas después de una publicación. Phaser detiene su bucle en el selector de capítulos. Consulta la [medición de rendimiento y la limpieza realizada](docs/performance.md).

## Arquitectura técnica

| Capa | Tecnología | Responsabilidad |
| --- | --- | --- |
| Interfaz | HTML semántico, CSS adaptable y JavaScript sin framework | Editor, bloques ordenables, mapa, inspector, pistas y navegación |
| Aventura visual | Phaser, `web/adventure-scene.js`, `web/campaign.js`, Tiled JSON y SVG | Nueve escenarios, historias, restauración por capítulo, personajes y HUD conectados a la traza |
| Motor educativo | Analizador e intérprete propios en JavaScript | Interpretar el subconjunto de Java, verificar operaciones y generar estados de ejecución |
| Contenido y evaluación | Datos y funciones en `web/lessons.js` | Definir las 90 misiones, sus estados iniciales, soluciones de referencia y objetivos |
| Acceso y logros | `web/account.js`, `shared/entry-routes.js`, `web/achievements.js` y `web/game-hub.js` | Login inicial, retorno seguro al juego, colección y desbloqueos derivados de las finalizaciones reales |
| Guía didáctica | Generador de explicaciones en `web/lessons.js`, renderizado en `web/app.js` | Explicar cada concepto con palabras simples, relacionarlo con la misión y definir los símbolos que aparecen en su código |
| Exportación | Generador de código Java en `web/export.js` | Construir `Mision.java`, con las clases del alumno y la API del robot |
| Backend | Cloudflare Worker con API Fetch y SDK de Clerk | Servir los recursos web, verificar sesiones y atender progreso, proyectos y salud del servicio |
| Persistencia | Cloudflare D1, compatible con SQLite | Guardar finalizaciones, última misión y código de proyectos por ID de Clerk |
| Esquema | Drizzle ORM y Drizzle Kit | Definir tablas y generar migraciones; las consultas de la API usan D1 directamente |
| Desarrollo y pruebas | Node.js 24 y SQLite integrado; JDK 21 para integración | Vista previa, pruebas, compilación de las exportaciones y build |
| Publicación | Cloudflare Workers; OpenAI Sites para la instalación anterior | Servir el juego y la API, con cuentas Clerk y persistencia D1 en Cloudflare |

```mermaid
flowchart LR
  Codigo[Programa del alumno] --> Parser[Tokens y árbol de instrucciones]
  Parser --> Motor[Intérprete con límites]
  Motor --> Traza[Estados de ejecución]
  Traza --> Interfaz[Mapa e inspector]
  Traza --> Evaluador[Evaluador de la misión]
  Evaluador --> API[API de progreso]
  API --> D1[(D1 por usuario)]
  Codigo --> Exportador[Generador Mision.java]
  Exportador --> JDK[Compilador y ejecución Java]
```

### Cómo se ejecuta un programa

1. El analizador convierte el texto en tokens y después en un árbol de sintaxis con declaraciones, expresiones, condiciones, bucles, métodos y clases.
2. El intérprete mantiene ámbitos de variables, una pila de llamadas y un conjunto de objetos. Cada objeto conserva su identidad, atributos y, si es un robot, posición, orientación, energía y carga.
3. Los métodos generadores registran estados después de las operaciones relevantes. Una prueba calcula su traza con límites antes de reproducirla; los botones paso a paso y ejecutar recorren esos estados.
4. La interfaz muestra la línea ejecutada, las variables en alcance y los objetos. Dos referencias al mismo objeto muestran el mismo identificador, por ejemplo `Contador #2`.
5. El evaluador comprueba el estado final, la consola y, en ciertos retos, construcciones requeridas. En las misiones de predicción también compara la respuesta elegida.
6. Una misión resuelta añade su identificador al avance y solicita el guardado al servidor.

La POO se modela en el motor: constructores e inicialización, referencias por valor, acceso `private`, composición, búsqueda de métodos heredados y despacho según la clase real del objeto. Las interfaces sirven como tipos de referencia y contratos del recorrido. El motor es una herramienta didáctica; no reproduce todas las verificaciones estáticas de `javac`.

La evaluación es formativa. Las soluciones y reglas están en el código enviado al navegador; no es un sistema de exámenes ni una tabla de puntuaciones protegida contra modificaciones del cliente.

### Organización del código

```text
miaubit/
├── .github/workflows/ci.yml   # Pruebas y build en GitHub
├── .openai/hosting.json       # Identidad del Site y binding lógico DB
├── db/schema.ts              # Definiciones Drizzle de las tablas
├── drizzle/                  # Migraciones SQL y metadatos versionados
├── scripts/
│   ├── build.mjs              # Genera el Worker con los recursos embebidos
│   ├── static-assets.mjs      # Tipos MIME, versión y ETag de recursos
│   ├── create-alba-map.mjs    # Generador editable del primer escenario
│   ├── create-campaign-maps.mjs # Generador de las demás regiones
│   └── dev.mjs                # Servidor local con SQLite
├── server/
│   ├── api.js                 # API de progreso y validación de solicitudes
│   └── static.js              # Recursos, caché privada y respuestas condicionales
├── tests/
│   ├── check.mjs              # Misiones, semántica del motor y persistencia
│   ├── java.mjs               # Compila y ejecuta las 90 exportaciones
│   ├── adventure.mjs          # Nueve mapas, narración y progreso por capítulo
│   ├── achievements.mjs       # Umbrales, regiones, POO y continuación
│   └── assets.mjs             # Recursos binarios y respuestas HTTP del Worker
└── web/
    ├── index.html             # Login, registro y entrada como invitado
    ├── aventura.html          # Mapa, misiones y controles accesibles
    ├── styles.css             # Diseño de escritorio y móvil
    ├── app.js                 # Interacciones, reproducción y sincronización
    ├── journey.js             # Camino de niveles, navegación y casillas accesibles
    ├── worlds.js              # Regiones, paisajes, rutas y acentos
    ├── worlds.css             # Presentación de las regiones y navegación móvil
    ├── assets.js              # URLs versionadas en producción
    ├── landscapes.js          # Preparación, carga anticipada y reutilización de paisajes
    ├── campaign.js            # Historias, paletas y progreso de las nueve regiones
    ├── achievements.js        # Catálogo y cálculo de los 22 logros
    ├── game-hub.js            # Colección, filtros y avisos
    ├── game-hub.css           # Colección y emblemas de fantasía retro
    ├── adventure-scene.js     # Escena Phaser, sprites y cámara
    ├── adventure-ui.js        # Historia, cuaderno y controles móviles
    ├── adventure-audio.js     # Sonidos opcionales sintetizados
    ├── adventure.css          # Presentación de la aventura
    ├── phaser-world.css       # Superficie del escenario y lista accesible
    ├── retro.css              # Tipografía pixel, marcos, texturas y estados oscuros
    ├── learning-guide.css     # Bitácora por nivel y glosario contextual
    ├── assets/                # Retrato, sprites, paisajes WebP, mapas Tiled y mosaicos
    ├── engine.js              # Parser, ámbitos, objetos e intérprete
    ├── lessons.js             # Capítulos, misiones, evaluación y guía de conceptos
    └── export.js              # Código Java completo para descargar
```

`dist/`, `node_modules/` y `.sites-runtime/` son artefactos locales y no se suben al repositorio. `.sites-runtime/` puede contener la base local, exportaciones de prueba y un JDK portátil. El manifiesto de hosting contiene identificadores de configuración; no contiene credenciales.

## Recorrido

| Misiones | Capítulo | Conceptos |
| --- | --- | --- |
| 1–10 | Secuencias | Estado, orden de instrucciones, movimientos y consola |
| 11–20 | Variables y tipos | Asignación, int, double, boolean, String, operaciones |
| 21–30 | Decisiones | if/else, comparaciones, &&, \|\|, !, cortocircuito y null |
| 31–40 | Bucles | for, while, acumuladores, límites, break, continue, anidación |
| 41–50 | Métodos | Parámetros, argumentos, paso por valor, return y descomposición |
| 51–60 | POO: objetos | Clases, constructores, this, identidad, referencias y composición |
| 61–70 | POO: diseño | private, validación de estado, herencia, polimorfismo e interfaces |
| 71–80 | Arreglos y listas | Índices, length, ArrayList, búsqueda, filtrado y flotas |
| 81–90 | Expediciones | Integración, proyectos de consola, inventario y central de reparto |

Cada capítulo combina predicción, ejercicios de Parsons con controles accesibles, corrección de errores, escritura y un proyecto. Hay 27 misiones de predicción y 63 de ordenar, corregir o escribir. Las misiones pueden explorarse sin bloqueos. Resolver una misión guarda su finalización; un resultado incorrecto no avanza el contador.

## Ejecutar localmente

Se requiere Git y Node.js 24. Un JDK 21 es necesario únicamente para comprobar o ejecutar las exportaciones Java. Después de aceptar la invitación al repositorio:

```sh
git clone https://github.com/Jexxe0012/robotica-java.git miaubit
cd miaubit
npm ci
```

Ejecutar la vista previa:

```sh
node scripts/dev.mjs
```

Abrir `http://127.0.0.1:4173`. La base local vive en `.sites-runtime/progress.sqlite`, con una identidad de desarrollo que solo existe en el servidor de vista previa. Las fuentes externas son opcionales y tienen alternativas locales.

```sh
node tests/check.mjs
node scripts/build.mjs
```

El build produce `dist/server/index.js`, un Worker autónomo con recursos estáticos y API. El manifiesto declara la base D1 `DB`; las migraciones Drizzle en `drizzle/` se aplican por la plataforma durante la publicación. El código de producción no crea tablas en las solicitudes.

Los comandos equivalentes son `npm run dev`, `npm test` y `npm run build`. Para comprobar Java, ejecutar primero `npm test`, que genera los 90 archivos de referencia. Después usar `npm run test:java -- /ruta/al/jdk` o configurar `JAVA_HOME` y ejecutar `npm run test:java`. En PowerShell se configura con `$env:JAVA_HOME = 'C:\ruta\al\jdk'`.

El servidor local enlaza solo a `127.0.0.1`. Emula el binding D1 con SQLite y usa una identidad de desarrollo; cada persona tiene su propia base local. Esa identidad nunca se usa en producción.

## Intérprete educativo y Java completo

`web/engine.js` tokeniza y analiza el programa del alumno y ejecuta su árbol de instrucciones; la animación usa los estados resultantes. No es una JVM ni un compilador Java completo. El subconjunto cubre las construcciones utilizadas en el recorrido, incluyendo objetos, atributos, constructores, herencia y despacho de métodos. No admite sobrecarga, casts, lambdas, paquetes, bibliotecas externas, excepciones Java, todas las conversiones de tipos ni todas las reglas de compilación. Las variables locales se inicializan al declararlas. Las cadenas se comparan mediante `equals()`; el laboratorio bloquea `==` con String para evitar confusión entre contenido e identidad. Los límites de 160 vueltas por bucle, 1200 pasos y 24 llamadas protegen la interfaz de programas que no terminan.

La vista didáctica reúne definiciones e instrucciones en un panel. `export.js` coloca las clases fuera de `Mision`, los métodos auxiliares dentro y las instrucciones dentro de `jugar()`. `Robot robot` y, cuando corresponda, `Robot ayudante` son parámetros proporcionados por el laboratorio. La descarga **Mision.java** incluye `main`, el programa actual y la API Java de los robots. Los borradores incorrectos también pueden descargarse para estudiar los errores del compilador. Ejecutar con un JDK:

```sh
javac -encoding UTF-8 Mision.java
java Mision
```

El robot empieza en (0, 2), mirando al este, con energía 20 salvo que la misión indique otro estado. Los giros no consumen energía ni mueven; cada movimiento consume 1. Las direcciones absolutas no cambian la orientación. Recoger requiere una caja en la casilla, dejar requiere carga, recargar requiere una estación. La entrega se registra al dejar una caja; el evaluador también comprueba la ubicación de destino cuando la misión lo exige.

## Avance y privacidad

El Site conserva su acceso privado. `server/api.js` usa la identidad estable del usuario que proporciona la plataforma; las consultas preparadas se limitan a ese usuario. Las finalizaciones son monotónicas e idempotentes, se guardan con una transacción D1, y no se reemplazan con listas antiguas de otra pestaña. La API valida misiones, tipos de solicitud y origen de escrituras.

El navegador muestra el estado real de sincronización y permite reintentar los fallos sin perder los cambios de la sesión. Al resolver se envía el guardado inmediatamente; las solicitudes pendientes usan keepalive al cerrar. Si no hay conexión, hay que reintentar antes de abandonar la sesión. Los borradores y predicciones son temporales; no se utiliza localStorage como autoridad del progreso.

### Modelo de datos

| Tabla | Clave | Campos | Uso |
| --- | --- | --- | --- |
| `learning_progress` | `user_id` | `last_mission`, `updated_at` | Reanudar la última misión del usuario |
| `completed_missions` | `(user_id, mission_id)` | `completed_at` | Registrar cada finalización una sola vez |

Los tiempos son milisegundos desde Unix epoch. La clave compuesta permite consultar las finalizaciones por usuario y evita duplicados. No se guarda el código escrito ni la explicación opcional del alumno en la base de producción.

### Contrato de la API

| Solicitud | Respuesta correcta | Comportamiento |
| --- | --- | --- |
| `GET /api/progress` | `{ "completed": ["m01"], "lastMission": "m02" }` | Lee únicamente el avance de la identidad autenticada |
| `POST /api/progress` | `{ "saved": true }` | Añade finalizaciones y actualiza la misión actual en una transacción |

El POST requiere `Content-Type: application/json` y este cuerpo:

```json
{
  "mission": "m02",
  "completed": ["m01"]
}
```

El servidor toma `user_id` del encabezado `oai-authenticated-user-id` que introduce la plataforma; el cliente no envía ni elige el usuario. Rechaza falta de identidad con 401, origen ajeno con 403, datos inválidos con 400, contenido incorrecto con 415 y almacenamiento no disponible con 503. Limita el cuerpo a 12 000 caracteres y solo acepta los identificadores `m01` a `m90`.

El POST es repetible: `ON CONFLICT DO NOTHING` conserva las misiones ya completadas y el `batch` realiza la operación conjunta. Una petición con una lista antigua no elimina finalizaciones. La API confía en los encabezados de identidad únicamente dentro del despliegue protegido por Sites; alojarla en otro entorno requiere un mecanismo de autenticación equivalente.

## Despliegue y acceso del equipo

El repositorio de GitHub y el Site son dos recursos privados con permisos independientes:

- Para modificar el código, el propietario agrega al compañero desde **Settings → Collaborators** en GitHub.
- Para abrir el juego desplegado, el propietario le da acceso desde los controles de compartir del Site. Ser colaborador del repositorio no concede acceso al juego automáticamente.

La publicación usa `.openai/hosting.json`, conserva el identificador del Site existente y empaqueta `dist/server/index.js` con las migraciones. Sites aplica las migraciones antes de desplegar el Worker y proporciona el binding `DB` y la identidad del visitante. Las credenciales de publicación se manejan fuera del repositorio.

GitHub Actions ejecuta pruebas en los pushes a `main` y en los pull requests. **Ese workflow valida el código; no publica automáticamente el Site.** Para publicar cambios aprobados, se ejecutan pruebas y build, se guarda la versión mediante el flujo de Sites y se verifica el estado del despliegue. Se debe publicar el mismo commit que se ha subido a GitHub y mantener el acceso privado.

Un hosting que solo sirva archivos estáticos no ejecuta el Worker, la API ni D1. Migrar a otro proveedor requiere adaptar esos servicios y la autenticación; copiar únicamente `index.html` no conserva el guardado de progreso.

## Trabajar en pareja

1. Actualizar `main` con `git pull --ff-only` y crear una rama, por ejemplo `git switch -c codex/nueva-mision`.
2. Hacer cambios pequeños en el módulo correspondiente y ejecutar `npm test` y `npm run build`. Cuando cambie el motor o la exportación, ejecutar también las pruebas con el JDK.
3. Subir la rama y abrir un pull request. La otra persona revisa la lógica y los resultados de GitHub Actions antes de integrarlo.
4. Publicar la versión de `main` que haya pasado las comprobaciones.

Para editar una misión, revisar su definición en `web/lessons.js`: capítulo, modo, solución de referencia, código inicial, configuración del mundo, opciones, pistas y función de evaluación. La solución debe alcanzar el objetivo; el código inicial de ordenar, corregir y escribir debe dejarlo pendiente. Las pruebas comprueban ambas condiciones.

Si cambia el número de misiones, también deben actualizarse los contadores, el generador de identificadores del build y servidor local, la validación de la API y las pruebas que actualmente fijan 90 misiones. Si cambia la base de datos, modificar `db/schema.ts`, generar una migración con `npm run db:generate` y revisar el SQL. Las migraciones ya aplicadas y sus metadatos son inmutables; los cambios posteriores se agregan como migraciones nuevas.

## Validación de esta versión

- 90 soluciones verificadas con el intérprete y el evaluador; 63 estados iniciales sin resolver.
- Casos de errores de tipos, null, acceso private, índices, alcance, recursión y bucles; identidad compartida y paso por valor.
- API ejecutada contra SQLite real: aislamiento entre usuarios, progreso monotónico, entradas inválidas, origen y fallo de almacenamiento.
- Las 90 exportaciones compiladas y ejecutadas con Eclipse Temurin JDK 21; consola y estado final de Miaubit comparados con la simulación.
- Pruebas de navegador: predicción equivocada y correcta, paso a paso, ordenar, corregir, private, referencias, proyecto final, persistencia tras recarga y recuperación tras fallo de conexión. Vista móvil a 390 × 844, navegación y ausencia de desbordamiento de la página.

Para repetir la integración Java después de `node tests/check.mjs`, proporcionar el directorio de un JDK a `node tests/java.mjs /ruta/al/jdk`. El JDK portátil utilizado para verificación queda en `.sites-runtime/`, fuera del repositorio y del despliegue.
