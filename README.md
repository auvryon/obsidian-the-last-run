# OBSIDIAN · The Last Run

[![Invitame un café](https://img.shields.io/badge/Invitame%20un%20caf%C3%A9-Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/auvryon)

Una pantera corre por desiertos y paisajes de aurora boreal. Corre, esquiva obstáculos y salta mientras cruzas 12 km hasta el santuario.

| Desierto | Aurora boreal |
| --- | --- |
| ![Pantera en el desierto](docs/capturas/aterrizaje-desierto.jpg) | ![Pantera bajo la aurora boreal](docs/capturas/aurora.jpg) |

![La pantera deja huellas y levanta nieve al aterrizar](docs/capturas/nieve.jpg)

Abrí **OBSIDIAN.html** con Chrome o Chromium con WebGL 2 y pulsá **Jugar**. Es el único archivo que se distribuye. Se puede copiar solo a otra carpeta y jugar offline. No requiere cuentas, servicios externos, créditos ni componentes pagos. La aceleración gráfica es importante.

En **Configuración → Escenario** podés elegir **Desierto** o **Aurora boreal**, también en pausa. El navegador recuerda tu elección. El cambio conserva la posición, las colisiones y los refugios. En la nieve usá F para romper las púas de hielo, C para pasar bajo los carámbanos y Espacio para saltar las grietas.

El objetivo es llegar vivo al santuario al final de 12 km. La pantera comienza a correr al elegir Jugar. Mantené S hasta llegar a 0 km/h para que quede quieta. Volvé a arrancar con W, Shift o un selector de marcha. La indicación de distancia avisa de un obstáculo con antelación. Para saltar, esperá al aviso «¡Saltá ahora!». Cruzá los cristales turquesa para recuperarte. El juego guarda el último refugio al cambiar de región. Empezar una campaña nueva reemplaza la anterior. Los refugios restauran la vida al continuar. Cambiar de navegador o de ruta del HTML puede cambiar el almacenamiento disponible.

| Teclas | Acción |
| --- | --- |
| A, D o ←, → | Moverse libremente a los lados |
| W, S o ↑, ↓ | Acelerar o frenar hasta detenerse |
| 1, 2, 3 | Mantener caminata, trote o galope |
| S + A o D | Derrapar al frenar desde más de 11 m/s |
| Shift | Sprint mientras haya resistencia |
| Espacio | Saltar |
| C o Ctrl | Pasar bajo un dintel |
| Q, E | Esquiva rápida |
| F | Romper espinas antes de tocar la barrera |
| Esc | Pausa y reanudación |
| R | Reiniciar desde pausa o resultados |
| M | Silenciar o activar |
| Backquote | Diagnóstico gráfico y colisiones |

En los menús, ↑ y ↓ mueven la selección. ← y → modifican las opciones, Enter o Espacio confirman y Esc vuelve atrás. En un campo numérico se puede escribir la semilla. Para disminuir el movimiento, activá **Reducir cámara** y desactivá **Efectos intensos**. En Low o cuando Chrome detecta renderizado por software, el desenfoque y la distorsión térmica se omiten automáticamente.

En Configuración se eligen dificultad y semilla antes de empezar. El modo sin fin se desbloquea al ganar. Los controles táctiles son parciales. Se recomienda teclado y pantalla horizontal.

## Desarrollo

Con Node y npm, ejecutar `npm ci`, luego `npm test`, `node campaign-test.js` y `npm run build`. Para pruebas gráficas con Google Chrome instalado en Linux, ejecutar `node check.js` y `node visual.js`. Se escriben capturas en /tmp. Ejecutar `node high.js` para obtener imágenes del modo High en docs/capturas y `node bench.js OBSIDIAN.html` para medir 150 intervalos de animación. El segundo programa incluye controles de prueba exclusivamente en su compilación temporal.

- screen.html y main.js gestionan interfaz, estados, cámara, entradas, almacenamiento y renderizado.
- race.js mantiene la ruta ordenada y la simulación independiente de WebGL.
- world.js genera terreno, agua, atmósfera, vegetación y arquitectura. obstacles.js dibuja los peligros de la simulación.
- cat.js deforma las mallas del animal y wildlife.js anima aves y cascadas. trail.js mantiene trazas y partículas.
- sound.js sintetiza efectos, ambiente y música. Ver AUDIO.md.
- build.js integra el código con esbuild e incluye el aviso MIT de Three.js en el HTML. Solo empaqueta las dependencias importadas. Los archivos de configuración y las pruebas permanecen fuera del juego.

Ver también DESIGN.md, PERFORMANCE.md, TEST_REPORT.md y THIRD_PARTY_NOTICES.md.

## Recursos de esta edición

Las dos texturas originales de Tunee están en coat.png y rock.png. Para compilar, se usan sus copias WebP ya preparadas. Esbuild las integra como datos en el HTML. No se utiliza la clave de Tunee en el proyecto ni se requiere acceso al servicio para compilar o jugar. La creación de los recursos consumió 16 créditos en total. La música hard rock, los efectos y el movimiento del animal se generan en el dispositivo.

## Revisión del salto

Para ver las poses de perfil, abrí docs/capturas/salto.jpg. Se regenera con `node jump-check.js`. El suelo de la lámina sigue la altura relativa al cuerpo y los tiempos se cuentan desde la orden de salto. El juego sigue usando la cámara de persecución. leap.js agrupa los tiempos de impulso, las curvas de postura y los objetivos de las cuatro patas. La música actual es rock instrumental adaptable con guitarra sintetizada. El juego mantiene las dos texturas integradas de la versión anterior.

## Evolución V2

- motion.js calcula los cambios de marcha, el frenado y el barrido relativo contra obstáculos. hazards.js define las trayectorias que comparten física, sonido y dibujo.
- navigation.js gestiona teclado y foco. speed.js aplica desenfoque periférico y refracción por calor en una pasada de pantalla.
- Las pruebas adicionales se ejecutan con Node. endurance.js simula una hora por frecuencia. keyboard-test.js y music-test.js abren la distribución real. audio-test.js instrumenta el sintetizador. v2-visual.js y v2-session.js compilan copias temporales para forzar situaciones y acelerar el reloj físico, respectivamente.
