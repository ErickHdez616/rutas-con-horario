# Rutas con horario

[Comparar recorridos](https://erickhdez616.github.io/rutas-con-horario/) · [Revisar comprobantes](https://erickhdez616.github.io/rutas-con-horario/#pruebas) · [English summary](#english-summary)

¿Qué pasa si una unidad sale con 24 envases y recoge siete vacíos en la primera parada? Si solo entrega dos, la siguiente carga sería de 29. Con 26 espacios ya hay un problema, incluso si todavía hay tiempo.

Construí dos ejercicios con datos ficticios para que alguien de operaciones pueda cuestionar una ruta antes de autorizarla y revisar un expediente al regreso. Usé asistencia de IA durante el desarrollo. El cálculo funciona localmente con reglas explícitas.

![Mapa esquemático y hoja con el último minuto de recepción de cada parada](preview.jpg)

## El ensayo de seis paradas

1. Pulsa **Ir al más cercano**. Revisa la primera carga y el cierre del punto D.
2. Pulsa **Comparar todo** y elige D. Hay tres minutos de margen. Las letras en la parte inferior del plano cambian el detalle bajo la tabla.
3. Cambia la salida a las 09:05. Solo queda una secuencia posible. A las 09:10 no queda ninguna con 26 espacios. Adelantar un minuto o conseguir 29 espacios resuelve este ejemplo. Cada cambio requiere confirmación de la persona responsable.
4. Restablece y cambia a 22 espacios. Faltan dos desde la base.

|A las 09:00|Proximidad|Mejor orden factible|
|---|---:|---:|
|Orden|ABCDFE|BCDFEA|
|Tiempo en camino|110 min|110 min|
|Espera y servicio|9 + 52 min|0 + 52 min|
|Carga máxima|29|24|
|Fin de servicio en D, que cierra a las 10:15|10:31|10:12|
|Regreso con 19 envases|11:51|11:42|

El ejemplo muestra por qué cuidar los horarios y la capacidad aunque el tiempo al volante coincida. Los nueve minutos de diferencia son espera simulada. Para medir el valor real pediría al responsable comparar recorridos en paralelo y contar incumplimientos, viajes extraordinarios y minutos de revisión, con fechas y volúmenes equivalentes.

## Reglas del recorrido

- Una unidad, una salida, todas las entregas cargadas desde el principio y una visita a cada punto. Se descarga antes de recoger. Cada envase usa un espacio. No se modelan peso ni peligros de la carga.
- Los minutos se cuentan desde las 09:00. El regreso debe ocurrir hasta las 12:30 inclusive. Se puede esperar a que abra un punto y hay que terminar antes o al cierre. Cada trayecto usa la distancia por cuadrícula multiplicada por los minutos por tramo, más dos minutos fijos, incluso al volver.
- Pruebo todos los órdenes de una a siete paradas. Descarto los que fallan. Primero minimizo el traslado, luego la hora de regreso y finalmente uso orden alfabético para desempatar. En el caso inicial sirven tres de 720 y dos empatan en los primeros dos criterios. Los motivos de descarte se pueden superponer.
- Si ninguna cumple, busco por separado la menor anticipación hasta las 09:00 y la menor ampliación de capacidad hasta diez espacios extra. Pueden existir otros cambios fuera de ese rango.
- El plano es esquemático. Las líneas pueden superponerse y el número pequeño marca el turno de visita. En una operación real habría que medir la matriz de tiempos por franja, restricciones de circulación, pausas, tráfico y dimensiones del vehículo. Este ejercicio no proporciona navegación.

## Después de la entrega

El segundo ejercicio es un lote **independiente** de 16 expedientes. Verifico cantidades de salida y retorno, daño, secuencia, acuse, foto y el mayor intervalo entre carga, actualizaciones y descarga. Por cada viaje, una repetición idéntica del mismo identificador se omite. Si el contenido cambia, retiro las versiones en conflicto y pido revisión.

Con un máximo de 30 minutos, cuatro expedientes pasan los controles y 12 se detienen. Se omiten dos repeticiones. V07 tiene acuse y foto registrados, pero hubo una hora sin actualización. Si cambias el máximo a 60, pasan seis. V05 sigue con un envase faltante. El umbral es una condición de prueba. Un registro de presencia no acredita la autenticidad de una foto o firma. No se envían avisos ni se autorizan pagos.

## Reproducir sin credenciales

Requiere Node.js 22 o posterior. Para la segunda implementación utilicé Python 3.11. Ambos ejecutan el ejemplo sin instalar librerías.

```sh
node cli.js
node cli.js check BCDFEA
node cli.js sample | node cli.js solve -
node cli.js receipts
node cli.js events | node cli.js receipts -
node --test test/routes.test.js
node choices.js
python reference.py | node check.js
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Usa [la interfaz local](http://127.0.0.1:8080/). `sample` imprime el contrato de ruta como JSON y `events` el de viajes. Los comandos que terminan en `-` aceptan esas estructuras por entrada estándar. Los ejemplos solo utilizan identificadores ficticios. Separa los datos de práctica de cualquier operación real.

En el navegador, las 210 combinaciones de los tres selectores producen 43 recomendaciones individuales de cambio de capacidad u horario. Comprobé que se pueden seleccionar y que al hacerlo se reproduce la ruta propuesta. En cinco casos con tránsito de tres minutos y salida a las 09:30, el último horario viable es 09:28. Añadí esa opción al selector después de probarlo.

Las 42 pruebas cubren ventanas exactas, capacidad de salida, regresos, empates, repeticiones y expedientes contradictorios. Comparé además el número de rutas válidas, los empates y el óptimo con otra implementación en Python en 480 escenarios de los mismos seis puntos. Cada una inspeccionó 345,600 órdenes. Coincidieron en las 480 comparaciones. Había solución en 218 escenarios, 66 tenían empate óptimo y recorrer por proximidad cumplía en 42. En los otros 176 con solución, la proximidad fallaba pese a igualar el tiempo de traslado de la opción válida. En los 42 éxitos por cercanía el tránsito era de dos minutos por tramo. Los 480 escenarios del ensayo por consola y los 210 de la interfaz son muestras diferentes. Son variaciones deliberadas de un mismo problema.

**Prueba favorable para la ruta por cercanía.** Con salida 09:00, 29 espacios y 2 minutos por tramo, los dos métodos cumplen con 62 minutos en movimiento. La cercanía regresa a las 11:05 y la alternativa BDCFEA a las 10:54. En el selector del navegador la cercanía cumple en ocho configuraciones.

## English summary

I built a small, exact route planner for returnable packaging and a separate proof-of-delivery review exercise. In the synthetic example, ordering by distance overloads the van and finishes at stop D sixteen minutes late. A feasible sequence uses the same driving time and meets all six windows. The browser lets a dispatcher inspect each handoff and change assumptions. The second screen shows which records require a human check. No addresses, live tracking, signatures or external requests are needed.
