import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadSeasons, ROOT } from './build.mjs';
const quote = value => "'" + String(value).replaceAll("'", "''") + "'";
export function seed({ root = ROOT } = {}) {
  const seasons = loadSeasons(path.join(root, 'data/seasons'));
  const translations = JSON.parse(fs.readFileSync(path.join(root, 'data/localization.json'), 'utf8').replace(/^\uFEFF/, ''));
  const seen = new Set(), statements = [], counts = { seasons: 0, entries: 0, translations: 0 };
  for (const {entries, ...meta} of seasons) {
    const key = meta.year + '-' + meta.season;
    statements.push(`INSERT INTO seasons (year,season,metadata_json) VALUES (${meta.year},${quote(meta.season)},${quote(JSON.stringify(meta))}) ON CONFLICT(year,season) DO NOTHING;`);
    counts.seasons++;
    for (const [position, entry] of entries.entries()) {
      // This ID stays immutable even if the anime moves to a different season.
      const eid = key + '-' + entry.sourceOrder;
      statements.push(`INSERT INTO entries (entry_id,year,season,source_order,position,payload_json) VALUES (${quote(eid)},${meta.year},${quote(meta.season)},${entry.sourceOrder},${position},${quote(JSON.stringify(entry))}) ON CONFLICT(entry_id) DO NOTHING;`);
      counts.entries++;
      if (Object.hasOwn(translations[key] || {}, entry.sourceOrder)) {
        statements.push(`INSERT INTO translations (entry_id,payload_json) VALUES (${quote(eid)},${quote(JSON.stringify(translations[key][entry.sourceOrder]))}) ON CONFLICT(entry_id) DO NOTHING;`);
        seen.add(key + '/' + entry.sourceOrder); counts.translations++;
      }
    }
  }
  for (const [key, values] of Object.entries(translations)) for (const id of Object.keys(values)) assert(seen.has(key + '/' + id), 'Unmatched translation: ' + key + '/' + id);
  return { sql: '-- Initial snapshot, deliberately never replaces existing rows. Verify exact round trip before enabling D1.\n' + statements.join('\n') + '\n', counts };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { sql, counts } = seed();
  if (!process.argv[2]) throw Error('Usage: node scripts/seed-d1.mjs /path/to/seed.sql');
  fs.writeFileSync(process.argv[2], sql, { flag: 'wx' });
  console.error(JSON.stringify(counts));
}
