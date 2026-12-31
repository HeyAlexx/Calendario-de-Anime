import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build, ROOT, normalizeConfig, animeSchema, escapeHTML, isPreviewEnvironment } from '../scripts/build.mjs';
import { catalogPosters } from '../scripts/posters.mjs';

const winter = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/seasons/2027-invierno.json'), 'utf8'));
function fixture(t) {
  const temp = fs.realpathSync(os.tmpdir());
  const directory = fs.mkdtempSync(path.join(temp, 'anime-seo-'));
  t.after(() => {
    assert.equal(path.dirname(fs.realpathSync(directory)), temp);
    assert(path.basename(directory).startsWith('anime-seo-'));
    fs.rmSync(directory, { recursive: true });
  });
  const dataDir = path.join(directory, 'data'); fs.mkdirSync(dataDir);
  fs.writeFileSync(path.join(dataDir, 'winter.json'), JSON.stringify(winter));
  return { directory, dataDir, out: path.join(directory, 'site') };
}

test('Las sinopsis disponibles y metadatos están en HTML, no dependen de JavaScript', t => {
  const f = fixture(t); const result = build({ dataDir: f.dataDir, out: f.out, config: {SITE_URL:'', BASE_PATH:''} });
  assert.equal(result.entries, winter.entries.length);
  const expected = ['', 'en/', 'pt-br/'].flatMap(prefix => ['index.html', '2027/invierno/index.html', '2027/invierno/horarios/index.html', '404.html'].map(file => prefix + file));
  assert.deepEqual(result.pages.toSorted(), expected.toSorted());
  const html = fs.readFileSync(path.join(f.out, '2027/invierno/index.html'), 'utf8');
  assert.equal((html.match(/class="anime"/g) || []).length, winter.entries.length);
  for (const a of winter.entries) { assert(html.includes(escapeHTML(a.title))); if (a.synopsis) assert(html.includes(escapeHTML(a.synopsis))); }
  assert(!html.includes('synopsis is-collapsed')); assert(html.includes('fetchpriority="high"'));
  assert.equal((html.match(/loading="eager"/g) || []).length, 1);
  const home = fs.readFileSync(path.join(f.out, 'index.html'), 'utf8');
  assert(!home.includes('class="anime"')); assert(home.includes('href="/2027/invierno/"'));
  assert(!html.includes('rel="canonical"')); assert(!fs.readFileSync(path.join(f.out, 'sitemap.xml'), 'utf8').includes('<loc>'));
});

test('BASE_PATH y SITE_URL generan recursos, canonicals y sitemap coherentes', t => {
  const f = fixture(t); build({ dataDir: f.dataDir, out: f.out, config: { SITE_URL: 'https://example.test', BASE_PATH: '/Calendario-de-Anime/' } });
  const html = fs.readFileSync(path.join(f.out, '2027/invierno/index.html'), 'utf8');
  assert(html.includes('src="/Calendario-de-Anime/script.js"'));
  assert(html.includes('href="https://example.test/Calendario-de-Anime/2027/invierno/"'));
  assert(html.includes('content="https://example.test/Calendario-de-Anime/assets/brand/social-preview.jpg"'));
  assert(html.includes('href="/Calendario-de-Anime/" aria-label="Anime Calendar by Code Alex, Inicio"'));
  assert(html.includes('/Calendario-de-Anime/assets/brand/logo-header-960.webp 960w'));
  assert(html.includes('/Calendario-de-Anime/assets/brand/apple-touch-icon.png'));
  assert.equal((html.split("<template data-week=")[0].match(/class="week-hero-slide/g) || []).length, 6);
  assert(html.includes('href="/Calendario-de-Anime/2027/invierno/horarios/">Ver Horario Semanal'));
  assert(html.includes('data-src="/Calendario-de-Anime/assets/weekly/spirit-circle-724.webp"'));
  assert(html.includes('src="/Calendario-de-Anime/assets/weekly/winter-2027-carousel.js?v=3" defer'));
  const englishWinter = fs.readFileSync(path.join(f.out, 'en/2027/invierno/index.html'), 'utf8');
  const portugueseWinter = fs.readFileSync(path.join(f.out, 'pt-br/2027/invierno/index.html'), 'utf8');
  for (const version of [html, englishWinter, portugueseWinter]) {
    assert.equal((version.match(/class="week-hero-slide/g) || []).length, 19);
    assert.equal((version.match(/<template data-week=/g) || []).length, 4);
    assert(version.includes('data-week="2027-01-03" data-activates-at="2027-01-02T00:00:00-06:00"'));
    assert(version.includes('data-week="2027-01-24" data-activates-at="2027-01-23T00:00:00-06:00"'));
    assert(!version.includes('data-week-preview'));
    assert(!version.includes('{{WEEKLY_'));
  }
  assert.match(englishWinter, /<h1>Premieres This Week<\/h1>/);
  assert.match(englishWinter, /Sunday, December 27/);
  assert.match(englishWinter, /Fuuta can see ghosts/);
  assert(englishWinter.includes('href="/Calendario-de-Anime/en/2027/invierno/horarios/">View Weekly Schedule'));
  assert.match(portugueseWinter, /<h1>Estreias da semana<\/h1>/);
  assert.match(portugueseWinter, /Domingo, 27 de dezembro/);
  assert.match(portugueseWinter, /Fuuta consegue ver fantasmas/);
  assert(portugueseWinter.includes('href="/Calendario-de-Anime/pt-br/2027/invierno/horarios/">Ver calendário semanal'));
  assert(!html.includes('{{BASE_PATH}}'));
  const notFound = fs.readFileSync(path.join(f.out, '404.html'), 'utf8');
  assert(notFound.includes('content="https://example.test/Calendario-de-Anime/assets/brand/social-preview.jpg"'));
  assert(!notFound.includes('rel="canonical"'));
  const sitemap = fs.readFileSync(path.join(f.out, 'sitemap.xml'), 'utf8');
  assert.equal((sitemap.match(/<loc>/g) || []).length, 9); assert(!sitemap.includes('404'));
  assert(sitemap.includes(`<lastmod>${winter.lastModified}</lastmod>`));
});

test('Añadir datos crea la temporada; retirar datos elimina solo su HTML generado', t => {
  const f = fixture(t); const next = structuredClone(winter); next.year = 2028;
  const added = path.join(f.dataDir, 'next.json'); fs.writeFileSync(added, JSON.stringify(next));
  assert.equal(build({ dataDir: f.dataDir, out: f.out }).seasons, 2);
  assert(fs.existsSync(path.join(f.out, '2028/invierno/index.html')));
  assert(fs.readFileSync(path.join(f.out, '2028/invierno/index.html'), 'utf8').includes('dataset.pageLoading'));
  fs.unlinkSync(added); build({ dataDir: f.dataDir, out: f.out });
  assert(!fs.existsSync(path.join(f.out, '2028/invierno/index.html')));
  assert.doesNotThrow(() => build({ dataDir: f.dataDir, out: f.out }));
});

test('Datos inválidos y manifest externo fallan sin borrar archivos ajenos', t => {
  const f = fixture(t); const bad = structuredClone(winter); bad.entries.push(bad.entries[0]);
  fs.writeFileSync(path.join(f.dataDir, 'winter.json'), JSON.stringify(bad));
  assert.throws(() => build({ dataDir: f.dataDir, out: f.out }), /duplicado/);
  fs.writeFileSync(path.join(f.dataDir, 'winter.json'), JSON.stringify(winter));
  fs.writeFileSync(`${f.out}.pages.json`, '["../../ajeno.txt"]');
  assert.throws(() => build({ dataDir: f.dataDir, out: f.out }), /Manifest/);
  assert(!fs.existsSync(path.join(f.out, 'index.html')));
  assert.throws(() => normalizeConfig({ SITE_URL: 'https://user:password@example.test' }));
  assert.throws(() => normalizeConfig({ BASE_PATH: '/../privado' }));
});

test('HTML y JSON-LD escapan contenido sin permitir cerrar el script', t => {
  const f = fixture(t); const data = structuredClone(winter); data.entries[0].title = '</script><img src=x onerror=alert(1)>';
  fs.writeFileSync(path.join(f.dataDir, 'winter.json'), JSON.stringify(data)); build({ dataDir: f.dataDir, out: f.out });
  const html = fs.readFileSync(path.join(f.out, '2027/invierno/index.html'), 'utf8');
  assert(html.includes('&lt;/script&gt;')); assert(!html.includes('</script><img src=x'));
  const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(() => JSON.parse(json)); assert(json.includes('\\u003c/script>'));
});

test('TVSeason no confunde invierno con una secuela ni atribuye una premisa general', () => {
  const general = { ...winter.entries[0], edition: '2', synopsisScope: 'serie' };
  const schema = animeSchema(general, ''); assert.equal(schema['@type'], 'TVSeason'); assert.equal(schema.seasonNumber, 2); assert.equal(schema.description, undefined);
  const specific = animeSchema({ ...general, synopsisScope: 'entrega' }, ''); assert.equal(specific.description, general.synopsis);
  assert.equal(animeSchema(winter.entries[0], '')['@type'], 'TVSeries');
  const movie = animeSchema({ ...general, format: 'MOVIE' }, ''); assert.equal(movie['@type'], 'Movie'); assert.equal(movie.description, undefined);
  assert.equal(schema.aggregateRating, undefined); assert.equal(schema.datePublished, undefined);
});

test('Una generación repetida produce el mismo HTML', t => {
  const f = fixture(t); build({ dataDir: f.dataDir, out: f.out });
  const first = fs.readFileSync(path.join(f.out, '2027/invierno/index.html'), 'utf8');
  build({ dataDir: f.dataDir, out: f.out }); assert.equal(fs.readFileSync(path.join(f.out, '2027/invierno/index.html'), 'utf8'), first);
});

test('La salida pública excluye fuentes y contextos; bloquea archivos ajenos', t => {
  const f = fixture(t); build({dataDir:f.dataDir, out:f.out});
  for (const name of ['CONTEXTO.md', 'DESIGN.md', 'README.md', 'data', 'tests', 'scripts', 'originales', '.git', '.nojekyll']) assert(!fs.existsSync(path.join(f.out, name)), name);
  assert(fs.existsSync(path.join(f.out, 'assets/brand/favicon.ico')));
  assert(fs.existsSync(path.join(f.out, '_headers')));
  fs.writeFileSync(path.join(f.out, 'CONTEXTO.md'), 'privado');
  assert.throws(() => build({dataDir:f.dataDir, out:f.out}), /ajeno/);
  assert.throws(() => build({out:ROOT}), /separado/);
});

test('Previews usan noindex sin publicar sitemap, conservando canonical de producción', t => {
  const f = fixture(t); build({dataDir:f.dataDir,out:f.out,preview:true});
  for(const page of ['index.html','2027/invierno/index.html','2027/invierno/horarios/index.html','404.html']) assert(fs.readFileSync(path.join(f.out,page),'utf8').includes('content="noindex, follow"'));
  const html=fs.readFileSync(path.join(f.out,'2027/invierno/index.html'),'utf8');
  assert(html.includes('href="https://anime.codealex.com/2027/invierno/"'));
  assert(!fs.readFileSync(path.join(f.out,'sitemap.xml'),'utf8').includes('<loc>'));
  assert(!fs.readFileSync(path.join(f.out,'robots.txt'),'utf8').includes('Sitemap:'));
  assert(fs.readFileSync(path.join(f.out,'_headers'),'utf8').startsWith('/*\n  X-Robots-Tag: noindex, nofollow'));
  assert.equal(isPreviewEnvironment({CF_PAGES:'1',CF_PAGES_BRANCH:'main'}),false);
  assert.equal(isPreviewEnvironment({CF_PAGES:'1',CF_PAGES_BRANCH:'feature'}),true);
  assert.equal(isPreviewEnvironment({CF_PAGES:'1'}),true);
  assert.equal(isPreviewEnvironment({}),false);
});

test('Horarios agrupa los 68 títulos y enlaza cada ficha', t => {
  const f = fixture(t); build({ dataDir: f.dataDir, out: f.out });
  const catalog = fs.readFileSync(path.join(f.out, '2027/invierno/index.html'), 'utf8');
  const schedule = fs.readFileSync(path.join(f.out, '2027/invierno/horarios/index.html'), 'utf8');
  assert(catalog.includes('href="/2027/invierno/horarios/"'));
  for (const entry of winter.entries) assert(schedule.includes(`href="/2027/invierno/#anime-${entry.sourceOrder}"`));
  assert.equal((schedule.match(/id="dia-[1-7]"/g) || []).length, 7);
  assert(schedule.includes('datetime="2026-12-27"'));
  assert(!schedule.includes('datetime="2027-01-16"'));
  const thursday = schedule.split('id="dia-4"')[1].split('</section>')[0];
  assert.match(thursday, /#anime-128[\s\S]*?datetime="2026-12-31"/);
  assert(!schedule.includes('Fuera de la ventana de invierno'));
  const tuesday = schedule.split('id="dia-2"')[1].split('</section>')[0];
  const sunday = schedule.split('id="dia-7"')[1].split('</section>')[0];
  assert.match(tuesday, /#anime-67">[^<]+<\/a><time datetime="2027-01-05">[^<]+<\/time><\/div><a class="schedule-broadcast"[^>]*>TOKYO MX · 25:00 JST<\/a>/);
  assert(!sunday.includes('#anime-67"'));
  assert(schedule.includes('Horario Semanal'));
  assert.doesNotMatch(schedule, /Fechas estimadas|schedule-slot/);
});

test('Temporada en preparación muestra su estado y rechaza meses ajenos', t => {
  const f = fixture(t);
  const file = path.join(f.dataDir, 'summer.json');
  const summer = { year: 2027, season: 'summer', collecting: true, entries: [] };
  fs.writeFileSync(file, JSON.stringify(summer));
  build({ dataDir: f.dataDir, out: f.out });
  const output = path.join(f.out, '2027/verano/index.html');
  const empty = fs.readFileSync(output, 'utf8');
  assert(empty.includes('Recopilando Datos'));
  assert(empty.includes('noindex, follow'));
  assert(!fs.readFileSync(path.join(f.out, 'sitemap.xml'), 'utf8').includes('/2027/verano/'));
  summer.entries.push({ title: 'Anime de prueba', format: 'TV', sourceOrder: 1, releaseMonth: 7, releaseDate: 'Julio de 2027', releaseSource: 'https://example.test/announcement' });
  fs.writeFileSync(file, JSON.stringify(summer));
  build({ dataDir: f.dataDir, out: f.out });
  assert(fs.readFileSync(output, 'utf8').includes('Anuncio oficial'));
  assert(fs.readFileSync(path.join(f.out, 'sitemap.xml'), 'utf8').includes('/2027/verano/'));
  summer.entries[0].releaseMonth = 10;
  fs.writeFileSync(file, JSON.stringify(summer));
  assert.throws(() => build({ dataDir: f.dataDir, out: f.out }), /Mes fuera de la temporada/);
});

test('Cada tarjeta enlaza a su horario y solo se indexan horarios con fecha exacta', t => {
  const f = fixture(t);
  const releaseSource = 'https://example.test/announcement';
  const spring = { year: 2027, season: 'spring', entries: [
    { title: 'Estreno de viernes', format: 'TV', sourceOrder: 1, releaseMonth: 4, releaseDate: '2 de abril de 2027', releaseSource },
    { title: 'Estreno sin día', format: 'TV', sourceOrder: 2, releaseMonth: 5, releaseDate: 'Mayo de 2027', releaseSource }
  ] };
  const summer = { year: 2027, season: 'summer', entries: [
    { title: 'Estreno de verano sin día', format: 'TV', sourceOrder: 1, releaseMonth: 7, releaseDate: 'Julio de 2027', releaseSource }
  ] };
  for (const data of [spring, summer]) fs.writeFileSync(path.join(f.dataDir, `${data.season}.json`), JSON.stringify(data));
  build({ dataDir: f.dataDir, out: f.out, config: {SITE_URL: 'https://example.test', BASE_PATH: ''} });
  const html = file => fs.readFileSync(path.join(f.out, file), 'utf8');
  const home = html('index.html');
  assert.match(home, /Horario semanal de Invierno 2027[\s\S]*Horario semanal de Primavera 2027[\s\S]*Horario semanal de Verano 2027/);
  const springSchedule = html('2027/primavera/horarios/index.html');
  assert.match(springSchedule.split('id="dia-5"')[1].split('</section>')[0], /#anime-1[\s\S]*datetime="2027-04-02"/);
  assert.match(springSchedule, /id="sin-fecha"[\s\S]*#anime-2/);
  const summerSchedule = html('2027/verano/horarios/index.html');
  assert.match(summerSchedule, /noindex, follow/);
  assert.match(summerSchedule, /Recopilando datos/);
  assert.match(summerSchedule, /#anime-1/);
  assert.doesNotMatch(summerSchedule, /id="dia-1"/);
  const sitemap = html('sitemap.xml');
  assert.match(sitemap, /\/2027\/primavera\/horarios\//);
  assert.doesNotMatch(sitemap, /\/2027\/verano\/horarios\//);
});

test('Las variantes lingüísticas enlazan la misma página y conservan los estudios', t => {
  const f = fixture(t);
  build({ dataDir: f.dataDir, out: f.out, config: { SITE_URL: 'https://example.test', BASE_PATH: '/catalogo' } });
  const html = file => fs.readFileSync(path.join(f.out, file), 'utf8');
  const english = html('en/2027/invierno/index.html');
  const portuguese = html('pt-br/2027/invierno/index.html');
  assert.match(english, /<html lang="en">/);
  assert.match(portuguese, /<html lang="pt-BR">/);
  assert.match(english, /Winter 2027/);
  assert.match(portuguese, /Inverno 2027/);
  assert.match(english, /Fuuta Okeya can see ghosts/);
  assert.match(portuguese, /Fuuta Okeya consegue ver fantasmas/);
  assert.match(portuguese, /<p class="studio">NAGOMI x EOTA<\/p>/);
  assert.match(english, /href="\/catalogo\/pt-br\/2027\/invierno\/" lang="pt-BR"/);
  assert.match(english, /hreflang="x-default" href="https:\/\/example.test\/catalogo\/2027\/invierno\/"/);
  assert.match(portuguese, /rel="canonical" href="https:\/\/example.test\/catalogo\/pt-br\/2027\/invierno\/"/);
  assert.match(portuguese, /property="og:locale:alternate" content="en_US"/);
  assert.doesNotMatch(portuguese, /property="og:locale:alternate" content="pt_BR"/);
  assert.match(html('pt-br/2027/invierno/horarios/index.html'), /Calendário semanal[\s\S]*Segunda-feira/);
  assert.match(html('sitemap.xml'), /\/catalogo\/pt-br\/2027\/invierno\/horarios\//);
  const siteBase = 'https://example.test/catalogo/';
  const routes = [...html('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
  assert.equal(new Set(routes).size, routes.length);
  for (const url of routes) {
    const page = html(url.slice(siteBase.length) + 'index.html');
    assert(page.includes(`rel="canonical" href="${url}"`));
    assert.doesNotMatch(page, /name="robots" content="noindex/);
    const equivalents = [...page.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)];
    assert.deepEqual(equivalents.map(match => match[1]), ['es', 'en', 'pt-BR', 'x-default']);
    assert(equivalents.some(match => match[2] === url));
    assert(equivalents.every(match => routes.includes(match[2])));
  }
});

test('Los estrenos del 21 de diciembre aparecen una vez en su temporada y en el horario correcto', t => {
  const f = fixture(t);
  for (const file of ['2026-otono.json', '2027-primavera.json', '2027-verano.json', '2027-otono.json']) {
    fs.copyFileSync(path.join(ROOT, 'data/seasons', file), path.join(f.dataDir, file));
  }
  const result = build({ dataDir: f.dataDir, out: f.out, preview: true });
  const html = file => fs.readFileSync(path.join(f.out, file), 'utf8');
  const friday = (file, id, date) => {
    const section = html(file).split('id="dia-5"')[1].split('</section>')[0];
    assert(section.includes('#anime-' + id) && section.includes('datetime="' + date + '"'));
  };
  assert.equal(result.entries, 169);
  assert.equal(result.seasons, 5);
  assert.equal([...html('2027/primavera/index.html').matchAll(/id="anime-9"/g)].length, 1);
  assert.match(html('en/2026/otono/index.html'), /The Apothecary Diaries: The Late Lady’s Treasure/);
  assert.match(html('pt-br/2026/otono/index.html'), /O Tesouro da Falecida Dama/);
  friday('2026/otono/horarios/index.html', 1, '2026-12-11');
  friday('2027/primavera/horarios/index.html', 9, '2027-04-02');
  assert.match(html('2027/verano/horarios/index.html'), /id="sin-fecha"[\s\S]*#anime-14/);
  assert.match(html('2027/otono/horarios/index.html'), /id="sin-fecha"[\s\S]*#anime-4/);
  assert.doesNotMatch(html('sitemap.xml'), /<loc>/);
});

test('Por clasificar: página anual, 73 fichas, tres idiomas, sin horario y sin fecha inventada', t => {
  const f = fixture(t);
  const file = '2027-por-clasificar.json';
  const pending = JSON.parse(fs.readFileSync(path.join(ROOT,'data/seasons',file),'utf8'));
  assert.equal(pending.entries.length, 73);
  assert(pending.entries.every(a => a.releaseDate.startsWith('2027') && !a.releaseMonth && a.releaseSource));
  fs.copyFileSync(path.join(ROOT, 'data/seasons', file), path.join(f.dataDir, file));
  const result = build({ dataDir:f.dataDir, out:f.out, preview:true });
  for (const [prefix, headline, panel, thirdTitle] of [
    ['', 'Estrenos de Invierno 2027', 'Confirmando', 'Gachiakuta · T2'],
    ['en/', 'Winter 2027 Anime Premieres', 'Confirming', 'Gachiakuta · S2'],
    ['pt-br/', 'Estreias do Inverno 2027', 'Confirmando', 'Gachiakuta · T2']
  ]) {
    const home = fs.readFileSync(path.join(f.out,prefix+'index.html'),'utf8');
    const content = fs.readFileSync(path.join(f.out,prefix+'2027/por-clasificar/index.html'),'utf8');
    assert(home.includes(`<h1>${headline}</h1>`));
    assert(home.includes(`id="unclassified-2027">${panel}<span class="confirming-dots"`));
    assert(home.includes(`class="home-secondary" href="/${prefix}2027/invierno/horarios/"`));
    assert.match(home, /class="confirming-preview"[\s\S]*Alya[\s\S]*mushoku-tensei-t3\.webp[\s\S]*gachiakuta-t2-anuncio\.webp/);
    assert(home.includes(`<span>${thirdTitle}</span>`));
    assert(home.includes('class="unclassified-panel"'));
    assert(home.includes('href="/'+prefix+'2027/por-clasificar/"'));
    assert.equal((content.match(/class="anime"/g)||[]).length,73);
    assert(!content.includes('/por-clasificar/horarios/'));
    assert(!fs.existsSync(path.join(f.out,prefix+'2027/por-clasificar/horarios/index.html')));
  }
  assert(!result.pages.some(x => x.includes('por-clasificar/horarios')));
  assert.doesNotThrow(() => build({ dataDir:f.dataDir,out:f.out,preview:true }));
  pending.entries[0].releaseMonth=4;
  fs.writeFileSync(path.join(f.dataDir,file),JSON.stringify(pending));
  assert.throws(() => build({ dataDir:f.dataDir,out:f.out }),/por clasificar inválida/);
});

test('Las portadas locales comparten candidatos con la precarga y se retiran si dejan de usarse', t => {
  const f = fixture(t);
  const config = { SITE_URL: 'https://example.test', BASE_PATH: '/catalogo' };
  const data = { ...winter, entries: winter.entries.filter(anime => anime.format === 'TV') };
  const candidates = catalogPosters(ROOT, new Set(data.entries.map(anime => anime.imageUrl).filter(Boolean)));
  const first = data.entries.find(anime => candidates.get(anime.imageUrl)?.length === 2);
  assert(first, 'El catálogo necesita al menos una portada en dos tamaños');
  data.entries = [first];
  const input = path.join(f.dataDir, 'winter.json');
  fs.writeFileSync(input, JSON.stringify(data));
  build({ dataDir: f.dataDir, out: f.out, config });
  const page = path.join(f.out, '2027/invierno/index.html');
  const html = fs.readFileSync(page, 'utf8');
  const variants = candidates.get(first.imageUrl);
  const srcset = variants.map(({ route, width }) => `/catalogo/${route} ${width}w`).join(', ');
  assert(html.includes(`imagesrcset="${srcset}"`));
  assert(html.includes(`srcset="${srcset}"`));
  for (const { route } of variants) assert(fs.existsSync(path.join(f.out, route)));
  assert(html.includes(`"image":"https://example.test/catalogo/${variants.at(-1).route}"`));
  data.entries[0] = { ...first, imageUrl: 'https://example.test/new-poster.webp' };
  fs.writeFileSync(input, JSON.stringify(data));
  build({ dataDir: f.dataDir, out: f.out, config });
  assert(fs.readFileSync(page,'utf8').includes('src="https://example.test/new-poster.webp"'));
  for (const { route } of variants) assert(!fs.existsSync(path.join(f.out, route)));
});
