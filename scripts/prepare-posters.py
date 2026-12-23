"""Create WebP variants for the public posters already listed in the catalog."""

import concurrent.futures
import hashlib
import io
import json
from http.client import HTTPException
from pathlib import Path
from urllib.parse import quote, urlsplit, urlunsplit
from urllib.request import Request, urlopen

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[1]
POSTERS = ROOT / 'assets/posters'
MAX_BYTES = 20 * 1024 * 1024


def prepare(url):
    key = hashlib.sha256(url.encode('utf-8')).hexdigest()[:20]
    if list(POSTERS.glob(f'{key}-*.webp')):
        return url, 0, 0, 'cached'

    parts = urlsplit(url)
    ascii_url = urlunsplit((parts.scheme, parts.netloc, quote(parts.path, safe='/%:@+'), quote(parts.query, safe='&=%:+,/?'), ''))
    request = Request(ascii_url, headers={
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36',
        'Accept': 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8,*/*;q=0.5',
    })
    with urlopen(request, timeout=15) as response:
        if urlsplit(response.geturl()).scheme != 'https':
            raise ValueError('Redirección fuera de HTTPS')
        original = response.read(MAX_BYTES + 1)
    if len(original) > MAX_BYTES:
        raise ValueError('Imagen original superior a 20 MiB')

    variants = []
    with Image.open(io.BytesIO(original)) as source:
        image = ImageOps.exif_transpose(source).convert('RGBA' if 'A' in source.getbands() else 'RGB')
        widths = [min(image.width, 384)]
        if image.width >= 480:
            widths.append(min(image.width, 768))
        for width in widths:
            resized = image.resize((width, max(1, round(image.height * width / image.width))), Image.Resampling.LANCZOS)
            encoded = io.BytesIO()
            resized.save(encoded, 'WEBP', quality=77 if width <= 384 else 80, method=4)
            variants.append((width, encoded.getvalue()))

    for width, encoded in variants:
        destination = POSTERS / f'{key}-{width}.webp'
        temporary = destination.with_suffix('.tmp')
        temporary.write_bytes(encoded)
        temporary.replace(destination)
    return url, len(original), sum(len(encoded) for _, encoded in variants), 'created'


def main():
    urls = set()
    for file in (ROOT / 'data/seasons').glob('*.json'):
        entries = json.loads(file.read_text(encoding='utf-8-sig'))['entries']
        urls.update(entry['imageUrl'] for entry in entries if entry.get('imageUrl'))
    POSTERS.mkdir(exist_ok=True)
    completed = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        tasks = {pool.submit(prepare, url): url for url in sorted(urls) if urlsplit(url).scheme == 'https'}
        for task in concurrent.futures.as_completed(tasks):
            try:
                completed.append(task.result())
            except (OSError, HTTPException, ValueError, Image.DecompressionBombError) as error:
                print(f'Sin variante: {ascii(tasks[task])} ({ascii(str(error))})')

    created = [row for row in completed if row[3] == 'created']
    print(f'Orígenes con variantes: {len(completed)}/{len(urls)} ({len(created)} nuevos).')
    print(f'Originales nuevos: {sum(row[1] for row in created):,} bytes. WebP: {sum(row[2] for row in created):,} bytes.')


if __name__ == '__main__':
    main()
