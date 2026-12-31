// Public read-only path: one indexed D1 query. No renderer, locale, source JSON or write code in Worker bundle.
const localeMap={en:'en', 'pt-br':'pt-BR'};
export function routeFromPath(path) {
  if(path === '/sitemap.xml') return { sitemap:true,canonical:'/sitemap.xml',locale:'es' };
  const match=path.match(/^\/(?:(en|pt-br)(?:\/|$))?(.*)$/);
  if(!match) return null;
  const [_,lang,part]=match,locale=lang?localeMap[lang]:'es',prefix=lang?lang+'/':'';
  if(part===''||part==='index.html')return {locale,route:'',canonical:'/'+prefix};
  if(part==='404.html')return {locale,route:'404.html',canonical:'/'+prefix+'404.html',notFound:true};
  const m=part.match(/^(\d{4})\/(invierno|primavera|verano|otono|por-clasificar)(?:\/(horarios))?(?:\/index\.html|\/)?$/);
  if(!m)return null;
  const [,year,slug,schedule]=m,route=year+'/'+slug+'/'+(schedule?'horarios/':'');
  return {locale,year:Number(year),route,canonical:'/'+prefix+route,notFound:slug==='por-clasificar'&&Boolean(schedule)};
}
const READ="SELECT p.generation_id,p.status,p.content_type,p.sha256,p.gzip_base64 FROM catalog_state s JOIN render_generations g ON g.generation_id=s.published_generation AND g.source_revision=s.published_revision AND g.status='ready' JOIN rendered_pages p ON p.generation_id=g.generation_id AND p.audience=? AND p.route IN (?,?) WHERE s.id=1 ORDER BY CASE WHEN p.route=? THEN 0 ELSE 1 END LIMIT 1";
const fallback404=locale=>locale==='en'?'/en/404.html':locale==='pt-BR'?'/pt-br/404.html':'/404.html';
export function createHandler(runtime){
  return async function handle(context){
    const {request,env}=context,url=new URL(request.url),target=routeFromPath(url.pathname);
    if(env.ANIME_D1_ENABLED!=='1'||!target)return context.next();
    const preview=runtime.preview||url.origin!==runtime.config.SITE_URL;
    const noindex=preview?{'X-Robots-Tag':'noindex, nofollow'}:{};
    const reply=(body,status,type='text/plain; charset=utf-8',extra={})=>new Response(request.method==='HEAD'||status===304?null:body,{status,headers:{'Content-Type':type,'X-Content-Type-Options':'nosniff',...noindex,'Cache-Control':'no-store',...extra}});
    if(!['GET','HEAD'].includes(request.method))return reply('Method Not Allowed',405,'text/plain; charset=utf-8',{Allow:'GET, HEAD'});
    if(!env.ANIME_DB)return reply('Catalog not configured',503);
    if(url.pathname!==target.canonical)return reply(null,308,'text/plain; charset=utf-8',{Location:target.canonical+url.search});
    try{
      const fallback=fallback404(target.locale),route=target.notFound?fallback:target.canonical;
      const result=await env.ANIME_DB.prepare(READ).bind(preview?'preview':'public',route,fallback,route).all();
      if(!result.success||result.results?.length!==1)return reply('Catálogo temporalmente no disponible / Catalog temporarily unavailable',503);
      const page=result.results[0],etag='"'+page.sha256+'"';
      // El build usa las mismas 242 fichas de la generación inicial. Las 17 portadas
      // aprobadas de primavera se sirven de Pages sin activar las revisiones D1 pendientes.
      // Al publicar una generación D1 nueva, cesa este puente temporal automáticamente.
      if(!preview && ['', '2027/primavera/', '2027/primavera/horarios/'].includes(target.route) && page.status===200 && page.generation_id==='prod-initial-320ea38-v1') return context.next();
      if(![200,404].includes(page.status)||!['text/html; charset=utf-8','application/xml; charset=utf-8'].includes(page.content_type)||!(/^[a-f0-9]{64}$/.test(page.sha256))||typeof page.gzip_base64!=='string')throw Error('Invalid rendered page');
      const caching=page.status===200&&!preview?{'Cache-Control':'no-cache, must-revalidate',ETag:etag}:{};
      if(page.status===200&&!preview&&request.headers.get('If-None-Match')===etag)return reply(null,304,page.content_type,caching);
      if(request.method==='HEAD')return reply(null,page.status,page.content_type,caching);
      const bytes=Uint8Array.from(atob(page.gzip_base64),c=>c.charCodeAt(0));
      const body=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      return reply(body,page.status,page.content_type,caching);
    }catch(err){console.error('Anime Calendar snapshot read failed',err?.name||'Error');return reply('Catálogo temporalmente no disponible / Catalog temporarily unavailable',503)}
  };
}
