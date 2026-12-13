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
- Identidad gráfica oficial con mascota: logo adaptable, favicon multirresolución e imagen social alojados en `assets/brand/`.

El navegador recibe HTML completo: las 68 fichas y sus sinopsis se pueden leer sin JavaScript. La generación usa Node.js y sus módulos incluidos, sin instalar paquetes. El alojamiento final solo necesita servir archivos estáticos.

## Ejecutar localmente

```bash
git clone https://github.com/HeyAlexx/Calendario-de-Anime.git
cd Calendario-de-Anime
node scripts/build.mjs
node scripts/serve.mjs --port 8000
```

Abre [http://localhost:8000](http://localhost:8000). Cierra el servidor con `Ctrl+C`.

Usa Node.js 22, indicado en `.node-version` (verificado con 22.22). El build genera **`dist/`** y el servidor local sirve esa carpeta. Como alternativa: `python -m http.server 8000 --directory dist`. El servidor Node es únicamente una herramienta de vista previa; no se despliega como backend. Las portadas remotas requieren conexión y cuentan con un reemplazo local.

## Páginas y publicación

- `/`: índice de temporadas disponibles.
- `/2027/invierno/`: las 68 fichas actuales.
- `/404.html`: página de error con enlace al índice.

`site.config.json` centraliza `SITE_URL` (solo el origen, sin ruta) y `BASE_PATH` (vacío o la ruta del proyecto). El destino de producción aprobado es `https://anime.codealex.com`, con `BASE_PATH: ""`, para Cloudflare conectado al repositorio. Los metadatos y el sitemap se generan para ese destino; esta configuración no confirma un despliegue, DNS ni HTTPS operativos.

Cloudflare Pages debe conectar `HeyAlexx/Calendario-de-Anime`, rama **main**, preset **None**, comando **`node scripts/build.mjs`** y directorio público **`dist`**. La raíz del repositorio contiene fuentes y documentación, y no debe publicarse como carpeta estática. No hay instalación de paquetes ni secretos de build. La conexión de la cuenta Cloudflare, dominio y certificado siguen pendientes de verificación.

Las previews de ramas distintas de `main` generan noindex, conservando canonical de producción y sin sitemap para enviar. La salida incorpora `_headers` para evitar indexar hostnames de Pages. No hay GitHub Pages ni redirecciones a hostnames inventados. Consulta [DEPLOYMENT.md](DEPLOYMENT.md) para conectar GitHub, Custom domains, DNS, HTTPS, redirección 301 y validación; [SEO.md](SEO.md) documenta metadatos e indexación.

## Identidad gráfica

Los recursos oficiales se conservan sin recortar, recolorear ni cambiar de nombre en `assets/brand/`. El header enlaza al índice: en escritorio usa un `picture` con WebP de 480/960 px y respaldo PNG, proporción 3:1; hasta 720 px usa el isotipo PNG y texto HTML legible. Las dimensiones están reservadas y el logo no sustituye al H1 del calendario.

Todas las páginas incluyen el ICO, los PNG de 16/32/48/192 px y el icono Apple de 180 px. OG y Twitter usan `assets/brand/social-preview.jpg` de 1200 × 630 px, con URL de producción absoluta. No existe ni se añade una PWA. Los originales de alta resolución y la documentación privada del paquete se archivan fuera de la web pública. El footer y sus textos legales se mantienen íntegros.

## Editar el contenido

Las fichas están centralizadas en **`data/seasons/2027-invierno.json`**. Edita los datos, no el HTML generado:

| Campo | Contenido |
|---|---|
| `title`, `titleAlt` | Nombre y título alternativo |
| `format` | `TV`, `SHORT`, `MOVIE` o `SPECIAL` |
| `sourceType`, `studio` | Material de origen y estudio |
| `edition`, `releaseDate` | Temporada o entrega y fecha |
| `synopsis` | Sinopsis en español |
| `synopsisSource`, `synopsisScope` | Fuente y alcance de la sinopsis |
| `imageUrl`, `sourceOrder` | URL de portada e identificador único de la ficha |

Conserva `null` cuando no haya un dato confirmado y un `sourceOrder` diferente por ficha. Ejecuta `node scripts/build.mjs` después de editar. Las páginas, los conteos, los metadatos y el sitemap se regeneran desde la misma fuente; no hay que copiar manualmente las fichas.

Para añadir una temporada con datos reales, crea otro JSON en `data/seasons/` con `year`, `season` (`winter`, `spring`, `summer` o `autumn`), `entries` y opcionalmente `lastModified` con la fecha real de edición del contenido. El formato de cada ficha es el de la tabla anterior. El nombre del archivo es libre; la ruta se obtiene del año y la estación. Los archivos con `entries: []` no crean páginas. No se han añadido temporadas ficticias.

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
- La estación de prueba solo cambia el ambiente. Al recargar se usa la estación de la página generada (`data-catalog-season`), con sus ajustes guardados. El índice usa la temporada disponible más reciente.
- Los porcentajes relativos multiplican la configuración base de `SEASONAL_CONFIG`. La opacidad representa el alfa máximo, modulado por las tres capas de profundidad.
- En invierno se muestran 112 partículas iniciales en escritorio y 48 en móvil. La densidad se reduce en pantallas pequeñas.
- El fondo se pausa al ocultar la pestaña o desactivar las partículas y se deshabilita con movimiento reducido. El panel sigue disponible para editar y guardar.

## Estructura

```text
dist/                      Única salida pública generada (ignorada por Git)
dist/index.html            Índice de temporadas
dist/2027/invierno/         Calendario con contenido completo
dist/404.html              Error real para rutas inexistentes
templates/layout.html      Encabezado, iconos, controles y footer compartidos
scripts/build.mjs          Generador estático sin dependencias
scripts/serve.mjs          Vista previa HTTP local
tests/build.test.mjs       Pruebas del generador
site.config.json           Origen público y ruta base
data/seasons/*.json        Única fuente editable del catálogo
styles.css                 Diseño adaptable, temas y estilos de marca
script.js                  Mejora progresiva, tema y carga diferida del ambiente
seasonal-background.js     Motor ambiental y configuración base
seasonal-controls.js       Panel de ajustes y exportación JSON
assets/seasonal/            SVG de las cuatro estaciones
assets/brand/               Logo, isotipo, iconos e imagen social oficiales
assets/vendor/              Anime.js y su licencia MIT
docs/images/                Vista previa del proyecto
FUENTES.md                 Fuentes y alcance de las sinopsis
SEO.md                     Arquitectura, auditoría y pasos de indexación
dist/sitemap.xml           URLs canónicas de temporadas existentes
dist/robots.txt            Rastreo según producción o preview
dist/_headers              Protección noindex de entornos de prueba
DEPLOYMENT.md              Configuración de Cloudflare y validación pública
```

## Comprobaciones

Ejecuta `node --test tests/build.test.mjs`: nueve pruebas verifican generación, datos, rutas, escape, esquema, repetibilidad, exclusión de archivos privados y protección de previews. Se comprobó la salida `dist/` en navegador, sin JavaScript y con tema, «Leer más», panel y movimiento reducido. Las pruebas anteriores del motor cubren diez controles, persistencia y cuatro estaciones; sus archivos no cambiaron. Axe no detectó infracciones del subconjunto WCAG 2/2.1 AA evaluado en ambos temas y seis anchos entre 320 y 1920 px.

Tras integrar la marca: Lighthouse 13.8.0 local con gzip dio rendimiento 97 en móvil y 99 en escritorio; accesibilidad, buenas prácticas y SEO, 100 en ambos. LCP móvil 2,37 s y escritorio 0,92 s. Una primera ejecución móvil dio 86, con mayor bloqueo del hilo principal; se conserva documentada junto a la repetición aislada. Son mediciones de laboratorio condicionadas al equipo, la red y el alojamiento. Detalles y comprobaciones externas pendientes en [SEO.md](SEO.md).

Son pruebas de navegador y laboratorio; no equivalen a una certificación de accesibilidad ni a validación en todos los dispositivos físicos.

## Créditos

Creado por **Code Alex** · [@HeyAlexx](https://github.com/HeyAlexx).

Los derechos de las obras y sus materiales pertenecen a sus respectivos titulares y se utilizan únicamente con fines informativos. La organización del inventario toma como referencia el [chart de Grupo DINAMO / Yurika-Chan](https://www.grupodinamo.com.co/2008/03/chart-estrenos-temporada-de-invierno_41.html).

Anime.js se incluye bajo su [licencia MIT](assets/vendor/ANIME-LICENSE.md). Referencia de diseño: [Unslop, de Damir Sokolovsky](https://heydamir.design/unslop), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Copyright © 2026 by Code Alex

