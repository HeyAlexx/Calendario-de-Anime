# Despliegue en Cloudflare Pages

Destino: **GitHub → Cloudflare Pages → https://anime.codealex.com**. Rama de producción: `main`. Sin framework, Functions, servidor de producción, base de datos ni GitHub Pages.

El generador ya escribe en `dist/` al ejecutar el comando acordado. No seleccionar la raíz del repositorio como directorio de publicación.

## Configuración exacta del proyecto

Proyecto ya creado y operativo: **anime-calendar**. Los pasos siguientes documentan su configuración para mantenimiento. En Cloudflare, Workers & Pages → Create application → continuar a **Pages** → Import an existing Git repository. Conectar únicamente el repositorio necesario y completar personalmente cualquier autorización de GitHub solicitada.

| Campo | Valor |
|---|---|
| Repositorio | `HeyAlexx/Calendario-de-Anime` |
| Nombre del proyecto | `anime-calendar` |
| Rama de producción | `main` |
| Framework preset | `None` |
| Root directory | raíz del repositorio, vacío o `/` según el formulario |
| Build command | `node scripts/build.mjs` |
| Build output directory | `dist` |
| Node.js | `22`, indicado en `.node-version`; si se requiere, `NODE_VERSION=22` en producción y previews |
| Despliegue automático | activado para `main` |

No hacen falta claves de API ni secretos para compilar esta web. La integración de GitHub permite a Pages generar una nueva versión con cada push autorizado. Guardar el hostname real asignado por Cloudflare; no asumir que coincide con el nombre sugerido. [Integración Git oficial](https://developers.cloudflare.com/pages/get-started/git-integration/), [comando y salida de build](https://developers.cloudflare.com/pages/configuration/build-configuration/).

## Salida pública e integridad

```bash
node --test tests/build.test.mjs
node scripts/build.mjs
node scripts/serve.mjs --port 8000
```

El servidor local sirve `dist/` en `http://localhost:8000`; no se despliega. También se puede previsualizar con `python -m http.server 8000 --directory dist`.

Esta entrega genera 31 archivos: tres HTML, cuatro scripts/estilos de ejecución, portada de respaldo, SVG estacionales, Anime.js y su licencia, recursos oficiales de marca, sitemap, robots y `_headers`. No publica `data/`, plantillas, generador, pruebas, README, documentación privada, investigaciones, originales ni `.git`.

`dist.pages.json` es un registro local de las páginas generadas, situado **fuera de dist**. Ambos están ignorados por Git. La fuente del catálogo sigue siendo `data/seasons/*.json`; no se editan copias manuales del HTML. El generador retira páginas de temporadas eliminadas y bloquea archivos ajenos o enlaces simbólicos en la salida. Si informa de contaminación, revisar esos archivos antes de volver a compilar; no desplegar una carpeta copiada manualmente sobre `dist`.

## Previsualizaciones sin indexación

Pages proporciona `CF_PAGES` y `CF_PAGES_BRANCH`. Con `CF_PAGES=1`, solo la rama `main` genera HTML indexable. Otras ramas, o una rama no identificada, generan:

- Meta robots `noindex, follow` en los HTML.
- `_headers` con `X-Robots-Tag: noindex, nofollow` global.
- Sitemap sin URLs y robots sin anunciar sitemap, permitiendo al rastreador leer el noindex.
- Canonicals y referencias de identidad hacia producción, sin URLs de prueba en el sitemap.

Para probarlo localmente sin alterar producción:

```bash
node scripts/build.mjs --preview --out ../../work/cloudflare/preview-dist
```

La salida de producción también incorpora reglas de noindex limitadas a los hostnames `pages.dev`, incluidas previews. No se aplica ese encabezado global a `anime.codealex.com`. Después de desplegar, comprobar los encabezados HTTP reales; el servidor local no interpreta `_headers`. Pages añade además noindex a sus previews por defecto. Se puede valorar Cloudflare Access para restringirlas, sin habilitarlo automáticamente. [Previews](https://developers.cloudflare.com/pages/configuration/preview-deployments/), [reglas de encabezados](https://developers.cloudflare.com/pages/configuration/headers/).

## Subdominio y HTTPS

1. Tras el primer build satisfactorio, abrir el proyecto en Pages → **Custom domains** → Set up a custom domain.
2. Añadir **anime.codealex.com** y seguir la validación de Cloudflare antes de tocar DNS.
3. Si Cloudflare administra la zona, revisar el CNAME que propone crear para **anime**. Si el DNS está en otro proveedor, crear solo el CNAME de **anime** hacia el hostname real de Pages que muestre el proyecto.
4. No cambiar los nameservers, el dominio raíz, MX, TXT ni registros de otros servicios de `codealex.com`. Revisar cualquier conflicto existente en `anime` antes de sustituirlo.
5. Esperar a que Custom domains indique dominio activo y certificado válido. Verificar acceso HTTPS sin excepciones de certificado ni advertencias del navegador.

No crear primero un CNAME aislado: el dominio debe asociarse desde Pages. En el despliegue se creó únicamente el CNAME `anime` tras asociar el dominio desde Pages. [Dominios personalizados](https://developers.cloudflare.com/pages/configuration/custom-domains/).

## Redirección del hostname alternativo de producción

**Activar solo después de que el dominio personalizado tenga HTTPS operativo.** En Cloudflare Bulk Redirects, crear una entrada para el hostname base real de producción, por ejemplo el que Pages muestre con formato `<proyecto>.pages.dev`:

| Opción | Valor |
|---|---|
| Source | hostname base exacto de producción de Pages |
| Target | `https://anime.codealex.com` |
| Status | `301` |
| Preserve query string | activado |
| Subpath matching | activado |
| Preserve path suffix | activado |
| Include subdomains | **desactivado** |

Crear y activar la regla asociada a esa lista. No usar un comodín `*.pages.dev` ni incluir subdominios: los hostnames de preview `<versión>.<proyecto>.pages.dev` deben seguir funcionando sin redirección. La opción de excluir subdominios adapta la receta oficial al requisito de conservar previews. Comprobar que `/2027/invierno/?prueba=1` conserve ruta y query en el destino y que una preview siga respondiendo con noindex. Esta regla depende del hostname real y del estado del certificado; no se genera una redirección con un hostname inventado. [Redirección oficial de Pages](https://developers.cloudflare.com/pages/how-to/redirect-to-custom-domain/).

## CDN, compresión y estadísticas

Mantener inicialmente la caché predeterminada de Pages. No añadir Cache Everything, TTL prolongados ni `immutable` a HTML o recursos sin versionar: podrían retrasar las actualizaciones del catálogo. Confirmar en producción el encabezado `Content-Encoding` negociando compresión; no fijar manualmente ese encabezado. Cloudflare admite gzip, Brotli y otros formatos según configuración y cliente. [Caché de Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/), [compresión](https://developers.cloudflare.com/speed/optimization/content/compression/).

Cloudflare Web Analytics es una opción para visitas y métricas de experiencia. Puede habilitarse desde el proyecto, Metrics → Web Analytics, y añade su beacon en el siguiente despliegue. Se deja **opcional y desactivado en el código**: no hay identificador inventado ni script de seguimiento añadido. Decidir su activación antes de asumir que hay estadísticas disponibles. [Web Analytics en Pages](https://developers.cloudflare.com/pages/how-to/web-analytics/).

## Comprobación después del despliegue

Desde una terminal con curl, revisar:

```bash
curl -I https://anime.codealex.com/
curl -I https://anime.codealex.com/2027/invierno/
curl -I https://anime.codealex.com/ruta-que-no-existe/
curl -I --compressed https://anime.codealex.com/2027/invierno/
curl https://anime.codealex.com/robots.txt
curl https://anime.codealex.com/sitemap.xml
```

Esperado: HTTPS válido; índice y calendario 200; ruta inexistente 404 real; sitemap con dos URLs canónicas actuales; robots con sitemap absoluto; producción sin noindex; logo/favicon y 68 portadas; controles de tema, lectura y ambiente funcionales. El `404.html` de raíz evita que Pages trate el catálogo como SPA con respuesta 200 para todo. [Comportamiento 404](https://developers.cloudflare.com/pages/configuration/serving-pages/).

Probar además hostname alternativo, conservación de ruta/query y preview sin redirección y con noindex. Ejecutar Lighthouse móvil y escritorio en el sitio real. Las mediciones locales de marca no son resultados del alojamiento público.

En Search Console, verificar la propiedad real mediante el método que facilite Google, enviar `https://anime.codealex.com/sitemap.xml` e inspeccionar índice y calendario. No añadir códigos ficticios ni utilizar Indexing API para el catálogo. Detalles y límites en [SEO.md](SEO.md).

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
