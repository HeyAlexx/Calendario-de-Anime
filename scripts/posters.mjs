import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const posterPath = /^assets\/posters\/[\da-f]{20}-[1-9]\d{0,2}\.webp$/;

export function catalogPosters(root, urls) {
  const directory = path.join(root, 'assets/posters');
  const keys = new Map([...urls].map(url => [createHash('sha256').update(url).digest('hex').slice(0, 20), url]));
  const variants = new Map();
  if (!fs.existsSync(directory)) return variants;
  if (!fs.lstatSync(directory).isDirectory()) throw new Error('Directorio de portadas inválido.');

  for (const file of fs.readdirSync(directory)) {
    const route = `assets/posters/${file}`;
    if (!posterPath.test(route)) continue;
    const [key, width] = file.slice(0, -5).split('-');
    const url = keys.get(key);
    if (!url) continue;
    if (!fs.lstatSync(path.join(directory, file)).isFile()) throw new Error(`Portada inválida: ${file}`);
    if (!variants.has(url)) variants.set(url, []);
    variants.get(url).push({ route, width: Number(width) });
  }
  for (const sizes of variants.values()) sizes.sort((a, b) => a.width - b.width);
  return variants;
}
