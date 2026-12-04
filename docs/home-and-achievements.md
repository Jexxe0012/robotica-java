# Acceso y logros de Miaubit

La ruta inicial muestra el acceso de **Las aventuras de Miaubit**, con opciones para iniciar sesión, crear una cuenta o probar como invitado. Después aparece un menú con **Modo Historia**, **Modo Proyecto** y **Logros**. Es un estado posterior al acceso; la antigua pantalla de título anterior al login sigue retirada.

## Navegación

| Ruta | Pantalla |
| --- | --- |
| `/` | Inicio de sesión o registro; una sesión activa muestra el menú de modos |
| `/?menu=1` | Menú principal para una cuenta conectada o una entrada explícita como invitado |
| `/?manage=1` | Cuenta actual, continuar y cerrar sesión |
| `/aventura.html#map-1` a `#map-9` | Selección de misiones de cada región |
| `/aventura.html#m01` a `#m90` | Misión y ejecución del programa |
| `/aventura.html#logros` | Colección de logros |
| `/proyectos.html` | Modo Proyecto |

`web/account.js` presenta el menú después del acceso. El mismo menú sirve a los invitados, con una nota sobre el guardado en la pestaña. Pedir `?menu=1` sin sesión ni entrada de invitado sigue mostrando el login. Modo Proyecto conserva su requisito de completar las 90 misiones; el menú no concede desbloqueos.

`web/journey.js` mantiene las tres vistas del juego y pausa la reproducción antes de navegar. La marca vuelve al menú principal y Mapa de capítulos vuelve al camino. Logros y Modo Proyecto también están en la cabecera. Al abrir los logros desde una misión y volver, se mantiene el programa, la predicción, el paso de ejecución y la explicación del resultado. Entrar a Logros desde el menú recupera la última misión para conservar la continuación de la historia. La reproducción continúa únicamente cuando el jugador la solicita.

Al abrir el mapa sin indicar un capítulo, se recupera la región de la última misión guardada. Los enlaces a una región o misión concreta tienen prioridad. Los enlaces antiguos de la raíz, como `/#m13`, conservan su destino al pasar por el login. Una visita directa al juego sin sesión ni entrada como invitado vuelve al acceso. El estado del juego permanece oculto mientras se revisa la sesión y el progreso no se carga ni escribe durante una redirección.

## Reglas de los 22 logros

`web/achievements.js` contiene el catálogo y funciones puras. `evaluate(completed)` ignora identificadores desconocidos, cuenta cada misión una sola vez y calcula progreso, requisitos y desbloqueos.

| Grupo | Requisitos |
| --- | --- |
| Recorrido, 5 logros | Resolver 1, 5, 25, 45 y 90 misiones diferentes |
| Habilidades, 4 logros | Resolver 5 retos de predecir, ordenar, corregir o programar, respectivamente |
| Variedad, 1 logro | Resolver un reto de cada uno de los cinco tipos, incluyendo proyecto |
| Proyectos, 1 logro | Completar tres misiones de proyecto |
| POO, 1 logro | Completar las 20 misiones de Objetos y Diseño |
| Regiones, 9 logros | Completar las diez misiones de cada región |
| Entrega final, 1 logro | Resolver la misión 90; esto por sí solo no concede el logro de las 90 misiones |

Los logros dependen de las misiones completadas. No hay premios por tiempo, intentos fallidos, rachas ni pulsaciones de botones. Una predicción incorrecta o un programa que no cumple su objetivo no añade una finalización.

## Interfaz y persistencia

- `web/game-hub.js` conecta el botón de logros, la colección, los filtros y las notificaciones con el progreso del curso. Los emblemas son SVG de píxel definidos en código; no requieren nuevas descargas de imágenes.
- `web/game-hub.css` conserva la paleta oscura y adapta la colección a escritorio y teléfono. El movimiento reducido desactiva animaciones.
- `web/app.js` anuncia nuevos desbloqueos únicamente después de una misión resuelta. Repetir una finalización no vuelve a emitir el aviso.
- Al sincronizar una cuenta se reconocen retroactivamente sus logros, sin mostrar una ráfaga de notificaciones. La colección distingue Conseguidos y Por descubrir y muestra el requisito y el progreso de cada uno.
- El resultado de la misión incluye los logros nuevos y los anuncia con un estado accesible. El jugador puede cerrar el aviso o abrir la colección mientras lee el resultado.

No se creó una tabla ni un almacén paralelo de logros. Se derivan de los identificadores que ya guarda `/api/progress` para cada cuenta. Esto evita divergencias entre medallas y misiones. Si falla el guardado, ambos permanecen en la sesión y el estado existente permite reintentar; su recuperación tras recargar depende de haber sincronizado las finalizaciones.

## Carga y comprobación

El login carga el retrato de Miaubit y el formulario de Clerk, sin Phaser ni el motor educativo. Los recursos del juego se cargan al abrir `aventura.html`. La escena Phaser se crea únicamente al entrar a una misión y se detiene en las otras vistas. Se conserva la caché versionada y la preparación de paisajes de capítulos.

```sh
npm test
npm run test:adventure
npm run test:achievements
npm run test:navigation
npm run build
node tests/assets.mjs
```

`tests/achievements.mjs` verifica umbrales, duplicados, identificadores inválidos, tipos de reto, regiones independientes, POO, proyecto final y continuación. GitHub Actions incluye esta prueba y mantiene las 90 compilaciones/exportaciones Java.

`tests/navigation.mjs` comprueba el acceso con sesión o como invitado, las rutas antiguas, los destinos de retorno permitidos y la eliminación de la portada. La revisión local del cambio cubre login real, entrada como invitado, mapa y logros en escritorio y móvil. Los escenarios con sesión activa se comprueban con pruebas de las funciones de navegación; esta revisión no crea cuentas reales.
