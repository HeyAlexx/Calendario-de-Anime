# SEO de Anime Calendar by Code Alex

Estado comprobado: 2026-12-13. Web publicada en Cloudflare Pages con dominio y HTTPS activos, Search Console verificado y sitemap correcto. El apartado final distingue las comprobaciones públicas actuales de las mediciones locales históricas.

## Arquitectura y mantenimiento

La única fuente editable del catálogo es `data/seasons/*.json`. El generador `scripts/build.mjs` usa Node.js y módulos incluidos, sin paquetes adicionales. `templates/layout.html` comparte la identidad, los controles y el footer. HTML, CSS, JavaScript vanilla y Anime.js 4.2.2 siguen siendo el único código ejecutado por el navegador.

```bash
node scripts/build.mjs
node scripts/serve.mjs --port 8000
node --test tests/build.test.mjs
```

Las páginas y los recursos necesarios se generan exclusivamente en `dist/`, lista para alojamiento estático. El servidor de vista previa sirve esa carpeta y es una herramienta local, no un backend requerido. Cloudflare Pages usará el comando anterior, la rama `main` y `dist` como salida. La raíz del repositorio no es el directorio público. Configuración completa en [DEPLOYMENT.md](DEPLOYMENT.md).

| Ruta | Contenido | Indexación prevista |
|---|---|---|
| `/` | Índice de temporadas, sin duplicar las fichas | Sí |
| `/2027/invierno/` | 68 fichas, 62 TV, 1 corto, 4 películas y 1 especial | Sí |
| `/404.html` | Error y retorno al índice | `noindex, follow` |

Para añadir otra temporada, crear un JSON con `year`, `season`, `entries` y, si se conoce, `lastModified` real, conservando el formato de ficha existente. Estaciones admitidas: `winter`, `spring`, `summer`, `autumn`; rutas: `invierno`, `primavera`, `verano`, `otono`. Ejecutar el generador. Los archivos vacíos no crean páginas. Año y estación no pueden repetirse entre archivos. El inventario y sus conteos se generan automáticamente.

`dist.pages.json` identifica exclusivamente HTML generado y se guarda fuera de la salida pública, ignorado por Git. Al retirar una temporada de los datos, la siguiente generación elimina su antigua página y sus directorios vacíos, sin borrar archivos ajenos. Datos, recursos y lista de archivos públicos se validan antes de escribir; si la salida contiene documentos ajenos o enlaces simbólicos, el build falla antes de publicarse. Las escrituras individuales usan un archivo temporal. La generación completa no es una transacción entre varios archivos: ante un error de disco, corregirlo y volver a ejecutar.

## Configuración del alojamiento

`site.config.json` contiene:

```json
{
  "SITE_URL": "https://anime.codealex.com",
  "BASE_PATH": ""
}
```

`SITE_URL` admite solo el origen aprobado, sin ruta, parámetros ni credenciales. `BASE_PATH` es vacío para el subdominio de producción. Se creó únicamente el CNAME del subdominio `anime`, tras asociarlo desde Pages Custom domains. Los canonicals, `og:url`, URLs de JSON-LD y las dos URLs del sitemap apuntan al destino aprobado; el 404 sigue sin canonical y con noindex.

Mientras `SITE_URL` esté vacío:

- Se omiten canonical, `og:url`, URLs públicas y BreadcrumbList del JSON-LD.
- `sitemap.xml` contiene un `urlset` sin URLs y un comentario explicativo; no debe enviarse a buscadores en este estado.
- `robots.txt` permite los recursos y no anuncia un sitemap público.
- OG/Twitter usan una ruta local para la imagen. Las vistas previas externas requieren regenerar con el origen público real.

Cloudflare es el alojamiento elegido; su conexión y despliegue son pasos pendientes separados. La compatibilidad con GitHub Pages se conserva como prueba de subcarpeta, sin activar ese alojamiento. Se usa `https://example.test` con `/Calendario-de-Anime` en una carpeta de prueba separada; ese dominio no forma parte de la configuración entregada. La generación estática no cambia de arquitectura con esta incorporación de marca.

El generador también admite `--site-url`, `--base-path`, `--out`, `--data-dir` y `--preview`, útiles para comprobar otra configuración sin alterar el archivo central. El destino alternativo recibe solo archivos explícitamente autorizados. No se permite publicar en la raíz del código. Para previews de Pages, `CF_PAGES=1` con rama distinta de `main` (o no identificada) activa noindex en HTML y `_headers`, sin URLs en sitemap; se conservan canonicals de producción. La salida de producción también aplica noindex a hostnames de `pages.dev`, sin bloquear el dominio propio.

En alojamiento de proyecto, `robots.txt` bajo `/Calendario-de-Anime/` no sustituye al archivo de la raíz de `github.io`. Enviar el sitemap directamente a las herramientas de buscadores y comprobar las reglas de la raíz que controle el proveedor. Un dominio propio permite gestionar `/robots.txt`. El servidor local devuelve HTTP 404 para rutas inexistentes; confirmar que el alojamiento final conserve ese estado y no responda 200 con la página de error.

## Contenido y metadatos

Cada temporada tiene título, descripción, canonical condicionado al origen confirmado, Open Graph, Twitter Card, favicon, `lang="es"`, UTF-8 y viewport. El índice y el error tienen metadatos diferentes. No hay meta keywords ni páginas creadas solo para repetir términos.

El HTML original contiene las 68 sinopsis completas, títulos, alternativas disponibles, portadas, estudios, origen, entregas conocidas y fechas originales. La comparación de todos los registros con el inventario previo dio igualdad exacta. No se investigó ni corrigió contenido editorial durante esta migración. Una fecha sin año o pendiente sigue siendo el texto original, sin inferir precisión adicional.

Jerarquía: un H1 por página; el calendario tiene cuatro H2 y 68 H3 dentro de `article`. La navegación utiliza enlaces HTML reales. El breadcrumb visible incluye año y estación; no enlaza a una página anual inexistente. Sin JavaScript las sinopsis quedan abiertas y los controles dependientes de JavaScript permanecen ocultos. Con JavaScript se habilitan tema, «Leer más» y ambiente.

Las portadas mantienen sus URLs y procedencia. Tienen `alt`, dimensiones y proporción reservada. Solo la primera portada usa carga eager y prioridad alta, con precarga y conexión anticipada a su origen. Las demás usan lazy. Hay respaldo SVG local, comprobado mediante un fallo inducido. No se descargaron ni redistribuyeron las portadas de terceros.

La marca oficial se sirve desde `assets/brand/`: logo horizontal WebP 480/960 px con srcset, respaldo PNG y proporción 3:1; en móvil isotipo y texto HTML. Tiene alt, dimensiones y enlace de inicio. OG/Twitter usan exclusivamente `social-preview.jpg` oficial, 1200 × 630 px, 63.732 bytes y tipo JPEG, con URL absoluta del destino aprobado y textos alternativos. Todas las páginas incorporan ICO, PNG de 16/32/48/192 px y apple-touch-icon. No se añade manifest ni PWA. Se retiraron el favicon SVG y social-preview.webp anteriores; originales de archivo excluidos de la web pública.

## Datos estructurados

Se genera JSON-LD desde los mismos registros:

- WebSite: Anime Calendar by Code Alex.
- CollectionPage e ItemList: índice y calendario, con sus cantidades reales.
- 48 TVSeries, 14 TVSeason con número de entrega explícito, 4 Movie y 2 CreativeWork para corto/especial sin clasificación más precisa.
- BreadcrumbList solo con URLs públicas configuradas, reflejando índice y temporada existente.

`seasonNumber` describe una entrega numérica real, nunca invierno, primavera, verano u otoño. Se conservan títulos alternativos e imágenes. Las premisas generales no se asignan como argumento de TVSeason o Movie: su `description` solo se incluye si el registro indica alcance `entrega`. Las TVSeries pueden conservar la premisa general. No se añaden fechas ISO inferidas, valoraciones, popularidad, reseñas ni campos de estudio sin una relación estructurada confirmada.

Las pruebas locales comprueban JSON válido, conteos, tipos, alcance de sinopsis, escape de HTML/JSON-LD y URLs cuando se configura un origen. **No equivalen a validación externa de vocabulario o elegibilidad de Google.**

Pendiente: ejecutar [Schema Markup Validator](https://validator.schema.org/) y, donde corresponda, [Rich Results Test](https://search.google.com/test/rich-results). Ambos sitios abrieron durante la comprobación anterior, pero la automatización del navegador no permitió introducir el código; no se obtuvo un resultado externo. El alojamiento público ya está operativo; estos validadores externos siguen pendientes. Usar el modo código sobre el HTML generado o probar la URL después del despliegue autorizado. Un esquema válido no implica que Google ofrezca un resultado enriquecido para el catálogo. [Políticas de datos estructurados](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).

## Rendimiento y comprobaciones

Lighthouse 13.8.0, Chrome headless, HTTP local con gzip, configuración estándar móvil y preset escritorio. Medición de la migración anterior a la incorporación de la mascota, una ejecución por perfil de `/2027/invierno/`:

| Métrica | Móvil | Escritorio |
|---|---:|---:|
| Rendimiento | 99 | 99 |
| Accesibilidad | 100 | 100 |
| Buenas prácticas | 100 | 100 |
| SEO | 100 | 100 |
| LCP | 2,051 s | 0,865 s |
| CLS | 0 | 0,000153 |
| TBT | 85 ms | 0 ms |

Se cumplen los objetivos orientativos en estas ejecuciones. Una primera medición móvil sin compresión tuvo LCP 2,647 s; el servidor de vista previa incorpora gzip y se añadió precarga de la portada principal. El alojamiento final deberá ofrecer compresión HTTP y volver a medirse. Las portadas remotas pueden cambiar de disponibilidad o latencia.

No hay medición de INP de usuarios reales ni datos CrUX para esta versión. TBT es una métrica de laboratorio distinta y no demuestra INP ≤ 200 ms. Los objetivos de LCP ≤ 2,5 s, CLS ≤ 0,1 e INP ≤ 200 ms deben comprobarse también después de publicar, con suficientes datos reales. [Core Web Vitals](https://developers.google.com/search/docs/appearance/core-web-vitals).

Comprobaciones ejecutadas:

- Siete pruebas Node aprobadas: contenido estático, configuración de rutas, nuevas temporadas y retirada segura, datos inválidos, escape, tipado y generación repetible.
- Navegador real con JavaScript desactivado: 68 fichas y 68 sinopsis completas legibles.
- Rastreo local de enlaces y recursos, metadatos únicos, jerarquía, HTTP 404 y ausencia de errores JavaScript.
- 68 portadas cargadas, ninguna sustitución durante la revisión; respaldo verificado por separado.
- 320, 390, 768, 1024, 1440 y 1920 px, en índice, calendario y error, ambos temas, sin desbordamiento horizontal.
- Axe-core 4.10.3: cero infracciones detectadas en el subconjunto WCAG 2/2.1 AA de esas seis combinaciones de página y tema; teclado, foco, tema persistente, «Leer más» y reducción de movimiento comprobados.
- Regresión ambiental: diez deslizadores, tres interruptores, cuatro estaciones, guardar/restaurar/copiar JSON, persistencia independiente, fallo de almacenamiento, cierre, pausa, cambio de tamaño, ocultación de pestaña y limpieza del motor. Se conservan densidad, física y ajustes aprobados.
- Configuración de prueba bajo `/Calendario-de-Anime/`: navegación, canonical, imagen social, recursos ambientales, controles, respaldo, dos URLs en sitemap y HTTP 404 correctos.

El contenido y la portada inicial cargan antes de solicitar Anime.js y el sistema ambiental. No se añadió otro motor ni se redujo la densidad. Los fallos de carga del ambiente no impiden leer el catálogo.

Los informes completos HTML/JSON de Lighthouse y las capturas se entregan por separado. Las pruebas automáticas y las capturas no certifican accesibilidad universal, movimiento percibido por personas, dispositivos físicos ni estabilidad prolongada de memoria. Se mantienen los controles compactos aprobados; no se afirma cumplimiento íntegro de todos los tamaños táctiles recomendados por las skills.

### Comprobación posterior a la integración de marca

Se incorporaron los 12 recursos oficiales sin modificar sus bytes, nombres o proporciones; sus SHA-256 coinciden con el manifest del paquete. Los originales de archivo no se incluyen en la web. El footer y los archivos de datos, scripts de interactividad, motor, controles y Anime.js mantienen sus hashes o contenido anteriores.

Navegador: logo horizontal de 240 × 80 px en escritorio; isotipo de 40 × 40 px y texto en móvil. Dieciséis combinaciones de ancho y tema (320/390/720/721/768/1024/1440/1920 px), sin deformación ni overflow. Header de 93 px en escritorio, 77 px a 390 y 109 px a 320 tras compactar su separación. Enlace de inicio y foco por teclado, respaldo PNG, rutas con BASE_PATH y seis etiquetas de iconos por página comprobados. Recursos de marca locales con HTTP 200 y sin errores JavaScript. Los archivos ICO/PNG se verificaron y cargaron; la captura de contenido del navegador no permite certificar visualmente el dibujo de la pestaña.

Se repitieron lectura sin JavaScript, inventario de 68 fichas, metadatos de las tres páginas, navegación, tema, «Leer más», panel y movimiento reducido. Axe volvió a detectar cero infracciones del subconjunto evaluado en ambos temas. La revisión visual independiente confirmó el ajuste a 320 px y no encontró un defecto bloqueante dentro del alcance de marca.

Lighthouse local con gzip, mismo perfil móvil y preset escritorio:

| Ejecución | Rendimiento | Accesibilidad | Buenas prácticas | SEO | LCP | CLS | TBT |
|---|---:|---:|---:|---:|---:|---:|---:|
| Móvil inicial | 86 | 100 | 100 | 100 | 2,485 s | 0,000786 | 455,7 ms |
| Móvil, repetición aislada | 97 | 100 | 100 | 100 | 2,374 s | 0 | 101 ms |
| Escritorio | 99 | 100 | 100 | 100 | 0,925 s | 0,000150 | 10,8 ms |

La primera medición móvil mostró tareas largas clasificadas principalmente como «Other/Unattributable»; no se estableció una causa concluyente ni se modificaron scripts o configuración ambiental para mejorar la nota. Se conservan ambas mediciones. El resultado varía entre ejecuciones y debe repetirse sobre el alojamiento real. No hay medición de INP de usuarios reales. La imagen social no se descarga como imagen de contenido de la página; el logo utiliza únicamente la variante seleccionada por `picture` y la densidad de pantalla.

## Registro y seguimiento en buscadores

Search Console está verificado para el prefijo exacto `https://anime.codealex.com/` mediante la metaetiqueta real proporcionada por Google. No retirar esa etiqueta al actualizar la plantilla. El sitemap enviado es `https://anime.codealex.com/sitemap.xml`; su estado y la prueba en vivo se detallan a continuación. Revisar después cobertura, canonical elegida y Core Web Vitals cuando existan datos suficientes. No se utiliza Indexing API para este catálogo.

Bing Webmaster Tools queda opcional y pendiente: se puede importar la propiedad verificada o usar un método ofrecido por Bing. No se añadieron tokens ficticios. Los validadores externos de esquema también siguen pendientes; la inspección de Google detectó un breadcrumb válido, lo que no valida todos los tipos del JSON-LD ni garantiza resultados enriquecidos.

## Estado de producción — 2026-12-13

Publicado en **https://anime.codealex.com/** mediante el plugin de Cloudflare. Proyecto Pages `anime-calendar`, hostname asignado `anime-calendar-4wv.pages.dev`, GitHub `HeyAlexx/Calendario-de-Anime`, producción `main`, Node 22, comando `node scripts/build.mjs` y salida `dist/`. Se verificó un despliegue automático real por `github:push`, además del despliegue inicial.

Pages y DNS permiten lectura y escritura. Primero se asoció el dominio desde Custom domains; después se creó exclusivamente el CNAME `anime` hacia el hostname asignado, con proxy de Cloudflare. Dominio y certificado activos, HTTPS válido sin excepciones. El dominio raíz, el proyecto existente `cvwebsite` y los registros de otros servicios se conservaron.

Bulk Redirects redirige únicamente `anime-calendar-4wv.pages.dev` con 301 a `anime.codealex.com`, conservando ruta y parámetros. `include_subdomains` está desactivado: las previews continúan respondiendo 200 sin redirección, con noindex en HTML y encabezados y sin URLs en su sitemap. La regla de redirección anterior de la cuenta se conservó. Rama de comprobación: `preview/deployment-check`.

Se verificaron índice y calendario 200, ruta inexistente 404 real, sitemap XML con dos URLs, robots público, canonicals/OG/Twitter/JSON-LD de producción y carga de los recursos locales. Los 30 archivos servidos coinciden byte a byte con el build; `_headers` es el archivo adicional de configuración de Pages. Documentos privados, datos fuente y generador responden 404. Compresión Brotli observada y caché predeterminada con revalidación; no se añadieron reglas de caché prolongada. Web Analytics sigue opcional, sin habilitar seguimiento.

Durante la propagación DNS se validó la web fijando en las herramientas de prueba la IP publicada por 1.1.1.1, manteniendo el hostname, SNI y validación normal del certificado. Posteriormente, curl con el DNS normal del equipo devolvió **200 y verificación TLS 0**. No se cambió la configuración DNS del equipo.

Google Search Console: propiedad de prefijo **https://anime.codealex.com/** verificada mediante la etiqueta HTML real suministrada por Google, conservada en `templates/layout.html`. Sitemap enviado y mostrado como **Correcto**, con **2 páginas descubiertas**. La prueba publicada del calendario mostró **La URL está disponible para Google / La página se puede indexar**, con un elemento válido de rutas de exploración. Google aceptó **Solicitar indexación** y confirmó la incorporación a la cola de rastreo prioritaria. Esto no acredita inclusión efectiva en resultados; el estado anterior era descubierta, actualmente sin indexar. Bing y los validadores externos de esquema siguen pendientes.

Nueve pruebas Node aprobadas. Navegador público: 68 fichas y sinopsis completas sin JavaScript, 68 portadas cargadas, respaldo comprobado, tema, lectura, panel y movimiento reducido funcionales. Índice, calendario y error en ambos temas y seis anchos 320–1920 px sin overflow; axe no detectó infracciones del subconjunto WCAG 2/2.1 AA evaluado. Los datos, interactividad, motor ambiental, controles y Anime.js mantienen los hashes anteriores. No se redujo la densidad ni se cambió la interfaz.

Lighthouse 13.8.0 sobre Cloudflare, Chrome headless, perfiles estándar, manteniendo ambas mediciones móviles:

| Ejecución | Rendimiento | Accesibilidad | Buenas prácticas | SEO | LCP | CLS | TBT |
|---|---:|---:|---:|---:|---:|---:|---:|
| Móvil inicial | 82 | 100 | 100 | 100 | 2,862 s | 0 | 525 ms |
| Móvil, repetición aislada | 94 | 100 | 100 | 100 | 2,845 s | 0,000786 | 143 ms |
| Escritorio | 95 | 100 | 100 | 100 | 1,041 s | 0,000150 | 151 ms |

El LCP móvil supera todavía el objetivo de 2,5 s; queda como optimización pendiente. Son mediciones de laboratorio variables, sin datos de INP de usuarios reales ni CrUX. La repetición no invalida el resultado inicial. Estas comprobaciones no certifican accesibilidad universal ni rendimiento en todos los dispositivos.

## Auditoría SEO 2026-12-18

Se comprobó por HTTPS que el inicio y el catálogo públicos responden HTTP 200 y que Horario Semanal todavía responde 404. El sitemap público contiene dos URLs. El build local preparado para publicar ya incluye las tres URLs indexables, enlace directo al horario desde el índice y BreadcrumbList para este recorrido. La 404 ilustrada responde 404 a rutas inexistentes y está fuera del sitemap. Diez pruebas del generador y verificación HTTP local correctas. Verificar el sitemap y la inspección de URL en Search Console tras publicar.

## Revisión local del 18 de diciembre de 2026

| Ruta | Resultado de la revisión | Sitemap |
|---|---|---|
| Inicio | HTTP 200, 4 enlaces de temporada y acceso al horario semanal | Sí |
| Invierno 2027 | HTTP 200, 68 fichas | Sí |
| Horario Semanal | HTTP 200, acceso desde inicio e Invierno | Sí |
| Primavera 2027 | HTTP 200, 43 fichas | Sí |
| Verano 2027 | HTTP 200, 13 fichas | Sí |
| Otoño 2027 | HTTP 200, 3 fichas | Sí |
| Ruta inexistente | HTTP 404, noindex y sin canonical | Fuera |

Se verificaron enlaces y anclas internos, títulos y descripciones únicos, canonical, Open Graph, Twitter Card, JSON-LD, robots y sitemap con seis URLs canónicas. El sitemap se regenera con los archivos de temporada y omite temporadas vacías y páginas no indexables. La fecha de los catálogos nuevos corresponde al cambio editorial comprobado del 18 de diciembre. [Guía de Google sobre sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).

El texto deja de esperar la descarga de imágenes externas. La primera ficha en el orden visual coincide con la portada priorizada en HTML, y las posteriores cargan de forma diferida. Se recomprimieron cinco WebP propios de 440.214 a 305.272 bytes en conjunto. La portada de respaldo pasó de 62.400 a 7.652 bytes y las dos variantes de la 404 conservan su selección adaptable. Se verificaron 101 URL de portadas externas distintas. Cien respondieron con una imagen en la comprobación inicial. La restante se sustituyó por el visual equivalente del comunicado oficial tras un error TLS en el entorno de auditoría. Otras siete portadas pasaron a variantes de 720 px de ancho máximo del mismo CDN, con un peso agregado medido de 1.598.357 a 747.658 bytes. Se verificó la decodificación de las ocho variantes. El respaldo local sigue disponible para errores de carga. [Guía de web.dev sobre prioridad de la imagen LCP](https://web.dev/articles/optimize-lcp).

Once pruebas Node. Se revisaron los siete recorridos en Edge a 390 y 1360 px, con movimiento reducido, navegación inicial por teclado, sin desbordes ni infracciones axe en el subconjunto WCAG evaluado. A 320 px se verificaron los documentos y enlaces también con JavaScript desactivado. En una ejecución de laboratorio móvil por ruta, con red y CPU limitadas y peticiones de imágenes externas bloqueadas, se midió un LCP de 0,60 a 1,32 s y CLS 0. La prueba mide el sitio local y la portada de respaldo. Pendiente la validación tras publicar con producción, métricas de campo y Search Console. La versión queda en local para revisión del propietario.

## Cuadrícula y horarios por temporada

La portada enlaza los cuatro catálogos y los cuatro horarios. En 2027, Invierno y Primavera tienen estrenos con día confirmado y sus horarios aparecen en el sitemap. Los horarios de Verano y Otoño están disponibles para consulta, marcados con noindex hasta registrar el primer día confirmado. El sitemap local contiene siete URLs indexables.

## Versiones en español, inglés y portugués de Brasil

Se generan 30 páginas de revisión entre el inicio, catálogos, horarios y 404 de los tres idiomas. El sitemap local incluye 21 URLs indexables. Cada versión indexable declara su canonical y enlaza sus equivalentes con `hreflang` recíproco y `x-default` en español. Los horarios que todavía carecen de días confirmados y las 404 conservan noindex. Se mantienen `BASE_PATH`, `robots.txt` y las protecciones para vistas previas. [Guía de Google sobre versiones localizadas](https://developers.google.com/search/docs/specialty/international/localized-versions).

## Control previo a publicación

Segunda auditoría del build multilingüe. Se recorrieron las 30 páginas a 390 y 1360 px, con tema oscuro y claro respectivamente y movimiento reducido. Se comprobaron estados HTTP, encabezados, metadatos, datos estructurados legibles, enlaces y anclas, acceso inicial con teclado y axe. No hubo incidencias en los 60 recorridos. Pasaron las 13 pruebas de Node.

Se regeneró y analizó el sitemap XML. Contiene 21 URLs únicas, siete por idioma, todas con canonical propio y alternativas recíprocas en HTML. Quedan fuera las 404 y los horarios de Verano y Otoño sin fecha exacta. `robots.txt` anuncia el sitemap del dominio público. Open Graph declara los idiomas alternativos y la vista previa queda fuera del sitemap. [Guía de Google sobre versiones localizadas](https://developers.google.com/search/docs/specialty/international/localized-versions). [Protocolo Open Graph](https://ogp.me/).

## Portadas WebP y revisión del catálogo 2027

El build local de producción genera 33 URLs canónicas, 11 por idioma. Incluye «Por clasificar» en los tres idiomas y el horario de Verano 2027, que ya tiene fechas exactas. Las 404 y el horario de Otoño 2027 quedan fuera del XML. Las 33 respondieron HTTP 200 en el servidor de validación y tienen `hreflang` recíproco, títulos y descripciones únicos y JSON-LD válido. Las páginas del catálogo anual tienen descripciones propias y las portadas del JSON-LD apuntan a las variantes locales. [Documentación de Google sobre sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

Se generaron 290 variantes WebP para 186 portadas. En Edge, a 390 px con CPU limitada y red móvil simulada, «Por clasificar» transfirió 236 KB en imágenes durante los primeros cinco segundos, frente a 3.484 KB antes. La auditoría Awwwards recorrió 36 páginas sin fallos. Su estimación con todas las portadas grandes sigue por encima de 3 MB en los catálogos más extensos. La vista previa mantiene `noindex` y un sitemap vacío. Los resultados son locales.

La 404 incluye un WebP de 420 px y 29.458 bytes que se seleccionó a 390 px con DPR 1. En siete rutas representativas, el laboratorio móvil local dio LCP de 0,75 a 1,32 segundos y CLS 0. Red y CPU se limitaron y las portadas externas se bloquearon deliberadamente. La validación del sitio público y Search Console queda pendiente de aprobación y despliegue.
