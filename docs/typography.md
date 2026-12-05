# Correcciones puntuales de Pixelify Sans

El juego conserva sus fuentes, tamaños, sombras y distribución originales. Solo se corrige la silueta de los dígitos **2** y **5** dentro de Pixelify Sans:

- El 2 tiene una diagonal escalonada y una base horizontal completa.
- El 5 tiene una barra superior completa y un tramo vertical izquierdo.

`web/typography.css` registra una cara parcial de la misma familia con `unicode-range: U+0032, U+0035`. Las demás letras, cifras y símbolos siguen usando el archivo original sin modificar. Los editores y las coordenadas conservan sus fuentes anteriores.

La corrección usa el ancho de avance, los márgenes, la altura, los bloques y los pesos 400-700 de Pixelify Sans. Si falla la carga del archivo parcial, sigue disponible la fuente original.

`web/assets/fonts/miaubit-pixel-digits.woff2` ocupa alrededor de 1 KB. Se genera con `tools/build-pixel-digits.py`, que requiere `fonttools[woff]` solo para regenerarlo. El juego no tiene esa dependencia. La fuente original y su licencia SIL OFL permanecen en `pixelify-sans.ttf` y `OFL.txt`; la cara parcial tiene el nombre interno «Miaubit Pixel Digits».
