import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { weeklyNavigation, winterSchedule } from './winter-schedule.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SEASONS = {
  winter: { slug: 'invierno', name: 'Invierno', months: 'Enero · Febrero · Marzo' },
  spring: { slug: 'primavera', name: 'Primavera', months: 'Abril · Mayo · Junio' },
  summer: { slug: 'verano', name: 'Verano', months: 'Julio · Agosto · Septiembre' },
  autumn: { slug: 'otono', name: 'Otoño', months: 'Octubre · Noviembre · Diciembre' }
};
export const CATEGORIES = [
  { format: 'TV', id: 'series', name: 'Series de televisión' },
  { format: 'SHORT', id: 'cortos', name: 'Cortos' },
  { format: 'MOVIE', id: 'peliculas', name: 'Películas', note: 'Fechas de estreno en Japón, según la fuente.' },
  { format: 'SPECIAL', id: 'especiales', name: 'OVAs, ONAs y especiales' }
];
const SITE_NAME = 'Anime Calendar by Code Alex';
const PUBLIC_FILES = [
  'styles.css', 'script.js', 'seasonal-background.js', 'seasonal-controls.js',
  'assets/portada-no-disponible.svg', 'assets/vendor/anime-4.2.2.umd.min.js', 'assets/vendor/ANIME-LICENSE.md',
  ...['snow', 'sakura', 'leaf-red', 'leaf-orange', 'leaf-green', 'leaf-gold'].map(name => `assets/seasonal/${name}.svg`),
  ...['apple-touch-icon.png', 'favicon.ico', 'icon-16.png', 'icon-32.png', 'icon-48.png', 'icon-192.png',
    'anime-404.webp', 'anime-404-840.webp', 'logo-header-480.webp', 'logo-header-960.webp', 'logo-header.png', 'logo-icon-512.png', 'logo-icon-512.webp', 'social-preview.jpg'].map(name => `assets/brand/${name}`)
];
export const isPreviewEnvironment = (env = process.env) => env.CF_PAGES === '1' && env.CF_PAGES_BRANCH !== 'main';
const readJSON = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const jsonScript = value => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const icon = id => `<svg class="category-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#category-${id}"/></svg>`;

export function normalizeConfig(config) {
  const site = String(config.SITE_URL ?? '').trim().replace(/\/$/, '');
  if (site) {
    const parsed = new URL(site);
    if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) throw new Error('SITE_URL debe ser solo el origen público, sin ruta, credenciales ni parámetros.');
  }
  const raw = String(config.BASE_PATH ?? '').trim();
  const base = raw === '/' ? '' : raw.replace(/\/$/, '');
  if (base && (!/^\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/.test(base))) throw new Error('BASE_PATH debe ser vacío o una ruta como /Calendario-de-Anime.');
  return { SITE_URL: site, BASE_PATH: base };
}

function validateSeason(data, file) {
  if (!Number.isInteger(data.year) || data.year < 1900 || data.year > 9999 || !Object.hasOwn(SEASONS, data.season)) throw new Error(`Año o estación inválidos: ${file}`);
  if (!Array.isArray(data.entries)) throw new Error(`entries debe ser un array: ${file}`);
  const ids = new Set();
  for (const anime of data.entries) {
    if (typeof anime.title !== 'string' || !anime.title.trim() || typeof anime.synopsis !== 'string' || !anime.synopsis.trim() || !Number.isInteger(anime.sourceOrder) || ids.has(anime.sourceOrder) || !CATEGORIES.some(c => c.format === anime.format)) throw new Error(`Ficha incompleta, formato o identificador duplicado en ${file}`);
    ids.add(anime.sourceOrder);
    if (!['serie', 'entrega', 'avance'].includes(anime.synopsisScope)) throw new Error(`Alcance de sinopsis inválido: ${anime.title}`);
    for (const key of ['imageUrl', 'synopsisSource']) {
      if (anime[key] && new URL(anime[key]).protocol !== 'https:') throw new Error(`URL no HTTPS: ${anime.title} / ${key}`);
    }
  }
  if (data.lastModified && (!/^\d{4}-\d{2}-\d{2}$/.test(data.lastModified) || !Number.isFinite(Date.parse(data.lastModified)) || new Date(data.lastModified).toISOString().slice(0, 10) !== data.lastModified)) throw new Error(`lastModified inválido: ${file}`);
  return data;
}

export function loadSeasons(directory) {
  const items = fs.readdirSync(directory).filter(file => file.endsWith('.json')).sort().map(file => validateSeason(readJSON(path.join(directory, file)), file)).filter(data => data.entries.length);
  const routes = items.map(data => `${data.year}/${SEASONS[data.season].slug}/`);
  if (new Set(routes).size !== routes.length) throw new Error('Dos archivos definen la misma temporada.');
  if (!items.length) throw new Error('No hay temporadas con datos reales para generar.');
  return items.sort((a, b) => b.year - a.year || Object.keys(SEASONS).indexOf(b.season) - Object.keys(SEASONS).indexOf(a.season));
}

function card(anime, index, asset) {
  const edition = /^\d+$/.test(anime.edition || '') ? `Temporada ${anime.edition}` : anime.edition;
  const loading = index === 0 ? 'eager' : 'lazy';
  return `<article class="anime" id="anime-${anime.sourceOrder}" data-source-order="${anime.sourceOrder}">
    <div class="cover"><img class="poster" alt="${escapeHTML(`Portada de ${anime.title}`)}" width="250" height="360" loading="${loading}"${index === 0 ? ' fetchpriority="high"' : ''} decoding="async" referrerpolicy="no-referrer" src="${escapeHTML(anime.imageUrl || asset('assets/portada-no-disponible.svg'))}" data-fallback="${asset('assets/portada-no-disponible.svg')}"><span class="source-label">${escapeHTML(anime.sourceType || 'Origen no indicado')}</span></div>
    <div class="card-content"><div class="card-heading"><h3>${escapeHTML(anime.title)}</h3>${anime.titleAlt ? `<p class="alternate">${escapeHTML(anime.titleAlt)}</p>` : ''}<p class="studio">${escapeHTML(anime.studio || 'Estudio no indicado')}</p></div>
    <div class="synopsis-block"><p class="synopsis" id="synopsis-${anime.sourceOrder}">${escapeHTML(anime.synopsis)}</p><button class="read-more" type="button" hidden aria-expanded="false" aria-controls="synopsis-${anime.sourceOrder}" aria-label="${escapeHTML(`Leer más sobre ${anime.title}`)}">Leer más</button></div>
    <div class="card-foot">${edition ? `<p class="edition">${escapeHTML(edition)}</p>` : ''}<p class="release">${escapeHTML(anime.releaseDate || 'Por anunciar')}</p></div></div>
  </article>`;
}

export function animeSchema(anime, canonical) {
  const numericSeason = anime.format === 'TV' && /^[1-9]\d*$/.test(anime.edition || '');
  const type = numericSeason ? 'TVSeason' : anime.format === 'TV' ? 'TVSeries' : anime.format === 'MOVIE' ? 'Movie' : 'CreativeWork';
  const entity = { '@type': type, name: anime.title };
  if (canonical) { entity['@id'] = `${canonical}#anime-${anime.sourceOrder}`; entity.url = entity['@id']; }
  if (anime.titleAlt) entity.alternateName = anime.titleAlt;
  if (anime.imageUrl) entity.image = anime.imageUrl;
  if (numericSeason) entity.seasonNumber = Number(anime.edition);
  // Una premisa de franquicia no se atribuye al argumento de una secuela o película.
  if ((!numericSeason && type === 'TVSeries') || anime.synopsisScope === 'entrega') entity.description = anime.synopsis;
  return entity;
}

function seasonContent(data, href, asset, scheduleLink) {
  const season = SEASONS[data.season];
  const nav = CATEGORIES.map(c => `<a href="#${c.id}">${icon(c.id)}${c.name} <span>${data.entries.filter(a => a.format === c.format).length}</span></a>`).join('\n');
  const sections = CATEGORIES.map(c => {
    const entries = data.entries.filter(a => a.format === c.format);
    return `<section class="catalog-section" id="${c.id}" aria-labelledby="${c.id}-title"><div class="section-heading"><h2 id="${c.id}-title">${icon(c.id)}${c.name}</h2><span class="section-count">${entries.length}</span></div>${c.note ? `<p class="section-note">${c.note}</p>` : ''}<div class="grid">${entries.map(anime => card(anime, data.entries.indexOf(anime), asset)).join('\n')}</div></section>`;
  }).join('\n');
  return `<nav class="breadcrumbs wrap" aria-label="Ruta de navegación"><a href="${href('')}">Temporadas</a><span aria-hidden="true">/</span><span>${data.year}</span><span aria-hidden="true">/</span><span aria-current="page">${season.name}</span></nav>
  <div class="intro wrap"><div><h1><span class="intro-label">Estrenos de anime</span> ${season.name} ${data.year}</h1><p class="months">${season.months}</p></div><p class="intro-summary"><strong>${data.entries.length} estrenos</strong>Series, cortos, películas y especiales.</p></div>
  ${scheduleLink ? `<h2 class="wrap catalog-week-title"><a href="${scheduleLink}">Horario semanal</a></h2>${weeklyNavigation(data, scheduleLink, asset, escapeHTML)}` : ''}
  <nav class="categories wrap catalog-categories" aria-label="Categorías de estrenos">${scheduleLink ? `<a href="${scheduleLink}">${icon('series')}Horarios</a>` : ''}${nav}</nav><main id="catalogo" class="wrap" tabindex="-1"><p class="catalog-search-status" role="status" hidden></p><div id="sections">${sections}</div></main>`;
}

function indexContent(seasons, href, scheduleRoutes) {
  const years = [...new Set(seasons.map(s => s.year))];
  const groups = years.map(year => `<section aria-labelledby="year-${year}"><h2 id="year-${year}">${year}</h2><ul class="season-list">${seasons.filter(s => s.year === year).map(s => `<li><a href="${href(`${s.year}/${SEASONS[s.season].slug}/`)}"><span>${SEASONS[s.season].name} ${s.year}</span><span>${s.entries.length} estrenos</span></a>${scheduleRoutes.has(s) ? `<a class="season-schedule-link" href="${href(scheduleRoutes.get(s))}">Horario semanal<span class="season-schedule-context"> de ${SEASONS[s.season].name} ${s.year}</span></a>` : ''}</li>`).join('')}</ul></section>`).join('');
  return `<div class="intro wrap"><div><p class="intro-label">Anime Calendar</p><h1>Temporadas de anime</h1><p class="months">Fechas, sinopsis y estudios por temporada.</p></div><p class="intro-summary"><strong>${seasons.length} ${seasons.length === 1 ? 'temporada disponible' : 'temporadas disponibles'}</strong>Consulta el calendario de cada estación.</p></div><main id="catalogo" class="wrap season-directory" tabindex="-1">${groups}</main>`;
}

function breadcrumbs(entries) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: entries.map(([name, item], index) => ({ '@type': 'ListItem', position: index + 1, name, item }))
  };
}

function head({ title, description, canonical, schema, asset, siteOrigin, heroImage, noindex = false }) {
  const social = `${siteOrigin || ''}${asset('assets/brand/social-preview.jpg')}`;
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHTML(title)}</title><meta name="description" content="${escapeHTML(description)}"><meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow'}">
  ${canonical ? `<link rel="canonical" href="${escapeHTML(canonical)}"><meta property="og:url" content="${escapeHTML(canonical)}">` : ''}
  <meta property="og:type" content="website"><meta property="og:locale" content="es_ES"><meta property="og:site_name" content="${SITE_NAME}"><meta property="og:title" content="${escapeHTML(title)}"><meta property="og:description" content="${escapeHTML(description)}"><meta property="og:image" content="${escapeHTML(social)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:alt" content="Mascota oficial de Anime Calendar by Code Alex con el logotipo rosa y violeta">
  <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHTML(title)}"><meta name="twitter:description" content="${escapeHTML(description)}"><meta name="twitter:image" content="${escapeHTML(social)}"><meta name="twitter:image:alt" content="Anime Calendar by Code Alex">
  <script>let savedTheme;try{savedTheme=localStorage.getItem('anime-theme')}catch{}document.documentElement.dataset.theme=savedTheme==='dark'||savedTheme==='light'?savedTheme:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');</script>
  ${heroImage ? `<link rel="preconnect" href="${escapeHTML(new URL(heroImage).origin)}"><link rel="preload" as="image" href="${escapeHTML(heroImage)}" fetchpriority="high" referrerpolicy="no-referrer">` : ''}
  <script>document.documentElement.dataset.pageLoading="";setTimeout(()=>delete document.documentElement.dataset.pageLoading,750);</script>
  <link rel="stylesheet" href="${asset('styles.css')}">
  <link rel="icon" href="${asset('assets/brand/favicon.ico')}" sizes="any">
  ${[16, 32, 48, 192].map(size => `<link rel="icon" type="image/png" sizes="${size}x${size}" href="${asset(`assets/brand/icon-${size}.png`)}">`).join('\n  ')}
  <link rel="apple-touch-icon" sizes="180x180" href="${asset('assets/brand/apple-touch-icon.png')}"><script src="${asset('script.js')}" defer></script>
  <script type="application/ld+json">${jsonScript(schema)}</script>`;
}

export function build({ root = ROOT, out = path.join(root, 'dist'), dataDir = path.join(root, 'data/seasons'), config = readJSON(path.join(root, 'site.config.json')), preview = isPreviewEnvironment() } = {}) {
  out = path.resolve(out);
  if (out === path.resolve(root) || path.resolve(root).startsWith(`${out}${path.sep}`) || (fs.existsSync(out) && fs.lstatSync(out).isSymbolicLink())) throw new Error('La salida debe ser un directorio separado del código, sin enlaces simbólicos.');
  const settings = normalizeConfig(config), seasons = loadSeasons(dataDir);
  const href = route => `${settings.BASE_PATH}/${route}`;
  const absolute = route => settings.SITE_URL ? `${settings.SITE_URL}${href(route)}` : '';
  const asset = route => escapeHTML(href(route));
  const template = fs.readFileSync(path.join(root, 'templates/layout.html'), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const website = { '@type': 'WebSite', name: SITE_NAME, inLanguage: 'es', creator: { '@type': 'Person', name: 'Code Alex' } };
  if (absolute('')) website.url = absolute('');
  const pages = [], scheduleRoutes = new Map();
  const wrap = (content, metadata, season) => template.replace('{{HEAD}}', head({ ...metadata, noindex: preview || metadata.noindex, asset, siteOrigin: settings.SITE_URL })).replace('{{CONTENT}}', content).replace('{{SEASON}}', season).replace('{{CATALOG_SEARCH}}', metadata.catalogSearch ? '<label class="catalog-search" hidden><input type="search" aria-label="Buscar anime" placeholder="Buscar anime" aria-controls="sections"></label>' : '').replaceAll('{{BASE_PATH}}', escapeHTML(settings.BASE_PATH)).replace(/[ \t]+$/gm, '');
  for (const data of seasons) {
    const season = SEASONS[data.season], route = `${data.year}/${season.slug}/`, canonical = absolute(route);
    const schema = { '@context': 'https://schema.org', '@graph': [website, { '@type': 'CollectionPage', name: `Estrenos de Anime ${season.name} ${data.year}`, inLanguage: 'es', ...(canonical ? { url: canonical } : {}), mainEntity: { '@type': 'ItemList', numberOfItems: data.entries.length, itemListElement: data.entries.map((anime, index) => ({ '@type': 'ListItem', position: index + 1, item: animeSchema(anime, canonical) })) } }] };
    const seasonTrail = [['Temporadas', absolute('')], [`${season.name} ${data.year}`, canonical]];
    if (canonical) schema['@graph'].push(breadcrumbs(seasonTrail));
    const scheduleRoute = route === '2027/invierno/' ? `${route}horarios/` : null;
    pages.push({ file: `${route}index.html`, route, lastModified: data.lastModified, html: wrap(seasonContent(data, href, asset, scheduleRoute && href(scheduleRoute)), { title: `Estrenos de Anime ${season.name} ${data.year} | Anime Calendar`, description: `Consulta los estrenos de anime de ${season.name.toLowerCase()} ${data.year}, fechas de lanzamiento, sinopsis, estudios, nuevas temporadas, películas y especiales.`, canonical, schema, heroImage: data.entries[0].imageUrl, catalogSearch: true }, data.season) });
    if (scheduleRoute) {
      scheduleRoutes.set(data, scheduleRoute);
      const title = `Horario semanal de anime de ${season.name.toLowerCase()} ${data.year}`;
      const description = `Consulta el horario semanal de ${season.name.toLowerCase()} ${data.year}: estrenos de anime de lunes a domingo, fechas y fichas de cada título.`;
      const scheduleCanonical = absolute(scheduleRoute);
      const schedulePage = { '@type': 'CollectionPage', name: title, inLanguage: 'es', description };
      if (scheduleCanonical) schedulePage.url = scheduleCanonical;
      const scheduleSchema = { '@context': 'https://schema.org', '@graph': [website, schedulePage] };
      if (scheduleCanonical) scheduleSchema['@graph'].push(breadcrumbs([...seasonTrail, ['Horarios', scheduleCanonical]]));
      pages.push({ file: `${scheduleRoute}index.html`, route: scheduleRoute, lastModified: data.lastModified, html: wrap(
        winterSchedule(data, route, href, asset, escapeHTML),
        { title: `${title} | Anime Calendar`, description, canonical: scheduleCanonical, schema: scheduleSchema },
        data.season
      ) });
    }
  }
  const indexSchema = { '@context': 'https://schema.org', '@graph': [website, { '@type': 'CollectionPage', name: 'Temporadas de anime', ...(absolute('') ? { url: absolute('') } : {}), mainEntity: { '@type': 'ItemList', numberOfItems: seasons.length, itemListElement: seasons.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: `${SEASONS[s.season].name} ${s.year}`, ...(absolute('') ? { url: absolute(`${s.year}/${SEASONS[s.season].slug}/`) } : {}) })) } }] };
  pages.unshift({ file: 'index.html', route: '', html: wrap(indexContent(seasons, href, scheduleRoutes), { title: 'Calendario de Anime por Temporadas | Anime Calendar', description: 'Explora las temporadas disponibles de Anime Calendar: estrenos de anime, fechas, sinopsis en español, estudios, películas y especiales.', canonical: absolute(''), schema: indexSchema }, seasons[0].season) });
  pages.push({ file: '404.html', html: wrap(`<main id="catalogo" class="wrap not-found error-page" tabindex="-1">
    <div class="error-scene">
      <img class="error-art" src="${asset('assets/brand/anime-404.webp')}" srcset="${asset('assets/brand/anime-404-840.webp')} 840w, ${asset('assets/brand/anime-404.webp')} 1672w" sizes="(max-width: 720px) calc(100vw - 32px), min(1440px, calc(100vw - 80px))" width="1672" height="941" alt="" loading="eager" fetchpriority="high" data-fallback="${asset('assets/portada-no-disponible.svg')}">
      <div class="error-copy"><h1>Página no encontrada</h1><p>Vuelve al inicio o busca un anime en el catálogo.</p></div>
      <nav class="error-actions" aria-label="Opciones de la página no encontrada">
        <a class="error-home" href="${href('')}"><span>Volver al inicio</span></a>
        <a class="error-search" href="${href(`${seasons[0].year}/${SEASONS[seasons[0].season].slug}/?buscar=1`)}"><span>Buscar anime</span></a>
      </nav>
    </div>
  </main>`, { title: 'Página no encontrada | Anime Calendar', description: 'Vuelve al índice de temporadas de Anime Calendar.', noindex: true, schema: { '@context': 'https://schema.org', ...website } }, seasons[0].season) });
  const validGeneratedPath = name => ['index.html', '404.html'].includes(name) || /^\d{4}\/(invierno|primavera|verano|otono)\/(?:horarios\/)?index\.html$/.test(name);
  const manifestFile = `${out}.pages.json`;
  if (fs.existsSync(manifestFile) && fs.lstatSync(manifestFile).isSymbolicLink()) throw new Error('Manifest de páginas inválido.');
  const previous = fs.existsSync(manifestFile) ? readJSON(manifestFile) : [];
  if (!Array.isArray(previous) || previous.some(name => typeof name !== 'string' || !validGeneratedPath(name))) throw new Error('Manifest de páginas inválido; no se ha eliminado ningún archivo.');
  const allowed = new Set([...PUBLIC_FILES, ...pages.map(page => page.file), ...previous, 'sitemap.xml', 'robots.txt', '_headers']);
  // Bloquear una salida contaminada evita publicar documentos privados por accidente.
  if (fs.existsSync(out)) for (const relative of fs.readdirSync(out, { recursive: true })) {
    const name = relative.replaceAll(path.sep, '/'), stat = fs.lstatSync(path.join(out, relative));
    if (stat.isSymbolicLink() || (stat.isFile() ? !allowed.has(name) : ![...allowed].some(file => file.startsWith(`${name}/`)))) throw new Error(`Archivo o directorio ajeno en la salida pública: ${name}`);
  }
  for (const file of PUBLIC_FILES) if (!fs.lstatSync(path.join(root, file)).isFile()) throw new Error(`Recurso público inválido: ${file}`);
  fs.mkdirSync(out, { recursive: true });
  const write = (name, content) => { const file = path.join(out, name); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(`${file}.tmp`, content); fs.renameSync(`${file}.tmp`, file); };
  for (const file of PUBLIC_FILES) write(file, fs.readFileSync(path.join(root, file)));
  for (const page of pages) write(page.file, page.html);
  for (const old of previous) if (!pages.some(p => p.file === old)) {
    const file = path.join(out, old);
    if (fs.existsSync(file)) fs.unlinkSync(file);
    let directory = path.dirname(file);
    while (directory !== out && fs.existsSync(directory) && fs.readdirSync(directory).length === 0) {
      fs.rmdirSync(directory); directory = path.dirname(directory);
    }
  }
  fs.writeFileSync(`${manifestFile}.tmp`, JSON.stringify(pages.map(p => p.file), null, 2) + '\n'); fs.renameSync(`${manifestFile}.tmp`, manifestFile);
  const urls = settings.SITE_URL && !preview ? pages.filter(p => p.route !== undefined).map(p => `<url><loc>${escapeHTML(absolute(p.route))}</loc>${p.lastModified ? `<lastmod>${p.lastModified}</lastmod>` : ''}</url>`).join('\n') : '<!-- Sin URLs para enviar: previsualización o SITE_URL sin configurar. -->';
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\n${settings.SITE_URL && !preview ? `Sitemap: ${absolute('sitemap.xml')}\n` : '# Sin sitemap indexable en esta configuración.\n'}`);
  write('_headers', `${preview ? '/*\n  X-Robots-Tag: noindex, nofollow\n\n' : ''}https://:project.pages.dev/*\n  X-Robots-Tag: noindex\n\nhttps://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex\n`);
  return { pages: pages.map(p => p.file), seasons: seasons.length, entries: seasons.reduce((n, s) => n + s.entries.length, 0), out, preview, ...settings };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2), get = key => { const index = args.indexOf(key); return index === -1 ? undefined : args[index + 1]; };
    const config = readJSON(path.join(ROOT, 'site.config.json'));
    if (get('--site-url') !== undefined) config.SITE_URL = get('--site-url');
    if (get('--base-path') !== undefined) config.BASE_PATH = get('--base-path');
    console.log(JSON.stringify(build({ config, out: get('--out') ? path.resolve(get('--out')) : path.join(ROOT, 'dist'), dataDir: get('--data-dir') ? path.resolve(get('--data-dir')) : path.join(ROOT, 'data/seasons'), preview: args.includes('--preview') || isPreviewEnvironment() }), null, 2));
  } catch (error) { console.error(`No se generó el sitio: ${error.message}`); process.exitCode = 1; }
}
