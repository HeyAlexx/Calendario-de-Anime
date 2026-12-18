const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const dateLabel = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function premiere(anime, year) {
  const parts = anime.releaseDate?.match(/^(\d{1,2}) d(?:e)? (\p{L}+)(?: (\d{4}))?$/u);
  if (!parts) return null;
  const month = MONTHS.indexOf(parts[2]);
  const day = Number(parts[1]);
  const date = new Date(Date.UTC(Number(parts[3] ?? (month === 11 ? year - 1 : year)), month, day));
  return month >= 0 && date.getUTCDate() === day ? date : null;
}

function groupedPremieres(data) {
  const rows = data.entries.map(anime => ({ anime, date: premiere(anime, data.year) }));
  const groups = DAYS.map(() => []);
  const pending = [], outside = [];
  for (const row of rows) {
    const { date } = row;
    if (!date) pending.push(row);
    else if (date >= Date.UTC(2027, 3, 1) || date < Date.UTC(2026, 11, 1)) outside.push(row);
    else groups[(date.getUTCDay() + 6) % 7].push(row);
  }

  for (const group of groups) group.sort((a, b) => a.date - b.date);
  return { groups, pending, outside };
}

function dayCover(items) {
  return items.find(({ anime }) => anime.imageUrl)?.anime.imageUrl;
}

export function weeklyNavigation(data, target, asset, escapeHTML) {
  const { groups } = groupedPremieres(data);
  const links = DAYS.map((day, index) => {
    const cover = dayCover(groups[index]);
    return `<a href="${target}#dia-${index + 1}" aria-label="${day}">
      <span class="week-day-full">${day}</span><span class="week-day-short" aria-hidden="true">${day.slice(0, 3)}</span>
      <span class="week-preview" aria-hidden="true">${cover ? `<img src="${escapeHTML(cover)}" alt="" width="48" height="66" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fallback="${asset('assets/portada-no-disponible.svg')}">` : ''}</span>
    </a>`;
  }).join('');
  return `<nav class="categories wrap schedule-nav${target ? ' catalog-week' : ''}" aria-label="Días de estreno">${links}<a class="week-pending" href="${target}#sin-fecha">Por anunciar</a></nav>`;
}

export function winterSchedule(data, route, href, asset, escapeHTML) {
  const { groups, pending, outside } = groupedPremieres(data);
  const formatDate = date => `<time datetime="${date.toISOString().slice(0, 10)}">${dateLabel.format(date)}</time>`;
  const rowHTML = ({ anime, date }) => {
    return `<li><div class="schedule-entry"><a href="${href(route)}#anime-${anime.sourceOrder}">${escapeHTML(anime.title)}${anime.edition ? ` <span class="schedule-edition">· ${escapeHTML(anime.edition.match(/^\d+$/) ? `T${anime.edition}` : anime.edition)}</span>` : ''}</a>${date ? formatDate(date) : ''}</div></li>`;
  };
  const sections = groups.map((items, index) => {
    const cover = dayCover(items);
    return `<section class="schedule-day" id="dia-${index + 1}" tabindex="-1" aria-labelledby="titulo-dia-${index + 1}">
      <div class="schedule-cover-frame" aria-hidden="true">${cover ? `<img class="schedule-cover" src="${escapeHTML(cover)}" alt="" width="480" height="200" loading="${index === 0 ? 'eager' : 'lazy'}" decoding="async" referrerpolicy="no-referrer" data-fallback="${asset('assets/portada-no-disponible.svg')}">` : ''}</div>
      <div class="schedule-heading"><h2 id="titulo-dia-${index + 1}">${DAYS[index]}</h2><span class="schedule-count">${items.length} ${items.length === 1 ? 'estreno' : 'estrenos'}</span></div>
      ${items.length ? `<ul>${items.map(rowHTML).join('')}</ul>` : '<p>Sin estrenos registrados.</p>'}
    </section>`;
  }).join('');
  return `<nav class="breadcrumbs wrap schedule-breadcrumbs" aria-label="Ruta de navegación"><a href="${href('')}">Temporadas</a><span aria-hidden="true">/</span><a href="${href(route)}">Invierno 2027</a><span aria-hidden="true">/</span><span aria-current="page">Horarios</span></nav>
  <div class="intro wrap schedule-intro"><div><p class="intro-label">Invierno 2027</p><h1><span class="schedule-title-wide">Horarios de anime</span><span class="schedule-title-compact">Invierno 2027</span></h1><p class="months">Horario Semanal</p></div></div>
  ${weeklyNavigation(data, '', asset, escapeHTML)}
  <main id="catalogo" class="wrap schedule" tabindex="-1">
    <p class="schedule-note">Las fechas corresponden al estreno de cada título según el calendario de Invierno 2027.</p>
    <div class="schedule-grid">${sections}</div>
    <div class="schedule-grid schedule-extra">
      <section class="schedule-day" id="sin-fecha" tabindex="-1" aria-labelledby="sin-fecha-titulo"><h2 id="sin-fecha-titulo">Fecha por anunciar</h2><ul>${pending.map(item => rowHTML(item)).join('')}</ul></section>
      ${outside.length ? `<section class="schedule-day" aria-labelledby="fuera-de-temporada"><h2 id="fuera-de-temporada">Fuera de la ventana de invierno</h2><ul>${outside.map(item => rowHTML(item)).join('')}</ul></section>` : ''}
    </div><p><a href="${href(route)}">Volver al catálogo de Invierno 2027</a></p>
  </main>`;
}
