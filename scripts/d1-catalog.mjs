import { SEASONS, validateSeason, escapeHTML } from './renderer.mjs';
import { LOCALES } from './locales.mjs';
import { groupedPremieres } from './winter-schedule.mjs';
const order = Object.keys(SEASONS);
const sortSeasons = values => values.sort((a,b) => b.year-a.year || order.indexOf(b.season)-order.indexOf(a.season));
async function query(db, sql, params=[]) {
  const result = await db.prepare(sql).bind(...params).all();
  if (!result.success || !Array.isArray(result.results)) throw Error('Catalog query failed');
  return result.results;
}
export async function summaries(db) {
  const rows = await query(db, 'SELECT s.metadata_json, count(e.position) AS count FROM seasons s LEFT JOIN entries e ON s.year=e.year AND s.season=e.season GROUP BY s.year,s.season');
  const seasons = rows.map(row => {
    const data = validateSeason({...JSON.parse(row.metadata_json),entries:[]}, 'D1 season');
    if (!Number.isSafeInteger(row.count) || row.count < 0 || row.count > 20000) throw Error('Invalid season count');
    return {...data, entries:Array(row.count)};
  }).filter(s=>s.entries.length||s.collecting===true);
  if (!seasons.length) throw Error('D1 catalog not initialized');
  return sortSeasons(seasons);
}
export async function readSeason(db, year, season) {
  const meta = await query(db, 'SELECT metadata_json FROM seasons WHERE year=? AND season=?', [year,season]);
  if (!meta.length) return null;
  const rows = await query(db, 'SELECT e.payload_json, t.payload_json AS translation_json FROM entries e LEFT JOIN translations t ON e.entry_id=t.entry_id WHERE e.year=? AND e.season=? ORDER BY e.position', [year,season]);
  const translations = Object.create(null);
  const entries = rows.map(row => {
    const anime = JSON.parse(row.payload_json);
    if (row.translation_json !== null && row.translation_json !== undefined) translations[anime.sourceOrder] = JSON.parse(row.translation_json);
    return anime;
  });
  const data = validateSeason({...JSON.parse(meta[0].metadata_json),entries}, 'D1 season');
  return { data, translations };
}
export async function readAll(db) {
  // One query for the complete snapshot used by sitemap/verification.
  const rows=await query(db, 'SELECT s.metadata_json,e.payload_json,t.payload_json AS translation_json FROM seasons s LEFT JOIN entries e ON s.year=e.year AND s.season=e.season LEFT JOIN translations t ON e.entry_id=t.entry_id ORDER BY s.year DESC,s.season,e.position');
  const map=new Map(), translations=Object.create(null);
  for(const row of rows){
    const meta=JSON.parse(row.metadata_json), key=meta.year+'-'+meta.season;
    if(!map.has(key))map.set(key,{...meta,entries:[]});
    if(row.payload_json!==null && row.payload_json!==undefined){
      const anime=JSON.parse(row.payload_json);map.get(key).entries.push(anime);
      if(row.translation_json!==null && row.translation_json!==undefined){
        (translations[key]??=Object.create(null))[anime.sourceOrder]=JSON.parse(row.translation_json);
      }
    }
  }
  const seasons=sortSeasons([...map.values()].map(data=>validateSeason(data,'D1 season')).filter(s=>s.entries.length||s.collecting===true));
  if(!seasons.length)throw Error('D1 catalog not initialized');
  return {seasons,translations};
}
export function sitemap(seasons, siteOrigin, preview) {
  const records = [];
  if (!preview && siteOrigin) {
    for (const [index,locale] of LOCALES.entries()) {
      if (index===0) records.push({route:locale.path});
      for (const s of seasons) {
        const route = locale.path+s.year+'/'+SEASONS[s.season].slug+'/';
        if(s.entries.length) records.push({route,lastModified:s.lastModified});
        if(s.season!=='unclassified' && groupedPremieres(s,order.indexOf(s.season)*3).hasDates) records.push({route:route+'horarios/',lastModified:s.lastModified});
      }
      if(index!==0) records.push({route:locale.path});
    }
  }
  const urls = !preview && siteOrigin ? records.map(p=>`<url><loc>${escapeHTML(siteOrigin+'/'+p.route)}</loc>${p.lastModified?`<lastmod>${p.lastModified}</lastmod>`:''}</url>`).join('\n') : '<!-- Sin URLs para enviar: previsualización o SITE_URL sin configurar. -->';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>\n`;
}
