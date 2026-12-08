# Pulso Comercial

**La facturación creció un 6,9 %. ¿Por qué habría que revisar las rutas de venta?**

[**Abrir la demo interactiva →**](https://albarracincristian.github.io/pulso-comercial/) · [Caso de negocio](CASO.md) · [Modelo y fórmulas](METRICAS.md) · [Pruebas](test/metrics.test.js)

[![Resumen del 18 de noviembre de 2026 con volumen, facturación, clientes, curva de ventas y mix por canal](assets/resumen.svg)](https://albarracincristian.github.io/pulso-comercial/)

En distribución de bebidas, vender más pesos puede ocultar una pérdida de volumen y de puntos de venta activos. Diseñé este tablero para que una persona a cargo de un equipo comercial pueda detectar esa diferencia, localizar el canal que la explica y revisar sus objetivos antes del cierre.

Esta versión de portfolio recrea reglas de un proyecto de gestión comercial con **datos completamente sintéticos**. Funciona en el navegador, sin cuenta, credenciales, archivos privados ni acceso a un ERP. Las cifras describen una simulación.

## Una reunión de ventas en tres pasos

1. **Resumen.** Con noviembre de 2026 seleccionado, compará del 1 al 18 contra las mismas fechas de 2025. El volumen cae **10,8 %** y los clientes con compra pasan de **375 a 325**. Elegí *Proximidad* en Canal. Esa apertura explica una pérdida de 432,31 HL, mayor que la caída neta de la distribuidora.
2. **Históricos.** Restablecé los filtros. Elegí *Cervezas* y después *Bruma*. La marca representa **60,6 %** del volumen de la unidad en noviembre y **63,1 %** desde enero. La diferencia permite plantear una pregunta sobre el mix, aunque por sí sola no identifica una causa.
3. **Objetivos.** Restablecé los filtros y probá **6.000 HL**. La asignación usa el volumen de cada ruta en los tres meses cerrados anteriores. Las metas enteras suman exactamente 6.000. Comparalas con el cierre proyectado de **5.146 HL**.

El botón **Descargar CSV** exporta las tablas de la vista con su corte y sus filtros. Las cantidades monetarias se muestran en millones de pesos argentinos nominales.

## Decisiones de producto e ingeniería

| Problema comercial | Decisión | Cómo se comprueba |
| --- | --- | --- |
| Una venta puede tener varias líneas y devoluciones | Consolidar litros netos por cliente antes de contar compradores | [Pruebas de cobertura](test/metrics.test.js) |
| Un mes abierto parece peor al compararlo con uno completo | Usar el mismo día de corte y separar la proyección | [Cálculo del período](docs/metrics.js) |
| Al elegir una marca, el peso puede dar siempre 100 % | Conservar solo la unidad de negocio en el denominador | [Definiciones y ejemplos](METRICAS.md) |
| Redondear metas por vendedor altera el total | Repartir el remanente por restos mayores | [Simulador](docs/metrics.js) |

## Ejecutar en local

Se necesita Node.js 20 o superior. El proyecto no requiere paquetes externos ni una etapa de compilación.

```sh
git clone https://github.com/albarracincristian/pulso-comercial.git
cd pulso-comercial
npm test
npm start
```

Abrí [localhost en el puerto 4173](http://127.0.0.1:4173). Para regenerar la imagen del README a partir de los mismos datos y la misma curva, ejecutá `npm run preview`.

## Arquitectura

```mermaid
flowchart LR
    A[Generador reproducible] --> B[Movimientos de venta]
    B --> C[Filtros y métricas]
    C --> D[Tablas y curva SVG]
    C --> E[Distribución de objetivos]
    D --> F[Exportación CSV]
    E --> F
```

- [Datos](docs/data.js) genera 67.272 movimientos de 420 clientes potenciales entre enero de 2024 y el 18 de noviembre de 2026. La semilla fija permite reproducir el caso.
- [Motor de métricas](docs/metrics.js) contiene funciones puras que se ejecutan tanto en el navegador como en las pruebas de Node.js.
- [Interfaz](docs/app.js) y [curva](docs/chart.js) usan JavaScript, HTML, CSS y SVG nativos. GitHub Pages publica la carpeta `docs/`.
- [Guía técnica](METRICAS.md) documenta el contrato de datos, las decisiones de cálculo y las limitaciones de la simulación.

## Alcance y autoría

**Cristian B. Albarracin** · [GitHub](https://github.com/albarracincristian)

Mi aporte desde la gestión comercial fue definir qué decisiones debía facilitar el tablero, especificar las reglas de negocio y validar cómo se interpretan los indicadores. El desarrollo de esta versión contó con asistencia de IA. Los resultados del ejemplo no representan el desempeño de una empresa ni una estimación de impacto real.
