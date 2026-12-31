import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOCALES } from './locales.mjs';
import { SEASONS, normalizeConfig, validateSeason, escapeHTML, renderPages } from './renderer.mjs';
export { SEASONS, CATEGORIES, animeSchema, normalizeConfig, escapeHTML } from './renderer.mjs';
import { catalogPosters, posterPath } from './posters.mjs';
import { prepareEdge } from './prepare-edge.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STYLES_VERSION = createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'styles.css'))).digest('hex').slice(0, 12);
const PUBLIC_FILES = [
  'styles.css', 'script.js', 'seasonal-background.js', 'seasonal-controls.js',
  'assets/weekly/ichman-invierno.webp',
  'assets/home/mushoku-tensei-t3.webp', 'assets/home/gachiakuta-t2-anuncio.webp',
  ...['invierno', 'primavera', 'verano', 'otono'].map(name => `assets/home/${name}.webp`),
  'assets/weekly/futsutsuka-360.webp',
  'assets/weekly/futsutsuka-1024.webp',
  'assets/weekly/gundam-zero-visual-360.webp',
  'assets/weekly/gundam-zero-visual-1050.webp',
  'assets/weekly/sakamoto-360.webp',
  'assets/weekly/sakamoto-1050.webp',
  'assets/weekly/aikatsu-360.webp',
  'assets/weekly/aikatsu-1000.webp',
  'assets/weekly/croix-du-nord-360.webp',
  'assets/weekly/croix-du-nord-800.webp',
  'assets/weekly/himehimo-360.webp',
  'assets/weekly/himehimo-1050.webp',
  'assets/weekly/matsurika-360.webp',
  'assets/weekly/matsurika-1050.webp',
  'assets/weekly/chihara-360.webp',
  'assets/weekly/chihara-1050.webp',
  'assets/weekly/yaiba-360.webp',
  'assets/weekly/yaiba-800.webp',
  'assets/weekly/odebu-akujo-1050.webp',
  'assets/weekly/odebu-akujo-360.webp',
  'assets/weekly/spirit-circle-360.webp',
  'assets/weekly/spirit-circle-724.webp',
  'assets/weekly/tensei-elf-1050.webp',
  'assets/weekly/tensei-elf-360.webp',
  'assets/weekly/wazamonogatari-360.webp',
  'assets/weekly/wazamonogatari-530.webp',
  'assets/weekly/zombie-360.webp',
  'assets/weekly/zombie-932.webp',
  'assets/weekly/winter-2027-carousel.js',
  'assets/portada-no-disponible.svg', 'assets/portada-no-disponible.webp',
  'assets/vendor/anime-4.2.2.umd.min.js', 'assets/vendor/ANIME-LICENSE.md',
  ...LOCALES.map(locale => `assets/flags/${locale.flag}.png`), 'assets/flags/LICENSE.txt',
  ...['snow', 'sakura', 'leaf-red', 'leaf-orange', 'leaf-green', 'leaf-gold'].map(name => `assets/seasonal/${name}.svg`),
  ...['apple-touch-icon.png', 'favicon.ico', 'icon-16.png', 'icon-32.png', 'icon-48.png', 'icon-192.png',
    'anime-404.webp', 'anime-404-840.webp', 'anime-404-420.webp', 'logo-header-480.webp', 'logo-header-960.webp', 'logo-header.png', 'logo-icon-512.png', 'logo-icon-512.webp', 'social-preview.jpg'].map(name => `assets/brand/${name}`)
];
export const isPreviewEnvironment = (env = process.env) => env.CF_PAGES === '1' && env.CF_PAGES_BRANCH !== 'main';
const readJSON = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
export function loadSeasons(directory) {
  const items = fs.readdirSync(directory).filter(file => file.endsWith('.json')).sort().map(file => validateSeason(readJSON(path.join(directory, file)), file)).filter(data => data.entries.length || data.collecting === true);
  const routes = items.map(data => `${data.year}/${SEASONS[data.season].slug}/`);
  if (new Set(routes).size !== routes.length) throw new Error('Dos archivos definen la misma temporada.');
  if (!items.length) throw new Error('No hay temporadas con datos reales para generar.');
  return items.sort((a, b) => b.year - a.year || Object.keys(SEASONS).indexOf(b.season) - Object.keys(SEASONS).indexOf(a.season));
}

export function build({ root = ROOT, out = path.join(root, 'dist'), dataDir = path.join(root, 'data/seasons'), config = readJSON(path.join(root, 'site.config.json')), preview = isPreviewEnvironment() } = {}) {
  out = path.resolve(out);
  if (out === path.resolve(root) || path.resolve(root).startsWith(`${out}${path.sep}`) || (fs.existsSync(out) && fs.lstatSync(out).isSymbolicLink())) throw new Error('La salida debe ser un directorio separado del código, sin enlaces simbólicos.');
  const settings = normalizeConfig(config), seasons = loadSeasons(dataDir);
  const rootURL = route => `${settings.BASE_PATH}/${route}`;
  const publicURL = route => settings.SITE_URL ? `${settings.SITE_URL}${rootURL(route)}` : '';
  const posterUrls = new Set(seasons.flatMap(season => season.entries.map(anime => anime.imageUrl).filter(Boolean)));
  const posters = catalogPosters(root, posterUrls);
  const media = [...posters.values()].flat().map(variant => variant.route);
  const publicFiles = [...PUBLIC_FILES, ...media];
  const template = fs.readFileSync(path.join(root, 'templates/layout.html'), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const weeklyTemplate = fs.readFileSync(path.join(root, 'templates/winter-2027-weekly.html'), 'utf8');
  const weeklyEditions = readJSON(path.join(root, 'data/winter-2027-carousel.json'));
  const weeklyTranslations = readJSON(path.join(root, 'data/winter-2027-weekly.json'));
  const translationFile = path.join(root, 'data/localization.json');
  const translations = fs.existsSync(translationFile) ? readJSON(translationFile) : {};
  const pages = renderPages({ config, seasons, posters, template, weeklyTemplate, weeklyEditions, weeklyTranslations, translations, stylesVersion: STYLES_VERSION, preview });
  const validGeneratedPath = name => posterPath.test(name) || /^(?:(?:en|pt-br)\/)?(?:(?:\d{4}\/(?:invierno|primavera|verano|otono|por-clasificar)\/(?:horarios\/)?)?index\.html|404\.html)$/.test(name);
  const manifestFile = `${out}.pages.json`;
  if (fs.existsSync(manifestFile) && fs.lstatSync(manifestFile).isSymbolicLink()) throw new Error('Manifest de páginas inválido.');
  const previous = fs.existsSync(manifestFile) ? readJSON(manifestFile) : [];
  if (!Array.isArray(previous) || previous.some(name => typeof name !== 'string' || !validGeneratedPath(name))) throw new Error('Manifest de páginas inválido; no se ha eliminado ningún archivo.');
  const generated = new Set([...pages.map(page => page.file), ...media]);
  const allowed = new Set([...publicFiles, ...generated, ...previous, 'sitemap.xml', 'robots.txt', '_headers', '_routes.json']);
  // Bloquear una salida contaminada evita publicar documentos privados por accidente.
  if (fs.existsSync(out)) for (const relative of fs.readdirSync(out, { recursive: true })) {
    const name = relative.replaceAll(path.sep, '/'), stat = fs.lstatSync(path.join(out, relative));
    if (stat.isSymbolicLink() || (stat.isFile() ? !allowed.has(name) : ![...allowed].some(file => file.startsWith(`${name}/`)))) throw new Error(`Archivo o directorio ajeno en la salida pública: ${name}`);
  }
  for (const file of publicFiles) if (!fs.lstatSync(path.join(root, file)).isFile()) throw new Error(`Recurso público inválido: ${file}`);
  fs.mkdirSync(out, { recursive: true });
  // Remove only the known generated routing artifact on a static-only rebuild.
  const routesFile = path.join(out, '_routes.json');
  if (fs.existsSync(routesFile)) fs.unlinkSync(routesFile);
  const write = (name, content) => { const file = path.join(out, name); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(`${file}.tmp`, content); fs.renameSync(`${file}.tmp`, file); };
  for (const file of publicFiles) write(file, fs.readFileSync(path.join(root, file)));
  for (const page of pages) write(page.file, page.html);
  for (const old of previous) if (!generated.has(old)) {
    const file = path.join(out, old);
    if (fs.existsSync(file)) fs.unlinkSync(file);
    let directory = path.dirname(file);
    while (directory !== out && fs.existsSync(directory) && fs.readdirSync(directory).length === 0) {
      fs.rmdirSync(directory); directory = path.dirname(directory);
    }
  }
  fs.writeFileSync(`${manifestFile}.tmp`, JSON.stringify([...generated], null, 2) + '\n'); fs.renameSync(`${manifestFile}.tmp`, manifestFile);
  const urls = settings.SITE_URL && !preview ? pages.filter(p => p.route !== undefined).map(p => `<url><loc>${escapeHTML(publicURL(p.route))}</loc>${p.lastModified ? `<lastmod>${p.lastModified}</lastmod>` : ''}</url>`).join('\n') : '<!-- Sin URLs para enviar: previsualización o SITE_URL sin configurar. -->';
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\n${settings.SITE_URL && !preview ? `Sitemap: ${publicURL('sitemap.xml')}\n` : '# Sin sitemap indexable en esta configuración.\n'}`);
  write('_headers', `${preview ? '/*\n  X-Robots-Tag: noindex, nofollow\n\n' : ''}${rootURL('assets/posters/*')}\n  Cache-Control: public, max-age=604800\n\nhttps://:project.pages.dev/*\n  X-Robots-Tag: noindex\n\nhttps://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex\n`);
  return { pages: pages.map(p => p.file), seasons: seasons.length, entries: seasons.reduce((n, s) => n + s.entries.length, 0), out, preview, ...settings };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2), get = key => { const index = args.indexOf(key); return index === -1 ? undefined : args[index + 1]; };
    const config = readJSON(path.join(ROOT, 'site.config.json'));
    if (get('--site-url') !== undefined) config.SITE_URL = get('--site-url');
    if (get('--base-path') !== undefined) config.BASE_PATH = get('--base-path');
    const result = build({ config, out: get('--out') ? path.resolve(get('--out')) : path.join(ROOT, 'dist'), dataDir: get('--data-dir') ? path.resolve(get('--data-dir')) : path.join(ROOT, 'data/seasons'), preview: args.includes('--preview') || isPreviewEnvironment() });
    if (process.env.CF_PAGES === '1' || args.includes('--runtime')) {
      prepareEdge({ out: result.out, preview: result.preview, config, dataDir: get('--data-dir') ? path.resolve(get('--data-dir')) : path.join(ROOT, 'data/seasons') });
    }
    console.log(JSON.stringify(result, null, 2));
  } catch (error) { console.error(`No se generó el sitio: ${error.message}`); process.exitCode = 1; }
}
