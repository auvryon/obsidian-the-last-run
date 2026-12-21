# Pruebas de OBSIDIAN

## Simulación

- `npm test` pasó. Comparó la distancia tras tres segundos con sprint y salto a 30, 60 y 120 FPS simulados, comprobó altura superior a 2 m y aterrizaje. Verificó reproducibilidad y separación de 1.000 rutas, contacto frontal y lateral a 27,4 m/s, un único golpe por contacto, activación de invulnerabilidad, derrota, salto anticipado, agua, garras, dintel, cambio de tramo, restauración del índice de ruta y paso al segundo ciclo sin fin.
- La campaña de semilla 26 con el controlador automático terminó con cinco cambios de región y victoria en Explorer (753,2 s), Survivor (710,4 s) y Predator (673,0 s).
- `node campaign-test.js` completó las semillas 0 a 999 alternando dificultad. En las 1.000 campañas hubo victoria sin daño. El controlador conoce el reto siguiente y calcula cuándo saltar, agacharse o apartarse. Esto acredita una trayectoria viable para cada caso ensayado. La dificultad para personas y los tiempos de reacción reales requieren pruebas de juego humanas.

## Integración y revisión visual

- `node check.js` abrió una copia aislada de OBSIDIAN.html en un directorio temporal mediante file, con Chrome sin conexión y sin recursos vecinos. Se registró únicamente la carga del propio HTML. No se detectaron errores JavaScript ni de consola en la ejecución final. Se ejercitaron Jugar, sprint, desplazamiento, salto, pausa, reinicio y diagnóstico.
- `node visual.js` genera una compilación temporal instrumentada para inspeccionar regiones y resultados directamente. Se revisaron imágenes de la portada, primer plano del animal en la portada, dunas, sprint, salto, pausa, cañón, ruinas, tormenta, oasis, selva, victoria y derrota. Las estadísticas de resultados de esas capturas son sintéticas. La victoria por recorrido completo se probó por separado en la simulación.
- Se corrigieron el solapamiento del título con el hocico, el ángulo del animal, el contacto con el terreno, el color de obstáculos y un error de compilación GLSL durante el ajuste de sombras. La primera prueba de resultados colocaba el índice de ruta en -1 fuera del recorrido. Se corrigió el programa de pruebas.
- Pruebas del mezclador independiente en AUDIO.md. Falta una evaluación auditiva humana.

## Verificación manual pendiente

Probar en GPU real con aceleración habilitada. Recorrer los seis tramos, verificar visibilidad de barreras en los extremos, probar pérdida de foco, restauración del contexto, continuar tras cerrar el navegador y almacenamiento bloqueado. Revisar controles táctiles en dispositivo real. Se recomienda repetir con varios jugadores para ajustar el aprendizaje inicial. No se certifican ausencia de clipping, estabilidad durante horas ni cobertura completa de los requisitos visuales. Ver DESIGN.md para las simplificaciones.

## Segunda revisión gráfica

Se repitieron las pruebas de simulación de test.js. La lógica de race.js no cambió. En Chrome se revisaron las seis regiones, las pantallas de resultado, la salida y las cámaras de juego. Se corrigieron el uso de un identificador reservado de GLSL y una pantalla negra transitoria durante la adaptación de resolución. Las vistas del modo High se obtuvieron abriendo el HTML con preferencias de calidad fijas. La prueba de 60 reinicios tras la incorporación de las nuevas texturas, vegetación, aves y cascadas mantuvo 69 geometrías y 4 texturas en las seis muestras de Low. El ajuste facial final y la sincronización del audio se verifican por separado del ensayo de reinicios.

La revisión de recursos confirma que las dos imágenes WebP se incluyen en el HTML final. No se usa el servicio de generación durante la partida. La prueba aislada del sintetizador precede al ajuste de pisadas, y no incluye una evaluación musical subjetiva.

## Salto y rock instrumental

- npm test pasó. A 30, 60 y 120 FPS simulados, el despegue ocurrió a los 50 ms y el contacto a los 908 ms. Se comprobó que las extremidades se extienden en direcciones opuestas y que los pies posteriores siguen elevados al apoyar las patas delanteras. Se corrigió una regresión en el salto almacenado antes de aterrizar.
- Se repitieron 1.000 campañas de campaign-test.js con la física modificada. Las 1.000 terminaron sin daño con el controlador automático.
- Se revisaron 15 poses de perfil en docs/capturas/salto.jpg y las vistas de las seis regiones. Se ajustó el alcance al descender y el desfase del apoyo posterior. En una compilación intermedia se mantuvieron 65 geometrías y 5 texturas durante 60 reinicios. Un inicio de Chrome se interrumpió al abrir la página. Al repetir la prueba y en el HTML final check.js terminó sin errores de consola ni solicitudes externas.
- Se probó el sintetizador en Chrome. Véase AUDIO.md para las mediciones y las limitaciones de la prueba.

## Evolución V2

- Pruebas físicas en Node. Se alcanzaron sprint, derrape, frenado, reposo, caminata, trote y galope a 30, 60 y 120 FPS. La posición permaneció fija al soltar el freno tras detenerse. Se verificó una entrada por evento para las 25 clases a 27,4 m/s, el salto de las 16 clases nuevas, el cruce lateral entre pasos sucesivos y huecos entre miembros de la estampida.
- campaign-test.js completó 1.000 rutas sin daño con el controlador automático antes del ajuste individual de la estampida. Después del ajuste se repitieron las pruebas físicas, las campañas de la semilla 26 y endurance.js. En tres horas simuladas de modo sin fin, una por frecuencia, se recorrieron unos 64,62 km por hora, cinco vueltas completas y 32 cambios de región en cada una. El controlador conoce las posiciones futuras. Estos resultados no determinan la dificultad humana.
- El ensayo de contacto con receptor de audio simulado contó, en dos segundos por marcha, 0 pisadas en reposo, 12 a 2 m/s, 17 a 6 m/s, 23 a 16 m/s y 30 a 27 m/s a las tres frecuencias ensayadas. El motor real se verificó por separado con audio-test.js. music-test.js midió el bus musical del HTML en Chrome sin conexión. La señal RMS fue de 0,174 en menú y 0,161 en carrera. Con música a cero y en pausa dio cero. Al reanudar volvió a 0,171. No se evaluó la mezcla por escucha.
- keyboard-test.js recorrió configuración, controles y créditos desde el menú. Cambió la dificultad y el movimiento reducido, arrancó con Espacio, frenó, eligió las tres marchas y volvió al menú por la pausa. Se usaron solo teclas y se comprobaron los indicadores de foco y marcha.
- check.js abrió el HTML final en una carpeta temporal aislada con el navegador offline. Solo se cargó el archivo local, sin errores de JavaScript ni de consola. v2-session.js completó tres campañas con controles automáticos y pasos físicos acelerados en Chrome. Las tres alcanzaron 12.000 m con 100 puntos de vida, 68 geometrías y 5 texturas. El navegador procesó audio y dibujo entre bloques de física. No equivalen a tres campañas jugadas a velocidad normal.
- v2-visual.js capturó las 25 clases de evento y forzó el paso adicional de desenfoque y calor en una copia temporal. No se detectaron errores de compilación ni de ejecución. Imágenes seleccionadas en docs/capturas/peligros-v2.jpg.

### Huellas y partículas en Desierto y Aurora boreal

- `node trail-test.js` y `node trail-test.js --standard` avanzan la carrera y el salto a 60 pasos de animación por segundo. Comprueban que haya pisadas y partículas al galopar, que no aumenten las pisadas en vuelo y que al aterrizar aparezcan dos marcas y una descarga de partículas. Guardan capturas en /tmp para revisar el resultado. El segundo comando activa los materiales estándar sobre el mismo renderizador de prueba.
- `node winter-test.js` abre una copia aislada del HTML con Chrome sin red, comprueba el selector con teclado, la persistencia al recargar y el retorno al desierto desde la pausa.
