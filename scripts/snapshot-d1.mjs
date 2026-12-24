import { createHash, randomUUID } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { renderPages } from './renderer.mjs';
import { readAll,sitemap } from './d1-catalog.mjs';
export const statements = {
  state:'SELECT source_revision,published_generation,published_revision FROM catalog_state WHERE id=1',
  insertGeneration:'INSERT INTO render_generations(generation_id,source_revision,renderer_revision,expected_pages,status) VALUES (?,?,?,?,\'staging\')',
  insertPage:'INSERT INTO rendered_pages(generation_id,audience,route,status,content_type,sha256,gzip_base64) VALUES (?,?,?,?,?,?,?)',
  pages:'SELECT audience,route,status,content_type,sha256,gzip_base64 FROM rendered_pages WHERE generation_id=? ORDER BY audience,route',
  ready:"UPDATE render_generations SET status='ready' WHERE generation_id=? AND status='staging'",
  publish:"UPDATE catalog_state SET published_generation=?,published_revision=? WHERE id=1 AND source_revision=? AND coalesce(published_generation,'')=? AND EXISTS(SELECT 1 FROM render_generations WHERE generation_id=? AND source_revision=? AND status='ready')"
};
async function query(db,sql,params=[]){
  const r=await db.prepare(sql).bind(...params).all();if(!r.success||!Array.isArray(r.results))throw Error('Snapshot database operation failed');
  return r.results;
}
const state=async db=>{const s=(await query(db,statements.state))[0];if(!s||!Number.isSafeInteger(s.source_revision))throw Error('Snapshot schema not initialized');return s};
const hash=value=>createHash('sha256').update(value).digest('hex');
function record(audience,route,status,content_type,content){
  const b=Buffer.from(content,'utf8'), compressed=gzipSync(b,{level:9}).toString('base64');
  if(compressed.length>1500000)throw Error('Page exceeds conservative D1 size limit: '+route);
  return {audience,route,status,content_type,sha256:hash(b),gzip_base64:compressed};
}
export async function prepareSnapshot(db,runtime,{generation=randomUUID()}={}){
  const initial=await state(db);const {seasons,translations}=await readAll(db);const end=await state(db);
  if(end.source_revision!==initial.source_revision||end.published_generation!==initial.published_generation)throw Error('Catalog changed during read; retry');
  if(!runtime.revision||!runtime.config.SITE_URL||runtime.config.BASE_PATH)throw Error('Invalid runtime snapshot configuration');
  const records=[];
  for(const audience of ['public','preview']){
    const preview=audience==='preview';
    const pages=renderPages({...runtime,seasons,translations,posters:new Map(runtime.posters),preview});
    for(const page of pages){
      const route='/'+page.file.replace(/index\.html$/,'');
      if(!/^\/(?:(?:en|pt-br)\/)?(?:(?:\d{4}\/(?:invierno|primavera|verano|otono|por-clasificar)\/(?:horarios\/)?)|404\.html)?$/.test(route))throw Error('Unexpected snapshot route: '+route);
      records.push(record(audience,route,page.file.endsWith('404.html')?404:200,'text/html; charset=utf-8',page.html));
    }
    records.push(record(audience,'/sitemap.xml',200,'application/xml; charset=utf-8',sitemap(seasons,runtime.config.SITE_URL,preview)));
  }
  const keys=new Set(records.map(r=>r.audience+'\0'+r.route));if(keys.size!==records.length)throw Error('Duplicate snapshot route');
  return {generation,sourceRevision:initial.source_revision,previous:initial.published_generation,rendererRevision:runtime.revision,records};
}
export async function publishSnapshot(db,plan){
  const initial=await state(db);if(initial.source_revision!==plan.sourceRevision||initial.published_generation!==plan.previous)throw Error('Catalog changed before staging');
  const {generation,sourceRevision,previous,rendererRevision,records}=plan;
  await query(db,statements.insertGeneration,[generation,sourceRevision,rendererRevision,records.length]);
  // Reuse exactly equal documents from the previous immutable generation.
  // Copies are staged under the new ID, never mutate the currently served generation.
  const old=previous?new Map((await query(db,statements.pages,[previous])).map(r=>[r.audience+'\0'+r.route,r])):new Map();
  const same=[],changed=[];
  for(const r of records){
    const item=old.get(r.audience+'\0'+r.route);
    (item&&Object.keys(r).every(k=>item[k]===r[k])?same:changed).push(r);
  }
  for(let i=0;i<same.length;i+=35){
    const group=same.slice(i,i+35),clause=group.map(()=>'(audience=? AND route=?)').join(' OR ');
    await query(db,"INSERT INTO rendered_pages(generation_id,audience,route,status,content_type,sha256,gzip_base64) SELECT ?,audience,route,status,content_type,sha256,gzip_base64 FROM rendered_pages WHERE generation_id=? AND ("+clause+")",[generation,previous,...group.flatMap(r=>[r.audience,r.route])]);
  }
  const inserts=changed.map(r=>({sql:statements.insertPage,params:[generation,r.audience,r.route,r.status,r.content_type,r.sha256,r.gzip_base64]}));
  // Remote D1 adapter can batch small groups; stay under conservative request sizes.
  if(typeof db.batch==='function'){
    let group=[],size=0;
    for(const item of inserts){const n=JSON.stringify(item).length;if(group.length&&size+n>150000){await db.batch(group);group=[];size=0}group.push(item);size+=n}
    if(group.length)await db.batch(group);
  }else for(const item of inserts)await query(db,item.sql,item.params);
  const stored=await query(db,statements.pages,[generation]);
  verifySnapshot(records,stored);
  await query(db,statements.ready,[generation]);
  await query(db,statements.publish,[generation,sourceRevision,sourceRevision,previous??'',generation,sourceRevision]);
  const result=await state(db);
  if(result.published_generation!==generation||result.published_revision!==sourceRevision)throw Error('Catalog changed; snapshot not published; previous generation preserved');
  return {generation,revision:sourceRevision,records:records.length,reused:same.length,regenerated:changed.length,compressedBytes:records.reduce((n,r)=>n+r.gzip_base64.length,0)};
}
export function verifySnapshot(records,stored){
  if(stored.length!==records.length)throw Error('Incomplete snapshot');
  const want=new Map(records.map(x=>[x.audience+'\0'+x.route,x]));
  for(const row of stored){
    const expected=want.get(row.audience+'\0'+row.route);
    if(!expected||Object.keys(expected).some(k=>row[k]!==expected[k]))throw Error('Snapshot mismatch: '+row.route);
    if(hash(gunzipSync(Buffer.from(row.gzip_base64,'base64')))!==row.sha256)throw Error('Invalid snapshot hash: '+row.route);
  }
}
