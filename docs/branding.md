# Identidad de Las aventuras de Miaubit

La marca visible del juego es **Las aventuras de Miaubit**. El símbolo es la cabeza del gato robot, con gafas violetas, cara plateada y ojos dorados. Sustituye el recuadro de llaves y la antigua cabecera «Robótica Java».

## Archivos y uso

- `web/assets/miaubit-mark.png`: símbolo PNG con transparencia real, generado con ImageGen a partir del retrato original `atlas-crt.png`. El original de generación se conserva fuera del repositorio; esta copia es el recurso del proyecto.
- `web/branding.css`: composición compartida del símbolo y el nombre. La tipografía Pixelify Sans se sirve localmente y mantiene las letras nítidas al adaptar el tamaño.
- `web/index.html`, `web/aventura.html` y `web/proyectos.html`: utilizan el mismo símbolo, nombre e icono de pestaña. La marca conserva el enlace al menú principal.

El nombre se renderiza como texto real, no dentro del PNG: es accesible, escala sin perder definición y puede adaptarse a cabeceras estrechas. La imagen del símbolo lleva `alt=""` dentro del enlace, cuyo nombre accesible identifica el juego y el destino, para evitar anunciar dos veces la marca.

Los colores proceden del personaje y de la interfaz existente: violeta para el nombre, plata y rosa para la cara y las orejas y dorado para los ojos y las acciones. El símbolo conserva su silueta transparente, sin un recuadro de fondo.

## Nombre técnico

El paquete npm se llama `miaubit`. Las descargas de `Mision.java` y los mensajes del build usan la identidad actual. Las URLs existentes de GitHub, Cloudflare y el Site anterior mantienen sus identificadores reales; no son el nombre que se presenta dentro del juego. Una futura migración de esas direcciones deberá coordinar los orígenes autorizados de Clerk y la configuración del backend.
