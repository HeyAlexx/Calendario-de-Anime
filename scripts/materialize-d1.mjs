// Operator-only command. No public endpoint, no credentials in source.
// Run after catalog record edits; it publishes an immutable complete generation atomically.
import runtime from './runtime-config.generated.mjs';
import {prepareSnapshot,publishSnapshot} from './snapshot-d1.mjs';
const args=process.argv.slice(2), option=k=>args[args.indexOf(k)+1];
if(!args.includes('--database-id')||!args.includes('--database-name')||!args.includes('--publish'))throw Error('Usage: node scripts/materialize-d1.mjs --database-id <uuid> --database-name <expected name> --publish');
const database=option('--database-id'),expectedName=option('--database-name'),account=process.env.CLOUDFLARE_ACCOUNT_ID,token=process.env.CLOUDFLARE_API_TOKEN;
if(!account||!token||!(/^[0-9a-f-]{36}$/.test(database)))throw Error('Missing scoped D1 operator credentials or database ID');
const base='https://api.cloudflare.com/client/v4/accounts/'+account+'/d1/database/'+database;
async function api(url,method,body){
  const response=await fetch(url,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(120000)});
  const data=await response.json();if(!response.ok||!data.success)throw Error('D1 API failed HTTP '+response.status);
  return data.result;
}
const remote=await api(base,'GET');if(remote.name!==expectedName||!expectedName.startsWith('anime-calendar-'))throw Error('Database identity did not match Anime Calendar target');
const db={prepare(sql){return{bind(...params){return{async all(){const result=await api(base+'/query','POST',{sql,params});return result[0]}}}}},async batch(batch){const results=await api(base+'/query','POST',{batch});if(results.length!==batch.length||results.some(r=>!r.success))throw Error('Snapshot batch failed');return results}};
const plan=await prepareSnapshot(db,runtime);
const result=await publishSnapshot(db,plan);
console.log(JSON.stringify(result,null,2));
