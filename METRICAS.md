# Modelo de datos y criterios de cálculo

[Volver al proyecto](README.md) · [Motor](docs/metrics.js) · [Pruebas](test/metrics.test.js)

## Grano y cobertura

Cada fila equivale al movimiento de una marca para un cliente, una ruta y un día. Una devolución revierte litros y pesos. El generador usa enteros para ambos campos y convierte los litros a hectolitros después de sumar.

| Campos | Significado |
| --- | --- |
| `year, month, day` | Fecha comercial con mes desde 1 |
| `client` | Identificador numérico sintético, estable entre meses |
| `unit, brand` | Unidad y marca ficticia |
| `channel, team, rep` | Canal de venta, equipo y ruta |
| `liters, amount` | Litros y pesos argentinos con signo |

El escenario tiene cuatro canales, tres unidades, cuatro marcas, dos equipos y seis rutas. La asignación de cliente a canal y ruta es estable. En producción habría que modelar cambios de cartera y validar identificadores de transacción antes de sumar. El generador presupone meses completos hasta octubre de 2026 y un último período parcial conocido. No hay datos reales ni sincronización en segundo plano.

## Indicadores

- **Volumen** equivale a la suma de litros netos dividida por 100.
- **Facturación** suma los pesos de ventas y devoluciones. Se divide por un millón solo para mostrar el resultado. El generador introduce diferencias nominales de precio entre años.
- **CCC** cuenta clientes cuya suma de litros dentro del filtro y mes es positiva. Una venta y su reversión total aportan cero compradores. Dos compras del mismo cliente aportan uno.
- **Variación interanual** equivale a valor actual dividido por el anterior menos uno. El último mes se compara hasta el mismo día en cada año. Los meses cerrados se toman completos en Históricos.
- **Mix por canal** divide el volumen de cada canal por el volumen total después de aplicar todos los filtros. Elegir un solo canal lleva su mix al 100 % si hay volumen.
- **Peso UM** divide el valor del mes seleccionado por el de su unidad en ese mes. **Peso YTD** divide los acumulados desde enero al mismo corte. La base conserva solo la unidad. Si no se selecciona una unidad se incluyen todas. No se promedian porcentajes mensuales.
- **CCC YTD** suma los conteos mensuales. Mide clientes-mes, no compradores únicos anuales. Si los litros netos de un cliente son negativos en una marca, su inclusión puede variar según el nivel de agregación.
- **Cierre** multiplica lo vendido al corte por las jornadas totales y divide por las transcurridas. Un sábado vale media jornada, un domingo cero y los descansos ilustrativos de noviembre cero. Es una extrapolación lineal sin ajuste por eventos o faltantes.
- **Sin base** se muestra un guion cuando el denominador es cero o falta. Un numerador de cero con base positiva sí da 0 %.

### Ejemplo reproducible

Con Cervezas y Bruma, la venta al 18 de noviembre de 2026 es 988,8 HL. Al quitar solo la marca se obtiene el total de la unidad. La división da **60,6 %**. En CCC, 252 clientes de Bruma sobre 299 de Cervezas dan **84,3 %**. Un mismo cliente puede comprar dos marcas, por eso sus coberturas no necesariamente suman 100 %.

## Asignación de metas

1. Partir de un objetivo entero en HL para la selección actual. Se sugiere el mismo mes completo de 2025 más 5 %, redondeado.
2. Sumar por ruta los tres meses previos cerrados. Enero toma octubre, noviembre y diciembre del año anterior. Una base negativa se limita a cero.
3. Multiplicar la participación de cada ruta por el objetivo. Asignar primero las partes enteras y distribuir el saldo según los mayores restos decimales. Si empatan, se conserva el orden de entrada.
4. Verificar que la suma coincida con el objetivo. Sin volumen histórico positivo, el motor devuelve una asignación ausente.

Por ejemplo, para una meta de 5 HL y tres rutas con igual peso, el resultado es 2, 2 y 1. La simulación no persiste cambios.

## Separación del entorno operativo

Esta edición usa únicamente los módulos de la carpeta `docs/`. Un despliegue con un ERP requeriría un servicio autenticado, secretos del lado servidor, controles de acceso, trazabilidad de las extracciones y validación de cortes. Esos componentes se excluyeron de la versión pública. Nunca se deben incorporar bases, libros de trabajo o registros de clientes a este repositorio.
