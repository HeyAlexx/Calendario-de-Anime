import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT, loadSeasons, normalizeConfig, isPreviewEnvironment } from './build.mjs';
import { catalogPosters } from './posters.mjs';
export function prepareEdge({ root=ROOT, out=path.join(root,'dist'), revision=process.env.CF_PAGES_COMMIT_SHA, preview=isPreviewEnvironment(), config, dataDir=path.join(root,'data/seasons') }={}){
  const readJSON=name=>JSON.parse(fs.readFileSync(path.join(root,name),'utf8').replace(/^\uFEFF/,''));
  const readText=name=>fs.readFileSync(path.join(root,name),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
  const seasons=loadSeasons(dataDir);
  const posterUrls=new Set(seasons.flatMap(s=>s.entries.map(e=>e.imageUrl).filter(Boolean)));
  const stylesVersion=createHash('sha256').update(fs.readFileSync(path.join(root,'styles.css'))).digest('hex').slice(0,12);
  const runtime={config:normalizeConfig(config||readJSON('site.config.json')),template:readText('templates/layout.html'),weeklyTemplate:fs.readFileSync(path.join(root,'templates/winter-2027-weekly.html'),'utf8'),weeklyEditions:readJSON('data/winter-2027-carousel.json'),weeklyTranslations:readJSON('data/winter-2027-weekly.json'),posters:[...catalogPosters(root,posterUrls)],stylesVersion,preview};
  runtime.revision=revision||createHash('sha256').update(JSON.stringify(runtime)).update(readText('scripts/renderer.mjs')).update(readText('scripts/locales.mjs')).update(readText('scripts/winter-schedule.mjs')).digest('hex').slice(0,20);
  if(runtime.config.BASE_PATH)throw Error('Pages D1 runtime requires root deployment; keep static build for subpath hosting.');
  fs.writeFileSync(path.join(root,'scripts/runtime-config.generated.mjs'),'export default '+JSON.stringify(runtime)+';\n');
  fs.writeFileSync(path.join(root,'scripts/edge-config.generated.mjs'),'export default '+JSON.stringify({config:runtime.config,preview:runtime.preview})+';\n');
  const routes={version:1,include:['/*'],exclude:['/assets/*','/styles.css','/script.js','/seasonal-background.js','/seasonal-controls.js','/robots.txt']};
  fs.writeFileSync(path.join(out,'_routes.json'),JSON.stringify(routes,null,2)+'\n');
  return runtime;
}
