import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ROOT } from './build.mjs';
import { seed } from './seed-d1.mjs';
import { createHandler } from './edge-handler.mjs';
import runtime from './runtime-config.generated.mjs';
import {prepareSnapshot,publishSnapshot} from './snapshot-d1.mjs';
const root=fs.realpathSync(process.argv[2]||path.join(ROOT,'dist'));
const port=Number(process.argv[3]||8031);
const sqlite=new DatabaseSync(':memory:');
sqlite.exec(fs.readFileSync(path.join(ROOT,'db/migrations/0001_catalog.sql'),'utf8'));
sqlite.exec(seed().sql);
sqlite.exec(fs.readFileSync(path.join(ROOT,'db/migrations/0002_track_lastmodified.sql'),'utf8'));
const db={prepare(sql){return{bind(...params){return{async all(){return {success:true,results:sqlite.prepare(sql).all(...params)}}}}}}};
sqlite.exec(fs.readFileSync(path.join(ROOT,'db/migrations/0003_materialized.sql'),'utf8'));
await publishSnapshot(db,await prepareSnapshot(db,runtime));
const handler=createHandler({...runtime,preview:false});
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon'};
function staticAsset(url,method){
  let name=decodeURIComponent(url.pathname).replace(/^\/+/, '');
  if(name.split('/').some(p=>p.startsWith('.')))return new Response('Not found',{status:404});
  let file=path.resolve(root,name);
  if(file!==root&&!file.startsWith(root+path.sep))return new Response('Not found',{status:404});
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  if(!fs.existsSync(file)||!fs.statSync(file).isFile())return new Response('Not found',{status:404});
  return new Response(method==='HEAD'?null:fs.readFileSync(file),{headers:{'Content-Type':types[path.extname(file)]||'application/octet-stream'}});
}
http.createServer(async(req,res)=>{
  try{
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return}
    const url=new URL(req.url,runtime.config.SITE_URL);
    if(url.origin!==runtime.config.SITE_URL)throw Error('Unexpected origin');
    const output=await handler({request:new Request(url,{method:req.method}),env:{ANIME_D1_ENABLED:'1',ANIME_DB:db},waitUntil:()=>{},next:()=>staticAsset(url,req.method)});
    res.writeHead(output.status,Object.fromEntries(output.headers));res.end(Buffer.from(await output.arrayBuffer()));
  }catch{res.writeHead(500);res.end('Local preview error')}
}).listen(port,'127.0.0.1',()=>console.log('Local-only D1 preview at http://127.0.0.1:'+port));
