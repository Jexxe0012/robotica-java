# Tipografía y caracteres de Miaubit

La identidad conserva Pixelify Sans para las letras de los títulos y controles. Los dígitos usan una cara numérica independiente para distinguir `2`, `5` y `S`, incluso dentro de un título pixelado. Los contadores, números de misión y capítulos usan cifras de ancho fijo y sin sombra.

El código, la consola, los objetos y las coordenadas comparten JetBrains Mono. El cero tiene un punto y las formas de `1`, `I` y `l` son distintas. En código se desactivan las ligaduras para que `>=`, `!=`, `==` y las demás secuencias conserven sus caracteres separados. El editor del modo Proyecto y su capa de resaltado usan las mismas métricas.

## Recursos y reglas compartidas

- `web/typography.css` define `--pixel`, `--mono` y `--figures`. Las tres páginas principales lo cargan.
- `web/assets/fonts/jetbrains-mono.woff2` es la fuente variable oficial, comprimida a WOFF2 sin cambiar sus glifos. Ocupa 113720 bytes y contiene los pesos 100-800. Las dos caras CSS comparten el archivo; `Miaubit Figures` se limita a los dígitos mediante `unicode-range`.
- El archivo procede de [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), `fonts/variable/JetBrainsMono[wght].ttf`. Se conserva su licencia SIL OFL en `JETBRAINS-MONO-OFL.txt`. No se necesita una petición a un proveedor externo para mostrar la fuente.
- Phaser toma `--mono` y vuelve a dibujar sus etiquetas cuando termina la carga de la fuente. La tarjeta del evento toma `--pixel`.
- Al activar coordenadas desde la vista panorámica en un teléfono, la cámara enfoca el área de misión para poder leer las etiquetas. El botón de cámara sigue permitiendo volver al mapa completo.

## Revisión de cambios futuros

Comprobar `2 5 S`, `0 O`, `1 I l`, `{ }`, `[ ]`, `( )`, `!=`, `==`, `<=` y `>=` tanto en escritorio como en una vista de 390 px. Revisar números de capítulos, nodos del camino, energía, logros, coordenadas, consola y las dos capas del editor de proyectos. La cuadrícula se debe leer sin que el nombre de Miaubit tape la coordenada de la fila siguiente.

Las fuentes tienen alternativas locales si el archivo falla. Los recursos WOFF2 usan `font/woff2`, se incluyen en el versionado de recursos y se verifican junto con el resto de archivos del juego.

Revisión de esta entrega: navegador Chromium en escritorio y vista de 390 × 844 para menú, mapa, M23, logros y editor de proyectos. Se comprobó la igualdad de familia, tamaño y altura de línea entre el resaltado y el área editable del taller. La ejecución de M23 terminó con «Misión resuelta», posición (1,2) y energía 19 en una sesión local de invitado. El enfoque de coordenadas en móvil se comprobó al activar la casilla desde la vista panorámica. No se hizo una prueba en un teléfono físico ni una descarga nueva de la tarjeta con una cuenta real.
