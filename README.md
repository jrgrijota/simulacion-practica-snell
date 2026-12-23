# Refracción: la ley de Snell — Simulación Interactiva

Práctica de laboratorio simulada para **Física y Química de 4.º de ESO y Bachillerato**: un láser rojo de 650 nm
atraviesa un semicilindro de metacrilato colocado sobre un **disco óptico** graduado (Ø 260 mm, escala de 1°).
Girando el disco, el alumno mide los ángulos de incidencia y de refracción, descubre qué se mantiene constante,
encuentra el ángulo límite y calcula el índice de refracción por dos caminos.

Forma parte de la gama **Prácticas de laboratorio** de [simulaciencia.es](https://simulaciencia.es). Está en español,
inglés (`?lang=en`), catalán (`?lang=ca`), euskera (`?lang=eu`) y gallego (`?lang=gl`): los textos están en
`js/i18n-{en,ca,eu,gl}.js`, con el texto español como clave (el motor `i18n.js` está en el almacén común).

## Lo que deja ver y en la pizarra no se ve

- **«Lo que no se ve»:** la onda de luz, muy ampliada, al cruzar la cara plana. Las crestas avanzan, se juntan
  dentro del metacrilato (650 → 436 nm) y la onda gira. También se ve la onda reflejada, débil.
- **El reflejado con su brillo real** (Fresnel): un 4 % a 30°, que va creciendo hasta llevarse toda la luz pasado
  el ángulo límite.
- La **vista ampliada ×5** de la escala, que se pega al rayo que se quiere leer.
- **Luz de la sala apagada:** los rayos sobre el disco y dentro del metacrilato; en el aire el haz no se ve.

## Qué ideas erróneas trabaja

- **El ángulo se mide desde la superficie:** el técnico detecta 90° − *r*.
- **La luz siempre se desvía al cambiar de medio:** a 0° sale recta.
- **El ángulo refractado es proporcional al incidente:** la columna *i* / *r* crece; sen *i* / sen *r*, no.
- **O entra o se refleja (todo o nada):** el reflejado débil está siempre.
- **En un material denso la luz va más deprisa / cambia de color:** las crestas se juntan; el color no cambia.
- **En la reflexión total la luz «se queda dentro»:** sale entera por la cara curva.

## Niveles

- **Guiada:** diez pasos y un cuaderno en pantalla; un técnico revisa cada valor. Semicilindro A (metacrilato,
  *n* = 1,49) y, para el reto final, la pieza B (vidrio, *n* = 1,52).
- **Libre (con guion en papel):** la práctica no comprueba nada. Metacrilato y 20 piezas numeradas de índice
  desconocido; la clave está en `js/piezas.js`.
- **ESO / Bachillerato:** en la ESO, *n* es la media de los cocientes sen *i* / sen *r*; en Bachillerato, la
  pendiente de la recta sen *i* frente a sen *r*.

## Física

Ley de Snell, sen *i* = *n* · sen *r*, y reflectancia de Fresnel para luz no polarizada. Ángulo límite
*L* = arcsen (1 / *n*) = 42,2° en el metacrilato. El disco gira de medio en medio grado; las medidas bailan por la
lectura de la escala (± 0,5°), no por ruido inventado.

## Enlace para clase

Parámetros: `nivel=guiada|libre`, `curso=eso|bach`, `pieza=M|1…20`, `fijo=1` (no deja cambiar la pieza),
`tema=claro|oscuro|contraste`.

## Licencia

Código bajo la licencia de `LICENSE`; contenidos según `LICENSE-CONTENT.md`.

## Piezas comunes (almacén)

Estas piezas no tienen copia en este repo: se cargan del almacén común [simulacion-comun](https://github.com/jrgrijota/simulacion-comun), así un arreglo se hace una sola vez para todas las prácticas.

- `laboratorio/laboratorio.css`: hoja común de las prácticas. Después va `css/practica.css` (los añadidos de esta práctica) y, la última, `laboratorio/laboratorio-horizontal.css` (móvil girado).
- `laboratorio/kit.js`: material común dibujado en SVG (degradados, lupa, manómetros, jeringa, llaves, placa, termómetro, gráfica…), cuando la práctica lo usa.
- `laboratorio/material/*.js`: piezas de la biblioteca de material de laboratorio, cuando la práctica las usa.
- `i18n.js` (motor de idiomas) y `estadisticas.js`.

Todas en `https://simulaciencia.es/simulacion-comun/v1/`.
