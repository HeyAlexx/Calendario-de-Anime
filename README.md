# Calendario de anime

**Anime Calendar · by Code Alex**

Calendario visual de estrenos de anime por temporada, desarrollado con **HTML, CSS y JavaScript vanilla**. Una página estática para consultar portadas, fechas y sinopsis, con tema claro/oscuro y un ambiente estacional personalizable.

![Calendario de anime en tema oscuro](docs/images/calendario.png)

## Características

- **68 fichas** del inventario de Invierno 2027: 62 series de televisión, 1 corto, 4 películas y 1 especial.
- Portada, título alternativo cuando existe, material de origen, estudio, temporada conocida, fecha y sinopsis en español.
- Navegación por categorías y opción **Leer más** en las sinopsis largas.
- Diseño adaptable a móviles y cambio de tema mediante el icono de sol/luna.
- Fondo de sakura, hojas o nieve con SVG y **Anime.js 4.2.2**, distribuido localmente.
- Panel compacto con ajustes en tiempo real y preferencias independientes por estación en `localStorage`.
- Acceso por teclado, foco visible y respeto a `prefers-reduced-motion`.

No requiere instalación de paquetes, compilación, backend, base de datos ni claves de API.

## Ejecutar localmente

```bash
git clone https://github.com/HeyAlexx/Calendario-de-Anime.git
cd Calendario-de-Anime
python -m http.server 8000
```

Abre [http://localhost:8000](http://localhost:8000). Cierra el servidor con `Ctrl+C`.

También puede abrirse `index.html` directamente; las verificaciones de navegador se realizaron por HTTP local. Las portadas remotas requieren conexión a internet y muestran un reemplazo local si no están disponibles.

## Editar el contenido

Las fichas están centralizadas en **`data.js`**, sin duplicar información. Edita sus campos:

| Campo | Contenido |
|---|---|
| `title`, `titleAlt` | Nombre y título alternativo |
| `format` | `TV`, `SHORT`, `MOVIE` o `SPECIAL` |
| `sourceType`, `studio` | Material de origen y estudio |
| `edition`, `releaseDate` | Temporada o entrega y fecha |
| `synopsis` | Sinopsis en español |
| `synopsisSource`, `synopsisScope` | Fuente y alcance de la sinopsis |
| `imageUrl`, `sourceOrder` | URL de portada e identificador único de la ficha |

Conserva `null` cuando no haya un dato confirmado y un `sourceOrder` diferente por ficha. Si cambias el inventario, actualiza también el total y los conteos de navegación de `index.html`. Las secciones del catálogo se generan automáticamente desde los registros.

El alcance de una sinopsis puede ser `serie` (premisa general), `entrega` (argumento específico) o `avance` (información promocional). Su procedencia se conserva en los datos y en [FUENTES.md](FUENTES.md), aunque no se muestre como texto auxiliar en las tarjetas.

El inventario conserva las fechas de origen, incluidas algunas fuera del trimestre. Los estrenos y datos pendientes deben confirmarse con las fuentes correspondientes al actualizar el calendario.

## Personalizar el fondo

Pulsa **⚙ Ajustes del fondo**, junto a «Pausar fondo». Los cambios se aplican sin recargar y mantienen el mismo reloj de animación mientras editas los parámetros.

| Ajuste | Rango | Inicial |
|---|---|---|
| Densidad | 0–800% | 400% |
| Velocidad de caída | 0–400% | 200% |
| Intensidad del viento | 0–400% | 200% |
| Dirección del viento | −180° a 180° | 0°; otoño 180° |
| Tamaño | 25–300% | 150% |
| Opacidad | 0–100% | 80% |
| Turbulencia | 0–100% | 40% |
| Rotación | 0–300% | 100% |
| Ráfagas | 0–100% | 50% |
| Desenfoque | 0–5 px | 0,5 px |

Incluye selector de estación de prueba, interruptores de viento dinámico, profundidad y partículas, además de **Restaurar**, **Guardar** y **Copiar JSON**. El panel se cierra al pulsar fuera o con `Escape`.

- Cada estación conserva su configuración independiente. **Guardar** almacena las configuraciones de la sesión; **Restaurar** recupera la configuración inicial de la estación actual.
- La estación de prueba solo cambia el ambiente. Al recargar se usa la estación del catálogo definida en `CATALOG_SEASON`, con sus ajustes guardados.
- Los porcentajes relativos multiplican la configuración base de `SEASONAL_CONFIG`. La opacidad representa el alfa máximo, modulado por las tres capas de profundidad.
- En invierno se muestran 112 partículas iniciales en escritorio y 48 en móvil. La densidad se reduce en pantallas pequeñas.
- El fondo se pausa al ocultar la pestaña o desactivar las partículas y se deshabilita con movimiento reducido. El panel sigue disponible para editar y guardar.

## Estructura

```text
index.html                 Encabezado, navegación, iconos y footer
styles.css                 Diseño adaptable, temas y estilos de marca
data.js                    Inventario de las 68 fichas
script.js                  Renderizado del catálogo y cambio de tema
seasonal-background.js     Motor ambiental y configuración base
seasonal-controls.js       Panel de ajustes y exportación JSON
assets/seasonal/            SVG de las cuatro estaciones
assets/vendor/              Anime.js y su licencia MIT
docs/images/                Vista previa del proyecto
FUENTES.md                 Fuentes y alcance de las sinopsis
```

## Comprobaciones

Verificado en Chromium: 68 fichas, navegación, «Leer más», cambio de tema, controles ambientales, persistencia por estación y seis anchos entre 320 y 1920 px sin desbordamiento. Se comprobaron ambos temas, teclado y reducción de movimiento. Las comprobaciones automatizadas de accesibilidad no detectaron infracciones en el subconjunto WCAG 2/2.1 AA evaluado.

Son pruebas de navegador y laboratorio; no equivalen a una certificación de accesibilidad ni a validación en todos los dispositivos físicos.

## Créditos

Creado por **Code Alex** · [@HeyAlexx](https://github.com/HeyAlexx).

Los derechos de las obras y sus materiales pertenecen a sus respectivos titulares y se utilizan únicamente con fines informativos. La organización del inventario toma como referencia el [chart de Grupo DINAMO / Yurika-Chan](https://www.grupodinamo.com.co/2008/03/chart-estrenos-temporada-de-invierno_41.html).

Anime.js se incluye bajo su [licencia MIT](assets/vendor/ANIME-LICENSE.md). Referencia de diseño: [Unslop, de Damir Sokolovsky](https://heydamir.design/unslop), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Copyright © 2026 by Code Alex

