# Audio V2 · Fuga de obsidiana

El primer gesto crea AudioEngine. Todo se genera en Web Audio, incluidas las formas de onda de las cuerdas y el ruido de tres segundos. Los buses independientes de efectos, ambiente y música alimentan el control maestro, un compresor y un limitador suave. El motor libera las voces al finalizar su envolvente. Los topes de 75 fuentes para admitir nuevas cuerdas y 91 para el conjunto dejan espacio para los efectos al coincidir muchos ataques. Al destruir la instancia se llama a dispose().

## Locomoción y espacio

Cada contacto detectado por trail.js alimenta paw(lado, índice). La velocidad física regula la intensidad y a velocidad cero el motor descarta los pasos. El índice modifica el cuerpo grave y la posición lateral se traduce a estéreo. Se superponen un golpe de baja frecuencia, ruido de contacto y un transitorio de fricción. La frecuencia, la duración y la ganancia varían en cada contacto. El material dominante se estima por región y se sustituye por el del obstáculo al pisar barro, arena, agua o vegetación. Si la tasa de fotogramas es muy baja pueden perderse contactos breves.

La velocidad y la energía consumida gobiernan la respiración. El sprint activa jadeos. La frenada y el derrape proyectan ráfagas de ruido con reparto lateral. El gruñido del impacto y el rugido son aproximaciones mediante modulación y filtros. Las colisiones usan el material, la velocidad previa y la dirección del golpe. El obstáculo próximo se evalúa con la trayectoria de hazards.js. Cada tipo tiene su propia combinación de intervalo, barrido, resonancia y caída. La distancia atenúa la señal y el desplazamiento lateral controla el panorama.

## Música

Cada 25 ms el secuenciador programa hasta 125 ms por adelantado con el reloj de audio. Reevalúa el arreglo en cada negra. El reposo deja acordes breves, la caminata añade percusión ligera y el trote incorpora un bajo pulsado. El galope activa la batería completa y ambas guitarras. El sprint refuerza el bombo y añade ataques apagados. En peligro se superpone un pulso grave. El tema alterna un riff, una respuesta y un estribillo con armonía móvil en ciclos de dieciséis compases. La tormenta mantiene el riff. La victoria resuelve en mi mayor.

La cuerda digital de 256 muestras por ciclo recoge la posición de la púa y pierde agudos progresivamente por realimentación filtrada. Se usan afinaciones, posiciones y retardos distintos a izquierda y derecha. El amplificador aplica distorsión con sobremuestreo doble y filtros a 88 y 3250 Hz. Dos filtros de resonancia y dos retornos cortos de sala dan cuerpo a las guitarras. Las notas largas de la solista incorporan estiramiento de cuerda y vibrato. El bajo emplea una tercera posición de ataque. Los parches combinan tonos descendentes y ruido de impacto, con caja, platos, hi-hats y redobles de toms.

## Prueba aislada

Ejecuté `node audio-test.js` con Chrome sin interfaz y la red desactivada. El módulo se compiló en memoria con esbuild. No hubo contexto antes del clic ni un segundo temporizador tras repetir start(). De 80 contactos de prueba se reprodujeron 60, correspondientes a los intervalos con movimiento. Se recibieron los cuatro índices y el arreglo pasó por las capas 0, 1, 2, 3, 4, 3, 1 y 0.

A volumen máximo observé 66 voces simultáneas como máximo y un pico absoluto de 0,663 en la mezcla mono con ventanas de 4096 muestras cada 25 ms. La ganancia maestra al silenciar fue cero. La primera prueba consultaba el parámetro de ganancia musical en pausa y falló. Cambié la comprobación para medir la señal del bus con un analizador. El pico fue cero en pausa y 0,546 tras reanudar. Quedaron cero voces temporales 4,1 segundos después de detener el secuenciador. La prueba no mide cada canal por separado, la sincronización visual ni la calidad por escucha.
