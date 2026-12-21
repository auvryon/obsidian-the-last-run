# Diseño

## Del desierto a la selva

Una silueta negra a contraluz sobre una ruta dorada permite seguir al felino incluso en la tormenta. La cámara de portada comparte con la carrera el modelo, el material con rosetas y el cielo. La inclinación del suelo se estima con diferencias de altura en dos ejes. Las patas siguen curvas de apoyo y vuelo, con desfase entre los dos pares. La columna se flexiona al galopar. La cámara amplía el campo visual con la velocidad y retrasa ligeramente el desplazamiento lateral.

El horizonte pasa de dunas a paredes minerales y una sucesión de pórticos. La tormenta reduce la visibilidad y añade viento lateral. Los dos últimos sectores incorporan agua, palmas y sombra. La mezcla de regiones comienza 250 m antes del límite. La topografía base es fija. La semilla controla distribución de elementos de entorno y retos.

## Decisiones de carrera

En cada tramo de 2 km se alternan salto, agacharse, garras y movimiento libre. Los muros parciales obligan a cambiar de trayectoria. Las rocas móviles favorecen anticipar la intersección, frenar o saltar. Sprint y esquiva comparten reserva. Los cruces próximos sin impacto y los tramos limpios suman puntos. La dificultad altera separación, velocidad, anticipación, coste de los golpes y recuperación. El circuito sin fin genera una nueva secuencia cada 12 km.

El tiempo avanza en pasos de 1/120 s con acumulador limitado a 150 ms por fotograma. El primer evento pendiente es el único que puede solaparse, dada la separación mínima de 37 m. Se barre el intervalo longitudinal contra una banda de contacto y se contrasta posición lateral y altura con umbrales por obstáculo. Cada impacto se consume y se descarta la representación del peligro. La detección de suelo usa la altura local como referencia. No hay caídas libres desde plataformas. La cámara de victoria orbita alrededor de la pantera.

## Alcance y límites

La dirección visual es estilizada. Se distinguen las facetas de las rocas y las uniones de las superficies del animal. El pelaje es sombreado y textura, con articulaciones procedurales y apoyo aproximado, con una solución geométrica por extremidad y posible deslizamiento residual. Las animaciones de daño, cansancio y resultado son simplificadas. Durante la salida, la mandíbula y el cuello se animan con el rugido. El apoyo de cada pata se calcula con la altura del suelo en su posición prevista, y el contacto dispara la huella, el polvo y el sonido.

La versión inicial tenía nueve clases de eventos. La evolución V2 tiene 25, incluida la recuperación. Las grietas se representan sobre suelo continuo y el barro daña y frena al contacto. Los puentes, las grietas y las avalanchas son eventos animados con daño al contacto. Quedan fuera el calor acumulativo, las caídas físicas y la simulación de fluidos. No hay resolución rígida de cuerpos, cápsulas completas ni coyote time desde un borde. El modo diagnóstico dibuja límites aproximados y muestra la componente lateral del contacto. Puede haber solapamientos entre cámara, vegetación y barreras.

El agua usa reflejos aproximados. Hay cascadas estilizadas, aves en vuelo, relámpagos y varios estratos de vegetación. Las cascadas son superficies animadas sin simulación de fluidos. La niebla, iluminación directa y sombras sustituyen al posprocesado avanzado. El desenfoque periférico depende de la calidad gráfica, sin profundidad de campo. No hay gamepad ni remapeo. El guardado depende de las políticas del navegador para archivos locales.

## Revisión del salto y la carrera

Se inspeccionaron fotogramas de vídeo de [un jaguar](https://tenor.com/view/leap-our-living-world-jump-into-the-water-jaguar-netflix-gif-3804879769344717673), [un leopardo de las nieves](https://tenor.com/view/jump-attack-leap-snow-leopard-day-indias-wild-leopards-gif-18796645) y [un puma](https://tenor.com/view/cougar-river-jump-beast-mode-charge-gif-4841498). Del primero se tomó como referencia el empuje posterior con el pecho elevado y la extensión del cuerpo entre 0,9 y 2,3 s del clip. Del segundo, la preparación baja antes de la salida. El tercero muestra la asimetría de los apoyos delanteros. La vegetación oculta la recepción del jaguar. Las imágenes de referencia no forman parte del juego.

En leap.js, la postura depende del tiempo físico desde la pulsación. Durante 50 ms se flexionan las extremidades. Al despegar sube el pecho y la cabeza compensa el cabeceo del tronco. El lomo se alarga, los miembros anteriores se proyectan y los posteriores se recogen antes del apoyo. El avance de los hombros precede a la bajada de la pelvis. La fase de galope se alinea con el primer apoyo. Una orden almacenada durante la caída aprovecha la compresión de la recepción. La cámara se desplaza ligeramente de costado en el ápice.

El impulso y la gravedad se ajustaron a la ventana de obstáculos. El vuelo dura unos 0,86 s. La distancia horizontal varía con la velocidad de carrera y puede superar ampliamente la de un animal real. La animación interpreta las referencias con curvas procedurales y conserva las simplificaciones de la simulación. No se hizo captura de movimiento ni se midió la trayectoria de una pantera negra en libertad.

## Evolución V2

La carrera automática se conserva como marcha de crucero. Un freno completo pone la consigna a cero hasta recibir otra orden. Las marchas 1 y 2 mantienen 2,6 y 6,3 m/s. La tercera mantiene 16 a 18 m/s según la dificultad. Las animaciones interpolan la carga de hombros y caderas. El galope, la suspensión, la recepción y el derrape tienen fases propias. El indicador junto al velocímetro muestra el estado dominante.

Cada evento usa una trayectoria determinista que depende de la fase, la dificultad, el tiempo y la distancia. En ventanas de 1/120 s se recorta el intervalo donde se solapan simultáneamente los límites longitudinal, lateral y vertical. La anchura del jugador cambia con la postura. Velocidad, material y dirección del contacto alteran el daño y el retroceso. El recorrido intercala pares de amenazas por bioma. La estampida tiene tres volúmenes independientes. Un enjambre o una nube de fragmentos ocupa una sola zona de peligro, lo que puede producir contactos entre partículas visibles. Varias amenazas de entorno se activan con la aproximación. El puente se hunde sobre un suelo continuo y las plataformas móviles son obstáculos para saltar, sin transporte del personaje.

La cámara de persecución usa amortiguación vertical, giro lateral, vibración y variación del campo de visión. Las partículas tienen límites fijos, 256 granos y 48 planos de polvo. En equipos acelerados desde Medium, una pasada adicional suaviza los bordes durante el sprint y las esquivas y desplaza ligeramente el horizonte en las regiones áridas. La ayuda de movimiento reducido desactiva el efecto, el giro, la sacudida, el barrido inicial y los relámpagos.
