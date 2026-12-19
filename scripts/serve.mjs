import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const args = process.argv.slice(2);
const option = (key, fallback) => args.includes(key) ? args[args.indexOf(key) + 1] : fallback;
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = fs.realpathSync(path.resolve(option('--root', path.join(project, 'dist'))));
const base = option('--base-path', '').replace(/\/$/, '');
const port = Number(option('--port', '8000'));
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' };

// Servidor local de validación, no un backend de la web publicada.
http.createServer((request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405); response.end(); return; }
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { response.writeHead(400); response.end('Ruta inválida'); return; }
  let status = 200, file;
  if (base && !pathname.startsWith(`${base}/`)) status = 404;
  const relative = (base ? pathname.slice(base.length) : pathname).replace(/^\/+/, '');
  file = path.resolve(root, relative || 'index.html');
  if (!(file === root || file.startsWith(`${root}${path.sep}`)) || relative.split(/[\\/]/).some(part => part.startsWith('.')) || relative.includes('CONTEXTO')) status = 404;
  if (status === 200 && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (status === 200 && (!fs.existsSync(file) || !fs.statSync(file).isFile())) status = 404;
  if (status === 404) {
    const locale = relative.split('/')[0];
    const localizedError = ['en', 'pt-br'].includes(locale) && path.join(root, locale, '404.html');
    file = localizedError && fs.existsSync(localizedError) ? localizedError : path.join(root, '404.html');
  }
  let data = fs.existsSync(file) ? fs.readFileSync(file) : Buffer.from('Página no encontrada');
  const headers = { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Vary': 'Accept-Encoding' };
  if (!args.includes('--no-compress') && /gzip/.test(request.headers['accept-encoding'] || '') && /\.(html|css|js|json|xml|svg|txt)$/.test(file)) {
    data = gzipSync(data); headers['Content-Encoding'] = 'gzip';
  }
  headers['Content-Length'] = data.length;
  response.writeHead(status, headers);
  response.end(request.method === 'HEAD' ? undefined : data);
}).listen(port, '127.0.0.1', () => console.log(`Vista estática: http://127.0.0.1:${port}${base}/`));
