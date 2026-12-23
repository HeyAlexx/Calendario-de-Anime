import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOCALES, language, format, localizeEntry, releaseLabel, editionLabel } from './locales.mjs';
import { groupedPremieres, weeklyNavigation, seasonSchedule } from './winter-schedule.mjs';
import { catalogPosters, posterPath } from './posters.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SEASONS = {
  winter: { slug: 'invierno', name: 'Invierno', months: 'Enero · Febrero · Marzo' },
  spring: { slug: 'primavera', name: 'Primavera', months: 'Abril · Mayo · Junio' },
  summer: { slug: 'verano', name: 'Verano', months: 'Julio · Agosto · Septiembre' },
  autumn: { slug: 'otono', name: 'Otoño', months: 'Octubre · Noviembre · Diciembre' },
  unclassified: { slug: 'por-clasificar', name: 'Por clasificar', months: '' }
};
export const CATEGORIES = [
  { format: 'TV', id: 'series', name: 'Series de televisión' },
  { format: 'SHORT', id: 'cortos', name: 'Cortos' },
  { format: 'MOVIE', id: 'peliculas', name: 'Películas', note: 'Fechas de estreno en Japón, según la fuente.' },
  { format: 'SPECIAL', id: 'especiales', name: 'OVAs, ONAs y especiales' }
];
const STYLES_VERSION = createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'styles.css'))).digest('hex').slice(0, 12);
const SITE_NAME = 'Anime Calendar by Code Alex';
const POSTER_SIZES = '(max-width: 640px) calc((100vw - 42px) / 2), (max-width: 720px) calc((100vw - 32px) * .4), (max-width: 1100px) calc((100vw - 80px) * .46), min(326px, calc((100vw - 104px) * .23))';
const PUBLIC_FILES = [
  'styles.css', 'script.js', 'seasonal-background.js', 'seasonal-controls.js',
  'assets/weekly/ichman-invierno.webp',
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
    if (typeof anime.title !== 'string' || !anime.title.trim() || !Number.isInteger(anime.sourceOrder) || ids.has(anime.sourceOrder) || !CATEGORIES.some(c => c.format === anime.format)) throw new Error(`Ficha incompleta, formato o identificador duplicado en ${file}`);
    ids.add(anime.sourceOrder);
    if (anime.synopsis == null && anime.releaseSource) {
      if (!anime.releaseDate) throw new Error(`Fecha anunciada ausente: ${anime.title}`);
    } else if (typeof anime.synopsis !== 'string' || !anime.synopsis.trim() || !['serie', 'entrega', 'avance'].includes(anime.synopsisScope)) {
      throw new Error(`Sinopsis o alcance inválido: ${anime.title}`);
    }
    if (data.season === 'unclassified' && (anime.releaseMonth !== undefined || !anime.releaseSource || !anime.releaseDate || !anime.releaseDate.startsWith(String(data.year)))) throw new Error(`Ficha por clasificar inválida: ${anime.title}`);
    if (anime.releaseMonth !== undefined) {
      const firstMonth = Object.keys(SEASONS).indexOf(data.season) * 3 + 1;
      if (!Number.isInteger(anime.releaseMonth) || anime.releaseMonth < firstMonth || anime.releaseMonth > firstMonth + 2) throw new Error(`Mes fuera de la temporada: ${anime.title}`);
    }
    for (const key of ['imageUrl', 'synopsisSource', 'releaseSource']) {
      if (anime[key] && new URL(anime[key]).protocol !== 'https:') throw new Error(`URL no HTTPS: ${anime.title} / ${key}`);
    }
  }
  if (data.lastModified && (!/^\d{4}-\d{2}-\d{2}$/.test(data.lastModified) || !Number.isFinite(Date.parse(data.lastModified)) || new Date(data.lastModified).toISOString().slice(0, 10) !== data.lastModified)) throw new Error(`lastModified inválido: ${file}`);
  return data;
}

export function loadSeasons(directory) {
  const items = fs.readdirSync(directory).filter(file => file.endsWith('.json')).sort().map(file => validateSeason(readJSON(path.join(directory, file)), file)).filter(data => data.entries.length || data.collecting === true);
  const routes = items.map(data => `${data.year}/${SEASONS[data.season].slug}/`);
  if (new Set(routes).size !== routes.length) throw new Error('Dos archivos definen la misma temporada.');
  if (!items.length) throw new Error('No hay temporadas con datos reales para generar.');
  return items.sort((a, b) => b.year - a.year || Object.keys(SEASONS).indexOf(b.season) - Object.keys(SEASONS).indexOf(a.season));
}

function card(anime, isFirst, asset, image, t, locale, data) {
  const edition = editionLabel(anime.edition, locale);
  const fallback = asset('assets/portada-no-disponible.webp');
  const coverAlt = format(anime.imageUrl ? t.cover : t.coverMissing, { title: anime.displayTitle });
  const alternateTitles = anime.displayAlternates.map(title => {
    const lang = title === anime.titleJa ? 'ja' : locale !== 'en' ? 'en' : '';
    return `<p class="alternate"${lang ? ` lang="${lang}"` : ''}>${escapeHTML(title)}</p>`;
  }).join('');
  return `<article class="anime" id="anime-${anime.sourceOrder}" data-source-order="${anime.sourceOrder}" data-original-title="${escapeHTML(anime.title)}">
    <div class="cover${anime.imageUrl ? '' : ' cover-missing'}"><img class="poster" alt="${escapeHTML(coverAlt)}" width="250" height="360" loading="${isFirst ? 'eager' : 'lazy'}"${isFirst ? ' fetchpriority="high"' : ''} decoding="async" referrerpolicy="no-referrer" ${image(anime.imageUrl, POSTER_SIZES)} data-fallback="${fallback}"><span class="cover-soon" aria-hidden="true">${t.coverSoon}</span>${anime.sourceType ? `<span class="source-label">${escapeHTML(Object.hasOwn(t, anime.sourceType) ? t[anime.sourceType] : anime.sourceType)}</span>` : ''}</div>
    <div class="card-content"><div class="card-heading"><h3>${escapeHTML(anime.displayTitle)}</h3>${alternateTitles}<p class="studio">${escapeHTML(anime.studio || t.studioUnknown)}</p></div>
    ${anime.displaySynopsis ? `<div class="synopsis-block"><p class="synopsis" id="synopsis-${anime.sourceOrder}"${anime.synopsisLanguage !== locale ? ' lang="es"' : ''}>${escapeHTML(anime.displaySynopsis)}</p><button class="read-more" type="button" hidden aria-expanded="false" aria-controls="synopsis-${anime.sourceOrder}" aria-label="${escapeHTML(format(t.readAbout, { action: t.readMore, title: anime.displayTitle }))}">${t.readMore}</button></div>` : ''}
    <div class="card-foot">${edition ? `<p class="edition">${escapeHTML(edition)}</p>` : ''}<p class="release">${escapeHTML(releaseLabel(anime, data, locale, t))}</p>${anime.releaseSource ? `<a class="release-source" href="${escapeHTML(anime.releaseSource)}">${t.official}</a>` : ''}</div></div>
  </article>`;
}

export function animeSchema(anime, canonical) {
  const numericSeason = anime.format === 'TV' && /^[1-9]\d*$/.test(anime.edition || '');
  const type = numericSeason ? 'TVSeason' : anime.format === 'TV' ? 'TVSeries' : anime.format === 'MOVIE' ? 'Movie' : 'CreativeWork';
  const entity = { '@type': type, name: anime.displayTitle || anime.title };
  if (canonical) { entity['@id'] = `${canonical}#anime-${anime.sourceOrder}`; entity.url = entity['@id']; }
  const alternateNames = anime.displayAlternates || [anime.titleAlt, anime.titleJa].filter(Boolean);
  if (alternateNames.length) entity.alternateName = alternateNames.length === 1 ? alternateNames[0] : alternateNames;
  if (anime.imageUrl) entity.image = anime.imageUrl;
  if (numericSeason) entity.seasonNumber = Number(anime.edition);
  // Una premisa de franquicia no se atribuye al argumento de una secuela o película.
  if (anime.synopsis && ((!numericSeason && type === 'TVSeries') || anime.synopsisScope === 'entrega')) entity.description = anime.displaySynopsis || anime.synopsis;
  return entity;
}

function renderWeeklyCarousel(template, editions, entries, text, dateFormatter, locale, scheduleLink, asset, preview) {
  const available = editions.filter(edition => edition.slides.every(slide => entries.some(anime => anime.sourceOrder === slide.id)));
  if (available[0] !== editions[0]) return '';
  const renderEdition = edition => {
    const position = number => escapeHTML(format(text.position, { number, total: edition.slides.length + 1 }));
    const titles = [text.title, ...edition.slides.map(slide => slide.title)];
    const dots = titles.map((title, index) =>
      `<button type="button" data-slide="${index}" aria-label="${escapeHTML(title)}"${index === 0 ? ' aria-current="true"' : ''}><span aria-hidden="true"></span></button>`).join('\n');
    const slides = edition.slides.map((slide, index) => {
      const cover = width => asset(`assets/weekly/${slide.picture}-${width}.webp`);
      const date = dateFormatter.format(new Date(slide.date));
      const dateText = escapeHTML(date[0].toLocaleUpperCase(locale) + date.slice(1));
      const title = escapeHTML(slide.title);
      const time = escapeHTML([slide.time, text[slide.label]].filter(Boolean).join(' · '));
      return `<article class="week-hero-slide" aria-roledescription="${escapeHTML(text.slide)}" aria-label="${position(index + 2)}" inert data-title="${title}">
        <div class="week-hero-art"><img class="week-hero-cover" data-src="${cover(slide.width)}" data-srcset="${cover(360)} 360w, ${cover(slide.width)} ${slide.width}w" sizes="(max-width: 560px) 248px, (max-width: 720px) calc(40vw - 13px), (max-width: 1520px) calc(40vw - 32px), 576px" loading="lazy" decoding="async" alt="" style="object-position: 50% ${slide.focus}%"></div>
        <div class="week-hero-copy"><p class="week-hero-kicker"><time datetime="${slide.date}">${dateText}</time></p>
          <h2>${title}</h2><p class="week-hero-date">${time}</p>
          <p class="week-hero-description">${escapeHTML(text[slide.synopsis])}</p><a class="week-hero-link" href="#anime-${slide.id}">${escapeHTML(text.entry)} <span aria-hidden="true">↘</span></a>
        </div></article>`;
    }).join('\n');
    return template.replaceAll('{{WEEKLY_ASSETS}}', asset('assets/weekly/'))
      .replace('{{WEEKLY_SCHEDULE}}', escapeHTML(scheduleLink))
      .replace('{{WEEKLY_SLIDES}}', () => slides)
      .replace('{{WEEKLY_DOTS}}', () => dots)
      .replace(/\{\{WEEKLY_TEXT:(\w+)\}\}/g, (_, key) => escapeHTML(text[key === 'range' ? edition.range : key]))
      .replace('{{WEEKLY_POSITION:1}}', position(1));
  };
  const [first, ...queued] = available;
  const upcoming = queued.map(edition => `<template data-week="${edition.week}" data-activates-at="${edition.activatesAt}">${renderEdition(edition)}</template>`).join('\n');
  return `<div data-weekly-calendar${preview ? ' data-week-preview' : ''}><div data-weekly-current>${renderEdition(first)}</div>${upcoming}</div>
    <script src="${asset('assets/weekly/winter-2027-carousel.js')}?v=3" defer></script>`;
}

function seasonContent(data, href, asset, image, scheduleLink, firstEntry, premieres, t, locale, weeklyHeader) {
  const name = t[data.season];
  const firstMonth = Object.keys(SEASONS).indexOf(data.season) * 3;
  const months = data.season === 'unclassified' ? t.unclassifiedDescription : t.months.split('|').slice(firstMonth, firstMonth + 3).join(' · ');
  if (!data.entries.length) return `<main id="catalogo" class="wrap season-collecting" tabindex="-1"><h1>${name} ${data.year}</h1><div>${t.collecting}</div><a href="${href('')}">${t.viewSeasons}</a></main>`;
  const categories = data.collecting ? CATEGORIES.filter(c => data.entries.some(a => a.format === c.format)) : CATEGORIES;
  const nav = categories.map(c => `<a href="#${c.id}">${icon(c.id)}${t[c.format]} <span>${data.entries.filter(a => a.format === c.format).length}</span></a>`).join('\n');
  const sections = categories.map(c => {
    const entries = data.entries.filter(a => a.format === c.format);
    return `<section class="catalog-section" id="${c.id}" aria-labelledby="${c.id}-title"><div class="section-heading"><h2 id="${c.id}-title">${icon(c.id)}${t[c.format]}</h2><span class="section-count">${entries.length}</span></div>${c.note ? `<p class="section-note">${t.filmNote}</p>` : ''}<div class="grid">${entries.map(anime => card(anime, anime === firstEntry, asset, image, t, locale, data)).join('\n')}</div></section>`;
  }).join('\n');
  return `<nav class="breadcrumbs wrap" aria-label="${t.breadcrumbs}"><a href="${href('')}">${t.seasons}</a><span aria-hidden="true">/</span><span>${data.year}</span><span aria-hidden="true">/</span><span aria-current="page">${name}</span></nav>
  ${weeklyHeader || `<div class="intro wrap"><div><h1><span class="intro-label">${t.releaseTitle}</span> ${name} ${data.year}</h1><p class="months">${months}</p></div><p class="intro-summary"><strong>${data.entries.length} ${data.entries.length === 1 ? t.premiere : t.premieres}</strong>${data.season === 'unclassified' ? '' : t.catalogIntro}</p></div>`}
  ${scheduleLink && premieres.hasDates ? `<h2 class="wrap catalog-week-title"><a href="${scheduleLink}">${t.schedule}</a></h2>${weeklyNavigation(premieres.groups, scheduleLink, asset, image, t)}` : ''}
  <nav class="categories wrap catalog-categories" aria-label="${t.categories}">${scheduleLink ? `<a class="catalog-schedule-link" href="${scheduleLink}">${icon('series')}${t.scheduleNav}</a>` : ''}${nav}</nav><main id="catalogo" class="wrap" tabindex="-1"><p class="catalog-search-status" role="status" hidden></p><div id="sections">${sections}</div></main>`;
}

function indexContent(seasons, href, t) {
  const years = [...new Set(seasons.map(s => s.year))];
  const groups = years.map(year => {
    const pending = seasons.find(data => data.year === year && data.season === 'unclassified');
    const cards = seasons.filter(data => data.year === year && data.season !== 'unclassified').map(data => {
      const season = SEASONS[data.season];
      const name = `${t[data.season]} ${year}`;
      const firstMonth = Object.keys(SEASONS).indexOf(data.season) * 3;
      const route = `${year}/${season.slug}/`;
      return `<li class="season-tile" data-season="${data.season}">
        <a class="season-row" href="${href(route)}">
          <span class="season-row-name">${name}<small>${t.months.split('|').slice(firstMonth, firstMonth + 3).join(' · ')}</small></span>
          <span class="season-row-count">${data.entries.length ? `${data.entries.length} ${data.entries.length === 1 ? t.premiere : t.premieres}` : t.collecting}</span>
        </a>
        <a class="season-schedule-link" href="${href(`${route}horarios/`)}" aria-label="${format(t.scheduleFor, { season: name })}">${t.schedule}</a>
      </li>`;
    }).join('');
    const aside = pending ? `<aside class="unclassified-panel" aria-labelledby="unclassified-${year}"><a class="unclassified-link" href="${href(`${year}/por-clasificar/`)}"><div><h3 id="unclassified-${year}">${t.unclassified}</h3><p>${t.unclassifiedDescription}</p></div><div class="unclassified-bottom"><span>${pending.entries.length} ${pending.entries.length === 1 ? t.premiere : t.premieres}</span><strong>${t.unclassifiedView} <span aria-hidden="true">→</span></strong></div></a></aside>` : '';
    return `<section aria-labelledby="year-${year}"><h2 id="year-${year}">${year}</h2><div class="year-layout${pending ? ' has-unclassified' : ''}"><ul class="season-list">${cards}</ul>${aside}</div></section>`;
  }).join('');
  return `<div class="intro wrap"><div><h1>${t.directory}</h1><p class="months">${t.directoryIntro}</p></div></div><main id="catalogo" class="wrap season-directory" tabindex="-1">${groups}</main>`;
}

function breadcrumbs(entries) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: entries.map(([name, item], index) => ({ '@type': 'ListItem', position: index + 1, name, item }))
  };
}

function head({ title, description, canonical, schema, asset, siteOrigin, heroImage, image, t, og, alternates, noindex = false }) {
  const social = `${siteOrigin || ''}${asset('assets/brand/social-preview.jpg')}`;
  const socialLocales = alternates ? LOCALES.filter(locale => locale.og !== og).map(locale => `<meta property="og:locale:alternate" content="${locale.og}">`).join('') : '';
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHTML(title)}</title><meta name="description" content="${escapeHTML(description)}"><meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow'}">
  ${canonical ? `<link rel="canonical" href="${escapeHTML(canonical)}"><meta property="og:url" content="${escapeHTML(canonical)}">` : ''}
  ${alternates}
  ${socialLocales}
  <meta property="og:type" content="website"><meta property="og:locale" content="${og}"><meta property="og:site_name" content="${SITE_NAME}"><meta property="og:title" content="${escapeHTML(title)}"><meta property="og:description" content="${escapeHTML(description)}"><meta property="og:image" content="${escapeHTML(social)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:alt" content="${escapeHTML(t.socialAlt)}">
  <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHTML(title)}"><meta name="twitter:description" content="${escapeHTML(description)}"><meta name="twitter:image" content="${escapeHTML(social)}"><meta name="twitter:image:alt" content="Anime Calendar by Code Alex">
  <script>let savedTheme;try{savedTheme=localStorage.getItem('anime-theme')}catch{}document.documentElement.dataset.theme=savedTheme==='dark'||savedTheme==='light'?savedTheme:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');</script>
  ${heroImage ? `<link rel="preload" as="image" ${image(heroImage, POSTER_SIZES, true)} fetchpriority="high" referrerpolicy="no-referrer">` : ''}
  <script>if(!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.dataset.pageLoading="";setTimeout(()=>delete document.documentElement.dataset.pageLoading,750)}</script>
  <link rel="stylesheet" href="${asset('styles.css')}?v=${STYLES_VERSION}">
  <link rel="icon" href="${asset('assets/brand/favicon.ico')}" sizes="any">
  ${[16, 32, 48, 192].map(size => `<link rel="icon" type="image/png" sizes="${size}x${size}" href="${asset(`assets/brand/icon-${size}.png`)}">`).join('\n  ')}
  <link rel="apple-touch-icon" sizes="180x180" href="${asset('assets/brand/apple-touch-icon.png')}"><script src="${asset('script.js')}" defer></script>
  <script type="application/ld+json">${jsonScript(schema)}</script>
  <script id="ui-language" type="application/json">${jsonScript(t)}</script>`;
}

export function build({ root = ROOT, out = path.join(root, 'dist'), dataDir = path.join(root, 'data/seasons'), config = readJSON(path.join(root, 'site.config.json')), preview = isPreviewEnvironment() } = {}) {
  out = path.resolve(out);
  if (out === path.resolve(root) || path.resolve(root).startsWith(`${out}${path.sep}`) || (fs.existsSync(out) && fs.lstatSync(out).isSymbolicLink())) throw new Error('La salida debe ser un directorio separado del código, sin enlaces simbólicos.');
  const settings = normalizeConfig(config), seasons = loadSeasons(dataDir);
  const rootURL = route => `${settings.BASE_PATH}/${route}`;
  const publicURL = route => settings.SITE_URL ? `${settings.SITE_URL}${rootURL(route)}` : '';
  const asset = route => escapeHTML(rootURL(route));
  const posterUrls = new Set(seasons.flatMap(season => season.entries.map(anime => anime.imageUrl).filter(Boolean)));
  const posters = catalogPosters(root, posterUrls);
  const media = [...posters.values()].flat().map(variant => variant.route);
  const publicFiles = [...PUBLIC_FILES, ...media];
  const image = (url, sizes, preload = false) => {
    const variants = posters.get(url) || [];
    const source = variants.length ? asset(variants[0].route) : url ? escapeHTML(url) : asset('assets/portada-no-disponible.webp');
    if (!sizes || variants.length < 2) return `${preload ? 'href' : 'src'}="${source}"`;
    const srcset = variants.map(({ route, width }) => `${asset(route)} ${width}w`).join(', ');
    // Responsive preload and img use the same selection to avoid a second transfer.
    return preload ? `imagesrcset="${srcset}" imagesizes="${sizes}"` : `src="${source}" srcset="${srcset}" sizes="${sizes}"`;
  };
  const template = fs.readFileSync(path.join(root, 'templates/layout.html'), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const weeklyTemplate = fs.readFileSync(path.join(root, 'templates/winter-2027-weekly.html'), 'utf8');
  const weeklyEditions = readJSON(path.join(root, 'data/winter-2027-carousel.json'));
  const weeklyTranslations = readJSON(path.join(root, 'data/winter-2027-weekly.json'));
  const translationFile = path.join(root, 'data/localization.json');
  const translations = fs.existsSync(translationFile) ? readJSON(translationFile) : {};
  const pages = [];
  const seasonOrder = Object.keys(SEASONS);
  const defaultSeason = seasons.find(s => s.season !== 'unclassified') || seasons[0];
  const indexSeasons = [...seasons].sort((a, b) => b.year - a.year || seasonOrder.indexOf(a.season) - seasonOrder.indexOf(b.season));

  for (const [index, locale] of LOCALES.entries()) {
    const t = language(index);
    const weeklyText = { ...weeklyTranslations[locale.id], season: `${t.winter} 2027` };
    const weeklyDate = new Intl.DateTimeFormat(locale.id, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    const href = route => rootURL(locale.path + route);
    const absolute = route => publicURL(locale.path + route);
    const website = { '@type': 'WebSite', name: SITE_NAME, inLanguage: locale.id, creator: { '@type': 'Person', name: 'Code Alex' } };
    if (absolute('')) website.url = absolute('');

    function wrap(content, metadata, season, route) {
      const flag = option => `<img class="language-flag" src="${asset(`assets/flags/${option.flag}.png`)}" width="20" height="15" alt="">`;
      const homeLinks = LOCALES.map(option => `<a href="${escapeHTML(rootURL(option.path + route))}" lang="${option.id}" hreflang="${option.id}"${option === locale ? ' aria-current="true"' : ''}>${flag(option)}${option.label}</a>`).join('');
      const picker = `<details class="language-picker" data-language-picker${route === '' && !locale.path ? ' data-default-home' : ''}><summary aria-label="${t.language}: ${locale.label}">${flag(locale)}<span>${locale.short}</span></summary><div class="language-options">${homeLinks}</div></details>`;
      const search = metadata.catalogSearch ? `<label class="catalog-search" hidden><input type="search" aria-label="${t.search}" placeholder="${t.search}" aria-controls="sections"></label>` : '';
      const alternates = metadata.canonical && !preview && !metadata.noindex
        ? [...LOCALES, { id: 'x-default', path: '' }].map(option => `<link rel="alternate" hreflang="${option.id}" href="${escapeHTML(publicURL(option.path + route))}">`).join('')
        : '';
      return template
        .replace(/\{\{TEXT:(\w+)\}\}/g, (_, key) => escapeHTML(t[key]))
        .replace('{{HEAD}}', () => head({ ...metadata, noindex: preview || metadata.noindex, asset, image, siteOrigin: settings.SITE_URL, t, og: locale.og, alternates }))
        .replace('{{CONTENT}}', () => content).replace('{{SEASON}}', season)
        .replace('{{LANG}}', locale.id).replace('{{HOME}}', escapeHTML(href('')))
        .replace('{{CATALOG_SEARCH}}', search).replace('{{LANGUAGE_PICKER}}', picker)
        .replaceAll('{{BASE_PATH}}', escapeHTML(settings.BASE_PATH)).replace(/[ \t]+$/gm, '');
    }

    for (const originalData of seasons) {
      const data = { ...originalData, entries: originalData.entries.map(anime => localizeEntry(anime, translations[`${originalData.year}-${originalData.season}`]?.[anime.sourceOrder], locale.id)) };
      const season = SEASONS[data.season], route = `${data.year}/${season.slug}/`, canonical = absolute(route);
      const seasonName = `${t[data.season]} ${data.year}`;
      const catalogTitle = format(t.catalogTitle, { season: seasonName });
      const catalogEntries = CATEGORIES.flatMap(category => data.entries.filter(anime => anime.format === category.format));
      const firstEntry = catalogEntries[0];
      const schema = { '@context': 'https://schema.org', '@graph': [website, { '@type': 'CollectionPage', name: catalogTitle, inLanguage: locale.id, ...(canonical ? { url: canonical } : {}), mainEntity: { '@type': 'ItemList', numberOfItems: data.entries.length, itemListElement: catalogEntries.map((anime, index) => {
        const poster = posters.get(anime.imageUrl)?.at(-1);
        const imageUrl = (poster && publicURL(poster.route)) || anime.imageUrl;
        return { '@type': 'ListItem', position: index + 1, item: animeSchema({ ...anime, imageUrl }, canonical) };
      }) } }] };
      const seasonTrail = [[t.seasons, absolute('')], [seasonName, canonical]];
      if (canonical) schema['@graph'].push(breadcrumbs(seasonTrail));
      const scheduleRoute = `${route}horarios/`;
      const isUnclassified = data.season === 'unclassified';
      const premieres = isUnclassified ? { hasDates: false, groups: [] } : groupedPremieres(data, Object.keys(SEASONS).indexOf(data.season) * 3);
      const weeklyHeader = data.year === 2027 && data.season === 'winter'
        ? renderWeeklyCarousel(weeklyTemplate, weeklyEditions, data.entries, weeklyText, weeklyDate, locale.id, href(scheduleRoute), asset, preview)
        : '';
      const catalogDescription = format(isUnclassified ? t.unclassifiedMeta : t.catalogDescription, { season: seasonName, year: data.year });
      pages.push({ file: `${locale.path}${route}index.html`, route: data.entries.length ? locale.path + route : undefined, lastModified: data.lastModified, html: wrap(seasonContent(data, href, asset, image, isUnclassified ? null : href(scheduleRoute), firstEntry, premieres, t, locale.id, weeklyHeader), { title: `${catalogTitle} | Anime Calendar`, description: catalogDescription, canonical, schema, heroImage: firstEntry?.imageUrl, catalogSearch: data.entries.length > 0, noindex: !data.entries.length }, (isUnclassified ? 'winter' : data.season), route) });
      if (isUnclassified) continue;
      const title = format(t.scheduleTitle, { season: locale.id === 'es' ? seasonName.toLowerCase() : seasonName });
      const description = format(t.scheduleDescription, { season: seasonName });
      const scheduleCanonical = absolute(scheduleRoute);
      const schedulePage = { '@type': 'CollectionPage', name: title, inLanguage: locale.id, description };
      if (scheduleCanonical) schedulePage.url = scheduleCanonical;
      const scheduleSchema = { '@context': 'https://schema.org', '@graph': [website, schedulePage] };
      if (scheduleCanonical) scheduleSchema['@graph'].push(breadcrumbs([...seasonTrail, [t.scheduleNav, scheduleCanonical]]));
      pages.push({ file: `${locale.path}${scheduleRoute}index.html`, route: premieres.hasDates ? locale.path + scheduleRoute : undefined, lastModified: data.lastModified, html: wrap(
        seasonSchedule(premieres, seasonName, route, href, asset, image, escapeHTML, t, locale.id),
        { title: `${title} | Anime Calendar`, description, canonical: scheduleCanonical, schema: scheduleSchema, noindex: !premieres.hasDates },
        data.season, scheduleRoute
      ) });
    }
    const indexSchema = { '@context': 'https://schema.org', '@graph': [website, { '@type': 'CollectionPage', name: t.directory, inLanguage: locale.id, ...(absolute('') ? { url: absolute('') } : {}), mainEntity: { '@type': 'ItemList', numberOfItems: indexSeasons.length, itemListElement: indexSeasons.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: `${t[s.season]} ${s.year}`, ...(absolute('') ? { url: absolute(`${s.year}/${SEASONS[s.season].slug}/`) } : {}) })) } }] };
    const homePage = { file: `${locale.path}index.html`, route: locale.path, html: wrap(indexContent(indexSeasons, href, t), { title: `${t.homeTitle} | Anime Calendar`, description: t.homeDescription, canonical: absolute(''), schema: indexSchema }, (indexSeasons.find(s => s.season !== 'unclassified')?.season || 'winter'), '') };
    if (locale.path) pages.push(homePage); else pages.unshift(homePage);
    pages.push({ file: `${locale.path}404.html`, html: wrap(`<main id="catalogo" class="wrap not-found error-page" tabindex="-1">
    <div class="error-scene">
        <img class="error-art" src="${asset('assets/brand/anime-404.webp')}" srcset="${asset('assets/brand/anime-404-420.webp')} 420w, ${asset('assets/brand/anime-404-840.webp')} 840w, ${asset('assets/brand/anime-404.webp')} 1672w" sizes="${locale.id === 'es' ? '(max-width: 720px) calc(100vw - 32px), min(1440px, calc(100vw - 80px))' : '(max-width: 640px) 86vw, 440px'}" width="1672" height="941" alt="" loading="eager" fetchpriority="high" data-fallback="${asset('assets/portada-no-disponible.svg')}">
        <div class="error-copy"><h1>${t.errorTitle}</h1><p>${t.errorBody}</p></div>
        <nav class="error-actions" aria-label="${t.errorActions}">
          <a class="error-home" href="${href('')}"><span>${t.backHome}</span></a>
          <a class="error-search" href="${href(`${defaultSeason.year}/${SEASONS[defaultSeason.season].slug}/?buscar=1`)}"><span>${t.search}</span></a>
        </nav>
    </div>
    </main>`, { title: `${t.errorTitle} | Anime Calendar`, description: t.errorDescription, noindex: true, schema: { '@context': 'https://schema.org', ...website } }, (defaultSeason.season === 'unclassified' ? 'winter' : defaultSeason.season), '404.html') });
  }
  const validGeneratedPath = name => posterPath.test(name) || /^(?:(?:en|pt-br)\/)?(?:(?:\d{4}\/(?:invierno|primavera|verano|otono|por-clasificar)\/(?:horarios\/)?)?index\.html|404\.html)$/.test(name);
  const manifestFile = `${out}.pages.json`;
  if (fs.existsSync(manifestFile) && fs.lstatSync(manifestFile).isSymbolicLink()) throw new Error('Manifest de páginas inválido.');
  const previous = fs.existsSync(manifestFile) ? readJSON(manifestFile) : [];
  if (!Array.isArray(previous) || previous.some(name => typeof name !== 'string' || !validGeneratedPath(name))) throw new Error('Manifest de páginas inválido; no se ha eliminado ningún archivo.');
  const generated = new Set([...pages.map(page => page.file), ...media]);
  const allowed = new Set([...publicFiles, ...generated, ...previous, 'sitemap.xml', 'robots.txt', '_headers']);
  // Bloquear una salida contaminada evita publicar documentos privados por accidente.
  if (fs.existsSync(out)) for (const relative of fs.readdirSync(out, { recursive: true })) {
    const name = relative.replaceAll(path.sep, '/'), stat = fs.lstatSync(path.join(out, relative));
    if (stat.isSymbolicLink() || (stat.isFile() ? !allowed.has(name) : ![...allowed].some(file => file.startsWith(`${name}/`)))) throw new Error(`Archivo o directorio ajeno en la salida pública: ${name}`);
  }
  for (const file of publicFiles) if (!fs.lstatSync(path.join(root, file)).isFile()) throw new Error(`Recurso público inválido: ${file}`);
  fs.mkdirSync(out, { recursive: true });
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
    console.log(JSON.stringify(build({ config, out: get('--out') ? path.resolve(get('--out')) : path.join(ROOT, 'dist'), dataDir: get('--data-dir') ? path.resolve(get('--data-dir')) : path.join(ROOT, 'data/seasons'), preview: args.includes('--preview') || isPreviewEnvironment() }), null, 2));
  } catch (error) { console.error(`No se generó el sitio: ${error.message}`); process.exitCode = 1; }
}
