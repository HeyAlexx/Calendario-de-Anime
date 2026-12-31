import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ROOT, loadSeasons, build } from '../scripts/build.mjs';
import { seed } from '../scripts/seed-d1.mjs';
import { readAll, readSeason, summaries, sitemap } from '../scripts/d1-catalog.mjs';
import { prepareEdge } from '../scripts/prepare-edge.mjs';
import { createHandler, routeFromPath } from '../scripts/edge-handler.mjs';
import {prepareSnapshot,publishSnapshot,statements} from '../scripts/snapshot-d1.mjs';
import { renderPages } from '../scripts/renderer.mjs';
import os from 'node:os';

function dbFixture() {
  const sqlite=new DatabaseSync(':memory:');
  sqlite.exec(fs.readFileSync(path.join(ROOT,'db/migrations/0001_catalog.sql'),'utf8'));
  const snapshot=seed();sqlite.exec(snapshot.sql);sqlite.exec(fs.readFileSync(path.join(ROOT,'db/migrations/0002_track_lastmodified.sql'),'utf8'));sqlite.exec(fs.readFileSync(path.join(ROOT,'db/migrations/0003_materialized.sql'),'utf8'));
  const db={prepare(sql){return{bind(...params){return{async all(){return{success:true,results:sqlite.prepare(sql).all(...params)}}}}}}};
  return {sqlite,db,snapshot};
}
test('D1 schema and migration preserve every source record and translation, without overwrite',async()=>{
  const {sqlite,db,snapshot}=dbFixture();
  const fromFiles=loadSeasons(path.join(ROOT,'data/seasons'));
  const translations=JSON.parse(fs.readFileSync(path.join(ROOT,'data/localization.json'),'utf8'));
  assert.deepEqual(snapshot.counts,{seasons:6,entries:242,translations:75});
  const all=await readAll(db);
  assert.deepEqual(all.seasons,fromFiles);
  // readAll uses null-prototype maps to prevent key injection.
  assert.deepEqual(JSON.parse(JSON.stringify(all.translations)),translations);
  assert.throws(()=>sqlite.exec("INSERT INTO seasons VALUES (2027,'bad','{}')"));
  sqlite.exec("UPDATE entries SET payload_json=json_set(payload_json,'$.title','Manual edit') WHERE entry_id='2027-winter-61'");
  sqlite.exec(snapshot.sql);
  assert.equal(sqlite.prepare("SELECT json_extract(payload_json,'$.title') AS title FROM entries WHERE entry_id='2027-winter-61'").get().title,'Manual edit');
  sqlite.close();
});
test('D1 Pages route HTML is exactly equal to source static build; no JS-dependent SEO',async t=>{
  const {db,sqlite}=dbFixture();t.after(()=>sqlite.close());
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'anime-d1-test-'));
  t.after(()=>{assert(path.basename(tmp).startsWith('anime-d1-test-'));fs.rmSync(tmp,{recursive:true})});
  const result=build({out:tmp});
  const previewOut=fs.mkdtempSync(path.join(os.tmpdir(),'anime-d1-test-'));t.after(()=>fs.rmSync(previewOut,{recursive:true}));
  build({out:previewOut,preview:true});
  const runtime=prepareEdge({out:tmp,preview:false});
  await publishSnapshot(db,await prepareSnapshot(db,runtime));
  const handler=createHandler(runtime);
  for (const file of result.pages){
    const route='/'+file.replace(/index\.html$/,'');
    const res=await handler({request:new Request(runtime.config.SITE_URL+route),env:{ANIME_D1_ENABLED:'1',ANIME_DB:db},next:()=>new Response('static fallback',418),waitUntil:()=>{}});
    assert.equal(res.status,file.endsWith('404.html')?404:200,route);
    assert.equal(await res.text(),fs.readFileSync(path.join(tmp,file),'utf8'),route);
    const preview=await handler({request:new Request('https://preview.pages.dev'+route),env:{ANIME_D1_ENABLED:'1',ANIME_DB:db},next:()=>new Response('static fallback',418)});
    assert.equal(preview.status,file.endsWith('404.html')?404:200,route);
    assert.equal(await preview.text(),fs.readFileSync(path.join(previewOut,file),'utf8'),route);
  }
  const sm=await handler({request:new Request(runtime.config.SITE_URL+'/sitemap.xml'),env:{ANIME_D1_ENABLED:'1',ANIME_DB:db},next:()=>new Response('fallback',{status:418})});
  assert.equal(await sm.text(),fs.readFileSync(path.join(tmp,'sitemap.xml'),'utf8'));
  const psm=await handler({request:new Request('https://preview.pages.dev/sitemap.xml'),env:{ANIME_D1_ENABLED:'1',ANIME_DB:db}});
  assert.equal(await psm.text(),fs.readFileSync(path.join(previewOut,'sitemap.xml'),'utf8'));
});
test('Only the initial public homepages and approved spring covers use Pages until D1 publishes again',async t=>{
  const {db,sqlite}=dbFixture();t.after(()=>sqlite.close());
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'anime-d1-test-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true}));
  build({out:tmp});
  const runtime=prepareEdge({out:tmp,preview:false});
  const handler=createHandler(runtime);
  const call=(route,host=runtime.config.SITE_URL)=>handler({
    request:new Request(host+route),env:{ANIME_D1_ENABLED:'1',ANIME_DB:db},
    next:()=>new Response('Pages')
  });
  await publishSnapshot(db,await prepareSnapshot(db,runtime,{generation:'prod-initial-320ea38-v1'}));
  for(const route of ['/','/en/','/pt-br/']) assert.equal(await (await call(route)).text(),'Pages');
  for(const prefix of ['', '/en', '/pt-br']) {
    for(const route of ['/2027/primavera/','/2027/primavera/horarios/']) {
      assert.equal(await (await call(prefix+route)).text(),'Pages');
      assert.equal((await call(prefix+route,'https://preview.pages.dev')).headers.get('X-Robots-Tag'),'noindex, nofollow');
    }
  }
  assert.match(await (await call('/2027/invierno/')).text(),/<!doctype html>/i);
  assert.equal((await call('/','https://preview.pages.dev')).headers.get('X-Robots-Tag'),'noindex, nofollow');
  await publishSnapshot(db,await prepareSnapshot(db,runtime));
  assert.match(await (await call('/')).text(),/home-splash/);
  for(const prefix of ['', '/en', '/pt-br']) for(const route of ['/2027/primavera/','/2027/primavera/horarios/']) assert.match(await (await call(prefix+route)).text(),/<!doctype html>/i);
});
test('Route update, move, activation, preview, error and method controls',async t=>{
  const {db,sqlite}=dbFixture();t.after(()=>sqlite.close());
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'anime-d1-test-'));
  t.after(()=>{assert(path.basename(tmp).startsWith('anime-d1-test-'));fs.rmSync(tmp,{recursive:true})});
  const runtime=prepareEdge({out:tmp,preview:false});
  await publishSnapshot(db,await prepareSnapshot(db,runtime));
  const handler=createHandler(runtime);
  const call=(path,{method='GET',host=runtime.config.SITE_URL,env={ANIME_D1_ENABLED:'1',ANIME_DB:db}}={}) =>
    handler({request:new Request(host+path,{method}),env,next:()=>new Response('fallback',{status:418}),waitUntil:()=>{}});
  assert.equal((await call('/',{env:{}})).status,418);
  assert.equal((await call('/',{env:{ANIME_D1_ENABLED:'1'}})).status,503);
  assert.equal((await call('/',{method:'POST'})).status,405);
  assert.equal((await call('/assets/brand/favicon.ico')).status,418);
  assert.equal((await call('/2027/invierno')).headers.get('Location'),'/2027/invierno/');
  assert.equal((await call('/2027/por-clasificar/horarios/')).status,404);
  assert.equal((await call('/2030/invierno/')).status,404);
  assert.equal((await call('/en/2027/invierno/',{host:'https://preview.pages.dev'})).headers.get('X-Robots-Tag'),'noindex, nofollow');
  const head=await call('/2027/invierno/',{method:'HEAD'});assert.equal(head.status,200);assert.equal(await head.text(),'');
  const bad="</script><img src=x onerror=alert(1)>";
  sqlite.prepare("UPDATE entries SET payload_json=json_set(payload_json,'$.title',?) WHERE entry_id='2027-winter-61'").run(bad);
  assert(!(await (await call('/2027/invierno/')).text()).includes('&lt;/script&gt;&lt;img'));
  await publishSnapshot(db,await prepareSnapshot(db,runtime));
  const html=await (await call('/2027/invierno/')).text();
  assert(html.includes('&lt;/script&gt;&lt;img'));assert(!html.includes(bad));
  const entry=sqlite.prepare("SELECT entry_id FROM entries WHERE year=2027 AND season='unclassified' ORDER BY position LIMIT 1").get().entry_id;
  sqlite.prepare("UPDATE entries SET season='summer',source_order=9999,position=9999,payload_json=json_set(payload_json,'$.sourceOrder',9999,'$.releaseMonth',7,'$.releaseDate','1 de julio') WHERE entry_id=?").run(entry);
  const summer=await readSeason(db,2027,'summer');assert.equal(summer.data.entries.length,17);
  assert.equal((await readSeason(db,2027,'unclassified')).data.entries.length,72);
  assert.equal(summer.data.lastModified,new Date().toISOString().slice(0,10));
  assert.equal((await readSeason(db,2027,'unclassified')).data.lastModified,summer.data.lastModified);
  assert(!(await (await call('/2027/verano/')).text()).includes('anime-9999'));
  await publishSnapshot(db,await prepareSnapshot(db,runtime));
  assert((await (await call('/2027/verano/')).text()).includes('anime-9999'));
  assert((await (await call('/')).text()).includes('17 estrenos'));
});
test('Published snapshot atomically changes ETag, never returns mixed revisions, previews are noindex',async t=>{
 const {db,sqlite}=dbFixture();t.after(()=>sqlite.close());
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'anime-d1-test-'));t.after(()=>fs.rmSync(tmp,{recursive:true}));
 const runtime=prepareEdge({out:tmp,preview:false});
 const handler=createHandler(runtime);
 const call=(url,headers={})=>handler({request:new Request(url,{headers}),env:{ANIME_D1_ENABLED:'1',ANIME_DB:db},next:()=>new Response('fallback')});
 const url=runtime.config.SITE_URL+'/2027/invierno/';
 assert.equal((await call(url)).status,503,'no partially staged generation served');
 const first=await publishSnapshot(db,await prepareSnapshot(db,runtime));
 const res=await call(url),etag=res.headers.get('ETag');assert(etag);assert.equal(res.headers.get('Cache-Control'),'no-cache, must-revalidate');
 assert.equal((await call(url,{'If-None-Match':etag})).status,304);
 const candidate=await prepareSnapshot(db,runtime);
 sqlite.exec("UPDATE entries SET payload_json=json_set(payload_json,'$.title','New editorial title') WHERE entry_id='2027-winter-61'");
 await assert.rejects(()=>publishSnapshot(db,candidate),/Catalog changed/);
 assert.equal((await call(url)).headers.get('ETag'),etag);
 // Source changes *after* staging: publication CAS must fail; ready candidate cannot overwrite prior generation.
 const next=await prepareSnapshot(db,runtime);
 const racing={prepare(sql){return{bind(...params){return{async all(){if(sql===statements.publish)sqlite.exec("UPDATE entries SET payload_json=json_set(payload_json,'$.title','Concurrent edit') WHERE entry_id='2027-winter-61'");return db.prepare(sql).bind(...params).all()}}}}}};
 await assert.rejects(()=>publishSnapshot(racing,next),/not published/);
 assert.equal((await call(url)).headers.get('ETag'),etag);
 assert.throws(()=>sqlite.prepare("UPDATE rendered_pages SET gzip_base64='wrong' WHERE generation_id=?").run(first.generation),/immutable/i);
 const second=await publishSnapshot(db,await prepareSnapshot(db,runtime));
 assert.notEqual(second.generation,first.generation);
 const updated=await call(url,{'If-None-Match':etag});assert.equal(updated.status,200);assert.notEqual(updated.headers.get('ETag'),etag);assert((await updated.text()).includes('Concurrent edit'));
 const preview=await call('https://preview.pages.dev/2027/invierno/');
 assert.equal(preview.headers.get('X-Robots-Tag'),'noindex, nofollow');assert((await preview.text()).includes('name="robots" content="noindex, follow"'));
 const previewSitemap=await call('https://preview.pages.dev/sitemap.xml');assert(!(await previewSitemap.text()).includes('<loc>'));
});
test('All materialized pages require only one indexed SELECT; 80 snapshot documents validated',async t=>{
 const {sqlite,db}=dbFixture();t.after(()=>sqlite.close());
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'anime-d1-test-'));t.after(()=>fs.rmSync(tmp,{recursive:true}));
 const runtime=prepareEdge({out:tmp,preview:false});
 const plan=await prepareSnapshot(db,runtime);assert.equal(plan.records.length,80);
 await publishSnapshot(db,plan);
 let queries=0;
 const counting={prepare(sql){queries++;return db.prepare(sql)}};
 const handler=createHandler(runtime);const res=await handler({request:new Request(runtime.config.SITE_URL+'/2027/invierno/'),env:{ANIME_D1_ENABLED:'1',ANIME_DB:counting},next:()=>new Response('fallback')});
 assert.equal(res.status,200);assert.equal(queries,1);assert((await res.text()).includes('Spirit Circle'));
});
