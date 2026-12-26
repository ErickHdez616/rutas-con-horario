# Rutas con horario

[Comparar recorridos](https://erickhdez616.github.io/rutas-con-horario/) · [Revisar comprobantes](https://erickhdez616.github.io/rutas-con-horario/#pruebas) · [English summary](#english-summary)

La parada más próxima recibe dos envases llenos y devuelve siete vacíos. Si salgo con 24 envases, me quedarían 29 a bordo en una unidad de 26 espacios. Por eso incorporé la carga de regreso al cálculo de cada tramo.

[![Plano de reparto con el recorrido y las horas de cierre](preview.jpg)](https://erickhdez616.github.io/rutas-con-horario/)

## Tres rutas de 720

Con salida a las 09:00 y cuatro minutos por tramo, solo tres secuencias cumplen las condiciones. Dos vuelven a las 11:42 con el mismo tiempo en camino. En la ruta elegida, el servicio en el depósito termina apenas tres minutos antes de cerrar.

|A las 09:00|Proximidad|Mejor orden factible|
|---|---:|---:|
|Orden|ABCDFE|BCDFEA|
|Tiempo en camino|110 min|110 min|
|Espera y servicio|9 + 52 min|0 + 52 min|
|Carga máxima|29|24|
|Fin de servicio en D, que cierra a las 10:15|10:31|10:12|
|Regreso con 19 envases|11:51|11:42|

Los nueve minutos de diferencia corresponden a la espera. Ambas secuencias recorren la misma distancia. Con salida a las 09:05 queda una sola ruta viable. A las 09:10 ya hace falta adelantar la salida un minuto o disponer de 29 espacios.

## Reglas del recorrido

- Una unidad, una salida, todas las entregas cargadas desde el principio y una visita a cada punto. Se descarga antes de recoger. Cada envase usa un espacio. No se modelan peso ni peligros de la carga.
- Los minutos se cuentan desde las 09:00. El regreso debe ocurrir hasta las 12:30 inclusive. Se puede esperar a que abra un punto y hay que terminar antes o al cierre. Cada trayecto usa la distancia por cuadrícula multiplicada por los minutos por tramo, más dos minutos fijos, incluso al volver.
- Enumero los órdenes de una a siete paradas. Descarto los que fallan. Primero minimizo el traslado, luego la hora de regreso y finalmente uso orden alfabético para desempatar. Los motivos de descarte se pueden superponer.
- Si ninguna cumple, busco por separado la menor anticipación hasta las 09:00 y la menor ampliación de capacidad hasta diez espacios extra. Pueden existir otros cambios fuera de ese rango.
- Construí una cuadrícula de seis paradas y asigné horarios y cantidades a cada una. El número junto a la letra indica el turno de visita. Para planificar con direcciones reales harían falta tiempos medidos por franja horaria, dimensiones del vehículo, pausas y restricciones de circulación.

## Después de la entrega

Para revisar comprobantes preparé un lote separado de 16 expedientes de entrega. Verifico cantidades de salida y retorno, daño, secuencia, acuse, foto y el mayor intervalo entre carga, actualizaciones y descarga. Por cada viaje, una repetición idéntica del mismo identificador se omite. Si el contenido cambia, retiro las versiones en conflicto y pido revisión.

Con un máximo de 30 minutos, cuatro expedientes pasan los controles y 12 se detienen. Se omiten dos repeticiones. V07 tiene acuse y foto registrados, pero hubo una hora sin actualización. Si cambias el máximo a 60, pasan seis. V05 sigue con un envase faltante. El límite es configurable. Los registros documentan la presencia de cada comprobante. La revisión de autenticidad de una foto o firma queda fuera del cálculo.

## Cálculo independiente

Requiere Node.js 22 o posterior. Para la segunda implementación utilicé Python 3.11. Desarrollé el planificador con asistencia de IA y verifiqué el cálculo con una implementación independiente. Ambos programas se ejecutan sin dependencias externas.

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

Usa [la interfaz local](http://127.0.0.1:8080/). `sample` imprime el contrato de ruta como JSON y `events` el de viajes. Los comandos que terminan en `-` aceptan esas estructuras por entrada estándar. Los datos de partida están en [base.js](docs/base.js) y los expedientes en [ledger.js](docs/ledger.js).

En el navegador, las 210 combinaciones de los tres selectores producen 43 recomendaciones individuales de cambio de capacidad u horario. Comprobé que se pueden seleccionar y que al hacerlo se reproduce la ruta propuesta. En cinco casos con tránsito de tres minutos y salida a las 09:30, el último horario viable es 09:28. Incluí las 09:28 en el selector para que ese resultado se pueda aplicar.

Las 42 comprobaciones automatizadas cubren ventanas exactas, capacidad de salida, regresos, empates, repeticiones y expedientes contradictorios. Comparé además el número de rutas válidas, los empates y el óptimo con otra implementación en Python en 480 escenarios de los mismos seis puntos. Cada una inspeccionó 345,600 órdenes. Coincidieron en las 480 comparaciones. Había solución en 218 escenarios, 66 tenían empate óptimo y recorrer por proximidad cumplía en 42. En los otros 176 con solución, la proximidad fallaba pese a igualar el tiempo de traslado de la opción válida. En los 42 éxitos por cercanía el tránsito era de dos minutos por tramo. La consola compara 480 configuraciones y la interfaz ofrece 210. Ambos conjuntos proceden del mismo plano.

**Cuándo funciona la cercanía.** Con salida 09:00, 29 espacios y 2 minutos por tramo, los dos métodos cumplen con 62 minutos en movimiento. La cercanía regresa a las 11:05 y la alternativa BDCFEA a las 10:54. En el selector del navegador la cercanía cumple en ocho configuraciones.

## English summary

I built a route planner that accounts for the empty containers picked up at each stop. In the grid I designed, three of the 720 possible routes meet both the load and delivery constraints. Two return at 11:42. The nearest-stop strategy requires the same 110 minutes of driving, yet overloads the van and finishes 16 minutes after the depot closes. A separate view checks delivery records for missing receipts, damaged containers and long gaps between updates.
