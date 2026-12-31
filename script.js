const ui = JSON.parse(document.querySelector('#ui-language').textContent);
delete document.documentElement.dataset.pageLoading;
const renderMessage = (pattern, values) => pattern.replace(/\{(\w+)\}/g, (_, key) => values[key]);
const languagePicker = document.querySelector('[data-language-picker]');
const languageLinks = [...languagePicker.querySelectorAll('[hreflang]')];
if (languagePicker.hasAttribute('data-default-home')) {
  try {
    const preferred = localStorage.getItem('anime-language');
    const selected = languageLinks.find(link => link.hreflang === preferred && preferred !== 'es');
    if (selected) location.replace(selected.href + location.search + location.hash);
  } catch {}
}
for (const link of languageLinks) {
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    try { localStorage.setItem('anime-language', link.hreflang); } catch {}
    if (location.search || location.hash) {
      event.preventDefault();
      location.assign(link.href + location.search + location.hash);
    }
  });
}
document.addEventListener('pointerdown', event => {
  if (languagePicker.open && !languagePicker.contains(event.target)) languagePicker.open = false;
});
languagePicker.addEventListener('focusout', event => {
  if (event.relatedTarget && !languagePicker.contains(event.relatedTarget)) languagePicker.open = false;
});
languagePicker.addEventListener('keydown', event => {
  if (event.key === 'Escape' && languagePicker.open) {
    languagePicker.open = false;
    languagePicker.querySelector('summary').focus();
  }
});

const themeToggle = document.querySelector('.theme-toggle');
function updateThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  themeToggle.setAttribute('aria-pressed', String(dark));
  themeToggle.title = dark ? ui.switchLight : ui.switchDark;
}
updateThemeButton(); themeToggle.hidden = false;
themeToggle.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('anime-theme', next); } catch {}
  updateThemeButton();
});

const catalogSearch = document.querySelector('.catalog-search input');
if (catalogSearch) {
  const searchable = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const sections = [...document.querySelectorAll('.catalog-section')];
  const searchStatus = document.querySelector('.catalog-search-status');
  const catalogEntries = sections.map(section => ({
    section,
    entries: [...section.querySelectorAll('.anime')].map(card => ({
      card,
      title: searchable(card.querySelector('.card-heading').textContent + ' ' + card.dataset.originalTitle)
    }))
  }));
  const openSearch = new URLSearchParams(location.search).get('buscar') === '1';
  catalogSearch.parentElement.hidden = false;
  if (openSearch) {
    catalogSearch.parentElement.classList.add('catalog-search-open');
    catalogSearch.focus();
  }
  const filterCatalog = () => {
    const query = searchable(catalogSearch.value.trim());
    let matches = 0;
    for (const { section, entries } of catalogEntries) {
      for (const { card, title } of entries) card.hidden = !title.includes(query);
      section.hidden = entries.every(({ card }) => card.hidden);
      matches += entries.filter(({ card }) => !card.hidden).length;
    }
    searchStatus.hidden = !query;
    searchStatus.textContent = matches === 0 ? ui.noMatches : `${matches} ${matches === 1 ? ui.oneMatch : ui.manyMatches}`;
    updateSynopsisControls();
  };
  catalogSearch.addEventListener('input', filterCatalog);
  catalogSearch.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !catalogSearch.value) return;
    event.preventDefault();
    catalogSearch.value = '';
    filterCatalog();
  });
  matchMedia('(max-width: 640px)').addEventListener('change', event => {
    if (openSearch || event.matches || !catalogSearch.value) return;
    catalogSearch.value = '';
    filterCatalog();
  });
}

const scheduleLinks = document.querySelectorAll('.schedule-nav:not(.catalog-week) a');
if (scheduleLinks.length) {
  const updateSelectedDay = () => {
    for (const link of scheduleLinks) {
      if (link.hash === location.hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  };
  updateSelectedDay();
  window.addEventListener('hashchange', updateSelectedDay);
}

// El HTML contiene la sinopsis completa; solo se recorta al habilitar su control.
for (const paragraph of document.querySelectorAll('.synopsis')) {
  const button = paragraph.nextElementSibling;
  paragraph.classList.add('is-collapsed');
  button.addEventListener('click', () => {
    const expanded = button.getAttribute('aria-expanded') !== 'true';
    paragraph.classList.toggle('is-collapsed', !expanded);
    button.setAttribute('aria-expanded', String(expanded));
    button.textContent = expanded ? ui.readLess : ui.readMore;
    const title = paragraph.closest('article').querySelector('h3').textContent;
    button.setAttribute('aria-label', renderMessage(ui.readAbout, { action: button.textContent, title }));
  });
}
function updateSynopsisControls() {
  for (const paragraph of document.querySelectorAll('.synopsis')) {
    const button = paragraph.nextElementSibling;
    if (button.getAttribute('aria-expanded') === 'false') button.hidden = paragraph.scrollHeight <= paragraph.clientHeight + 1;
  }
}
updateSynopsisControls(); window.addEventListener('resize', updateSynopsisControls);

const confirmingIndicators = document.querySelectorAll('.confirming-dots');
if (confirmingIndicators.length && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  });
  confirmingIndicators.forEach(indicator => observer.observe(indicator));
}

for (const image of document.querySelectorAll('img[data-fallback]')) {
  const fallback = () => {
    if (image.dataset.failed) return;
    image.dataset.failed = 'true';
    if (!image.alt) { image.hidden = true; return; }
    image.removeAttribute('srcset');
    image.removeAttribute('sizes');
    image.src = image.dataset.fallback;
    image.alt = renderMessage(ui.coverMissing, { title: image.closest('article').querySelector('h3').textContent });
    image.closest('.cover').classList.add('cover-missing');
  };
  if (image.classList.contains('poster') && !image.complete) {
    image.dataset.coverPending = '';
    image.addEventListener('load', () => delete image.dataset.coverPending, { once: true });
    image.addEventListener('error', () => delete image.dataset.coverPending, { once: true });
  }
  image.addEventListener('error', fallback, { once: true });
  if (image.complete && !image.naturalWidth) fallback();
}

const assetBase = document.body.dataset.assetsBase || '';
function loadAmbientScript(file) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${assetBase}/${file}`; script.onload = resolve; script.onerror = reject;
    document.head.append(script);
  });
}
async function startAmbient() {
  try {
    // La lectura y las imágenes iniciales se cargan antes de descargar el motor ambiental.
    await loadAmbientScript('assets/vendor/anime-4.2.2.umd.min.js');
    await loadAmbientScript('seasonal-background.js');
    await loadAmbientScript('seasonal-controls.js');
    const background = new SeasonalBackground(document.querySelector('#seasonal-background'), { season: document.body.dataset.catalogSeason });
    window.seasonalBackground = background;
    const control = document.querySelector('.background-toggle');
    const updateControl = () => {
      control.hidden = background.reducedMotion.matches;
      control.disabled = !background.settings.enabled || background.settings.density === 0;
      control.textContent = background.userPaused ? ui.resume : ui.pause;
      control.setAttribute('aria-pressed', String(background.userPaused));
    };
    control.addEventListener('click', () => { if (background.userPaused) background.resume(); else background.pause(); });
    background.container.addEventListener('seasonalchange', updateControl);
    window.seasonalControls = new SeasonalControls(background, document.querySelector('.ambient-tools'), ui);
    updateControl();
    window.addEventListener('pagehide', () => background.timer?.pause());
    window.addEventListener('pageshow', event => { if (event.persisted) background.syncPlayback(); });
  } catch {
    // Un recurso ambiental ausente no bloquea el calendario ya presente en HTML.
    document.querySelector('.background-toggle').hidden = true;
    document.querySelector('.ambient-settings').hidden = true;
  }
}
const scheduleAmbient = () => {
  if ('requestIdleCallback' in window) requestIdleCallback(startAmbient, { timeout: 1200 });
  else setTimeout(startAmbient, 0);
};
if (document.readyState === 'complete') scheduleAmbient();
else window.addEventListener('load', scheduleAmbient, { once: true });
