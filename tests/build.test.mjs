import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build, ROOT, normalizeConfig, animeSchema, escapeHTML, isPreviewEnvironment } from '../scripts/build.mjs';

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

test('Las 68 sinopsis completas y metadatos están en HTML, no dependen de JavaScript', t => {
  const f = fixture(t); const result = build({ dataDir: f.dataDir, out: f.out, config: {SITE_URL:'', BASE_PATH:''} });
  assert.equal(result.entries, 68); assert.deepEqual(result.pages, ['index.html', '2027/invierno/index.html', '2027/invierno/horarios/index.html', '404.html']);
  const html = fs.readFileSync(path.join(f.out, '2027/invierno/index.html'), 'utf8');
  assert.equal((html.match(/class="anime"/g) || []).length, 68);
  for (const a of winter.entries) { assert(html.includes(escapeHTML(a.title))); assert(html.includes(escapeHTML(a.synopsis))); }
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
  assert(html.includes('href="/Calendario-de-Anime/" aria-label="Anime Calendar by Code Alex, inicio"'));
  assert(html.includes('/Calendario-de-Anime/assets/brand/logo-header-960.webp 960w'));
  assert(html.includes('/Calendario-de-Anime/assets/brand/apple-touch-icon.png'));
  assert(!html.includes('{{BASE_PATH}}'));
  const notFound = fs.readFileSync(path.join(f.out, '404.html'), 'utf8');
  assert(notFound.includes('content="https://example.test/Calendario-de-Anime/assets/brand/social-preview.jpg"'));
  assert(!notFound.includes('rel="canonical"'));
  const sitemap = fs.readFileSync(path.join(f.out, 'sitemap.xml'), 'utf8');
  assert.equal((sitemap.match(/<loc>/g) || []).length, 3); assert(!sitemap.includes('404'));
  assert(sitemap.includes('<lastmod>2026-12-18</lastmod>'));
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
  assert(schedule.includes('Horario Semanal'));
  assert.doesNotMatch(schedule, /Fechas estimadas|schedule-slot/);
});
