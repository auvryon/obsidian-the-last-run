# Rendimiento

Chrome headless en Linux, Intel Core i7-7700, WebGL 2 sobre ANGLE Vulkan SwiftShader por software. Sin GPU NVIDIA accesible. El objetivo de 60 FPS a 1080p en GTX 1050 Ti sigue sin comprobar. Tampoco se probó Apple Silicon.

En `node check.js` se midieron 24 intervalos de requestAnimationFrame después del reinicio en las dunas con diagnóstico activo, ventana de 1120 × 630. Son muestras cortas con resolución adaptativa. No representan el rendimiento sostenido en toda la campaña.

| Prueba | FPS medios | Media ms | Mediana ms | P95 ms | Llamadas al final | Triángulos al final |
|---|---:|---:|---:|---:|---:|---:|
| Medium antes del ajuste CPU | 2,82 | 354,85 | 350 | 450 | 55 | 158.518 |
| Low automático final | 27,17 | 36,80 | 33,4 | 50 | 52 | 74.794 |

En la segunda prueba el heap JS informado al final fue de unos 14,3 MB. La imagen interna de Low por software limita el ancho inicial a 640 y llegó a escala 0,55 (352 × 198), con interfaz a resolución de pantalla. Es una reducción visible de nitidez. En ese modo se reducen subdivisiones y ruido, se omite el antialiasing y se elige Low al arrancar si la opción automática está activa. En equipos rápidos se puede desactivar la resolución automática y elegir calidad manualmente.

Los cuatro niveles modifican densidad de partículas, cantidad de decoración, resolución, distancia de vegetación y sombras. Low desactiva sombras proyectadas. Medium, High y Ultra usan mapas de 1024, 1536 y 2048 respectivamente. Los modelos de entorno reutilizan lotes de instancias y ocho secciones de terreno. No hay LOD individual de cada malla ni estimación fiable de VRAM. Por debajo de 6,7 FPS el límite de pasos físicos ralentiza el tiempo de juego.

En la compilación instrumentada final se recorrieron las seis vistas regionales y se ejecutaron 60 ciclos de reinicio, pausa y reanudación. Los contadores de Three.js en cada décimo ciclo permanecieron en 59 geometrías y 2 texturas. Esta prueba corta no descarta otras fugas de memoria.

## Segunda revisión con texturas, fauna y banda sonora pop-rock

Se compararon dos copias del HTML con bench.js. Misma ventana de 1120 × 630, Chrome con SwiftShader, modo Low automático y salida interna de 352 × 198. Se descartaron 60 intervalos iniciales y se midieron 150 intervalos adicionales en las dunas. Las llamadas y triángulos corresponden al último fotograma medido, con diagnóstico habilitado.

| Versión | FPS | Media ms | Mediana ms | P95 ms | Llamadas | Triángulos |
|---|---:|---:|---:|---:|---:|---:|
| Inicial | 27,27 | 36,67 | 33,40 | 50,0 | 53 | 87.650 |
| Entrega | 27,11 | 36,89 | 33,30 | 50,1 | 37 | 51.200 |

El menor coste geométrico permitió aumentar el detalle de la escena con un promedio de FPS similar. Una compilación intermedia registró 29,90 FPS. Se descartó una variante con menos subdivisiones y sombreado Lambert en el suelo porque produjo 25,50 FPS y un P95 de 66,7 ms. No se ha demostrado una mejora sostenida de FPS. En la prueba de 24 intervalos de check.js durante el reinicio la entrega dio 24,0 FPS. La vista High se comprobó a 1280 × 720 con SwiftShader sin errores de consola. Sigue pendiente validar los 60 FPS en una GPU dedicada.

## Revisión de salto, entorno y rock

El primer ensayo con el nuevo entorno registró 21,43 FPS. Se pasó a calcular la iluminación difusa del terreno por vértice en SwiftShader. En la entrega actual, bench.js midió 25,21 FPS sobre 150 intervalos de carrera, media de 39,67 ms, mediana de 33,4 ms y P95 de 50,1 ms. La última muestra registró 34 llamadas y 57.104 triángulos. La ventana fue de 1120 × 630 y el área de renderizado interna de 352 × 198. El ensayo corto de reinicio dio 22,50 FPS. La entrega previa registraba 27,11 FPS en la prueba de carrera. No se alcanzó el objetivo de 60 FPS en renderizado por software.

## Evolución V2

Chrome, SwiftShader, ventana de 1120 × 630, resolución interna automática de 352 × 198, preset Low. Durante el desarrollo de V2 se midieron 23,32 FPS en las dunas sobre 150 intervalos (42,89 ms de media, 49,9 ms de mediana y 66,6 ms en P95). El último fotograma rindió 34 llamadas y 52.826 triángulos. Tras el ajuste de la estampida, la prueba de reinicio del HTML final sobre 24 intervalos dio 24 FPS de media y 50,1 ms en P95, con unos 17,1 MB de heap JS indicados por Chrome. Las pruebas usan ventanas distintas y no miden una mejora sostenida.

La sesión acelerada de tres campañas terminó cada vuelta con 68 geometrías y 5 texturas en Low. No se detectó crecimiento de esos contadores. No se verificó la VRAM ni se midió rendimiento en una GTX 1050 Ti. El posprocesado de velocidad se probó por separado, forzando su activación en una compilación de prueba con SwiftShader.
