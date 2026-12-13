const themeToggle = document.querySelector('.theme-toggle');
function updateThemeButton() {
  themeToggle.setAttribute('aria-pressed', String(document.documentElement.dataset.theme === 'dark'));
  themeToggle.title = document.documentElement.dataset.theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';
}
updateThemeButton();
themeToggle.hidden = false;
themeToggle.addEventListener('click', () => {
  const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = nextTheme;
  // El interruptor sigue funcionando cuando el navegador bloquea el almacenamiento.
  try { localStorage.setItem('anime-theme', nextTheme); } catch {}
  updateThemeButton();
});

// El array local evita fetch y permite abrir index.html por doble clic.
const categories = [
  { format: 'TV', id: 'series', title: 'Series de televisión' },
  { format: 'SHORT', id: 'cortos', title: 'Cortos' },
  { format: 'MOVIE', id: 'peliculas', title: 'Películas', note: 'Fechas de estreno en Japón, según la fuente.' },
  { format: 'SPECIAL', id: 'especiales', title: 'OVAs, ONAs y especiales' }
];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function categoryIcon(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'category-icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#category-${id}`);
  svg.append(use);
  return svg;
}

function card(anime) {
  const article = element('article', 'anime');
  article.dataset.sourceOrder = anime.sourceOrder;
  const cover = element('div', 'cover');
  const image = element('img', 'poster');
  image.alt = `Portada de ${anime.title}`;
  image.width = 250;
  image.height = 360;
  image.loading = 'lazy';
  image.referrerPolicy = 'no-referrer';
  // Un único fallback local evita reintentos si la referencia remota no está disponible.
  image.addEventListener('error', () => {
    image.src = 'assets/portada-no-disponible.svg';
    image.alt = `Portada no disponible: ${anime.title}`;
  }, { once: true });
  image.src = anime.imageUrl;
  cover.append(image, element('span', 'source-label', anime.sourceType || 'Origen no indicado'));
  const content = element('div', 'card-content');
  const heading = element('div', 'card-heading');
  heading.append(element('h3', '', anime.title));
  if (anime.titleAlt) heading.append(element('p', 'alternate', anime.titleAlt));
  const edition = !anime.edition ? 'No indicada' : /^\d+$/.test(anime.edition) ? `Temporada ${anime.edition}` : anime.edition;
  heading.append(element('p', 'studio', anime.studio || 'Estudio no indicado'));
  const foot = element('div', 'card-foot');
  if (anime.edition) foot.append(element('p', 'edition', edition));
  foot.append(element('p', 'release', anime.releaseDate || 'Por anunciar'));
  const description = element('div', 'synopsis-block');
  const synopsis = element('p', 'synopsis is-collapsed', anime.synopsis || 'Sin sinopsis disponible');
  synopsis.id = `synopsis-${anime.sourceOrder}`;
  const more = element('button', 'read-more', 'Leer más');
  more.type = 'button';
  more.hidden = true;
  more.setAttribute('aria-expanded', 'false');
  more.setAttribute('aria-controls', synopsis.id);
  more.setAttribute('aria-label', `Leer más sobre ${anime.title}`);
  more.addEventListener('click', () => {
    const expanded = more.getAttribute('aria-expanded') !== 'true';
    synopsis.classList.toggle('is-collapsed', !expanded);
    more.setAttribute('aria-expanded', String(expanded));
    more.textContent = expanded ? 'Leer menos' : 'Leer más';
    more.setAttribute('aria-label', `${more.textContent} sobre ${anime.title}`);
  });
  description.append(synopsis, more);
  content.append(heading, description, foot);
  article.append(cover, content);
  return article;
}

const sections = document.querySelector('#sections');
for (const category of categories) {
  const entries = ANIME.filter(anime => anime.format === category.format);
  const section = element('section', 'catalog-section');
  section.id = category.id;
  section.setAttribute('aria-labelledby', `${category.id}-title`);
  const heading = element('div', 'section-heading');
  const title = element('h2');
  title.append(categoryIcon(category.id), document.createTextNode(category.title));
  title.id = `${category.id}-title`;
  heading.append(title, element('span', 'section-count', String(entries.length)));
  section.append(heading);
  if (category.note) section.append(element('p', 'section-note', category.note));
  const grid = element('div', 'grid');
  entries.forEach(anime => grid.append(card(anime)));
  section.append(grid);
  sections.append(section);
}

function updateSynopsisControls() {
  for (const paragraph of document.querySelectorAll('.synopsis')) {
    const button = paragraph.nextElementSibling;
    if (button.getAttribute('aria-expanded') === 'false') {
      button.hidden = paragraph.scrollHeight <= paragraph.clientHeight + 1;
    }
  }
}
updateSynopsisControls();
window.addEventListener('resize', updateSynopsisControls);

// La estación pertenece al catálogo y no se deduce de la fecha del dispositivo.
if (window.SeasonalBackground && window.anime?.createTimer) {
  const background = new SeasonalBackground(document.querySelector('#seasonal-background'), { season: CATALOG_SEASON });
  window.seasonalBackground = background;
  const control = document.querySelector('.background-toggle');
  const updateControl = () => {
    control.hidden = background.reducedMotion.matches;
    control.disabled = !background.settings.enabled || background.settings.density === 0;
    control.textContent = background.userPaused ? 'Reanudar fondo' : 'Pausar fondo';
    control.setAttribute('aria-pressed', String(background.userPaused));
  };
  control.addEventListener('click', () => {
    if (background.userPaused) background.resume();
    else background.pause();
    updateControl();
  });
  background.container.addEventListener('seasonalchange', updateControl);
  if (window.SeasonalControls) window.seasonalControls = new SeasonalControls(background, document.querySelector('.ambient-tools'));
  updateControl();
  window.addEventListener('pagehide', () => background.timer?.pause());
  window.addEventListener('pageshow', event => { if (event.persisted) background.syncPlayback(); });
}
