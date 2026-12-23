import { editionLabel, format } from './locales.mjs';

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function premiere(anime, year, firstMonth) {
  const parts = (anime.scheduleBroadcast?.date ?? anime.releaseDate)?.match(/^(\d{1,2}) d(?:e)? (\p{L}+)(?: (?:de )?(\d{4}))?$/u);
  if (!parts) return null;
  const month = MONTHS.indexOf(parts[2]);
  const day = Number(parts[1]);
  const date = new Date(Date.UTC(Number(parts[3] ?? (firstMonth === 0 && month === 11 ? year - 1 : year)), month, day));
  return month >= 0 && date.getUTCDate() === day ? date : null;
}

export function groupedPremieres(data, firstMonth) {
  const start = Date.UTC(data.year, firstMonth === 0 ? -1 : firstMonth, 1);
  const end = Date.UTC(data.year, firstMonth + 3, 1);
  const rows = data.entries.map(anime => ({ anime, date: premiere(anime, data.year, firstMonth) }));
  const groups = Array.from({ length: 7 }, () => []);
  const pending = [], outside = [];
  for (const row of rows) {
    const { date } = row;
    if (!date) pending.push(row);
    else if (date >= end || date < start) outside.push(row);
    else groups[(date.getUTCDay() + 6) % 7].push(row);
  }

  for (const group of groups) group.sort((a, b) => a.date - b.date);
  return { groups, pending, outside, hasDates: groups.some(group => group.length > 0) };
}

function dayCover(items) {
  return items.find(({ anime }) => anime.imageUrl)?.anime.imageUrl;
}

export function weeklyNavigation(groups, target, asset, image, t) {
  const shortDays = t.shortDays.split('|');
  const links = t.days.split('|').map((day, index) => {
    const cover = dayCover(groups[index]);
    return `<a href="${target}#dia-${index + 1}" aria-label="${day}">
      <span class="week-day-full">${day}</span><span class="week-day-short" aria-hidden="true">${shortDays[index]}</span>
      <span class="week-preview" aria-hidden="true">${cover ? `<img ${image(cover)} alt="" width="48" height="66" loading="lazy" fetchpriority="low" decoding="async" referrerpolicy="no-referrer" data-fallback="${asset('assets/portada-no-disponible.svg')}">` : ''}</span>
    </a>`;
  }).join('');
  return `<nav class="categories wrap schedule-nav${target ? ' catalog-week' : ''}" aria-label="${t.daysNav}">${links}<a class="week-pending" href="${target}#sin-fecha">${t.pending}</a></nav>`;
}

export function seasonSchedule({ groups, pending, outside, hasDates }, seasonName, route, href, asset, image, escapeHTML, t, locale) {
  const days = t.days.split('|');
  const dateLabel = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const formatDate = date => `<time datetime="${date.toISOString().slice(0, 10)}">${dateLabel.format(date)}</time>`;
  const rowHTML = ({ anime, date }) => {
    const broadcast = anime.scheduleBroadcast;
    const details = broadcast ? `<a class="schedule-broadcast" href="${escapeHTML(broadcast.source)}">${escapeHTML(broadcast.label)}</a>` : '';
    return `<li><div class="schedule-entry"><a href="${href(route)}#anime-${anime.sourceOrder}">${escapeHTML(anime.displayTitle)}${anime.edition ? ` <span class="schedule-edition">· ${escapeHTML(editionLabel(anime.edition, locale, true))}</span>` : ''}</a>${date ? formatDate(date) : ''}</div>${details}</li>`;
  };
  const sections = groups.map((items, index) => {
    const cover = dayCover(items);
    return `<section class="schedule-day" id="dia-${index + 1}" tabindex="-1" aria-labelledby="titulo-dia-${index + 1}">
      <div class="schedule-cover-frame" aria-hidden="true">${cover ? `<img class="schedule-cover" ${image(cover, '(max-width: 760px) calc(100vw - 32px), 350px')} alt="" width="480" height="200" loading="${index === 0 ? 'eager' : 'lazy'}" decoding="async" referrerpolicy="no-referrer" data-fallback="${asset('assets/portada-no-disponible.svg')}">` : ''}</div>
      <div class="schedule-heading"><h2 id="titulo-dia-${index + 1}">${days[index]}</h2><span class="schedule-count">${items.length} ${items.length === 1 ? t.premiere : t.premieres}</span></div>
      ${items.length ? `<ul>${items.map(rowHTML).join('')}</ul>` : `<p>${t.noPremieres}</p>`}
    </section>`;
  }).join('');
  return `<nav class="breadcrumbs wrap schedule-breadcrumbs" aria-label="${t.breadcrumbs}"><a href="${href('')}">${t.seasons}</a><span aria-hidden="true">/</span><a href="${href(route)}">${seasonName}</a><span aria-hidden="true">/</span><span aria-current="page">${t.scheduleNav}</span></nav>
  <div class="intro wrap schedule-intro"><div><p class="intro-label">${seasonName}</p><h1>${t.schedule}</h1></div></div>
  ${hasDates ? weeklyNavigation(groups, '', asset, image, t) : ''}
  <main id="catalogo" class="wrap schedule" tabindex="-1">
    ${hasDates ? `<p class="schedule-note">${format(t.scheduleNote, { season: seasonName })}</p>` : ''}
    ${hasDates ? `<div class="schedule-grid">${sections}</div>` : `<p class="schedule-note">${t.scheduleCollecting}</p>`}
    <div class="schedule-grid schedule-extra">
      <section class="schedule-day" id="sin-fecha" tabindex="-1" aria-labelledby="sin-fecha-titulo"><h2 id="sin-fecha-titulo">${t.pendingDate}</h2>${pending.length ? `<ul>${pending.map(rowHTML).join('')}</ul>` : `<p>${t.noPending}</p>`}</section>
      ${outside.length ? `<section class="schedule-day" aria-labelledby="fuera-de-temporada"><h2 id="fuera-de-temporada">${format(t.scheduleOutside, { season: seasonName })}</h2><ul>${outside.map(item => rowHTML(item)).join('')}</ul></section>` : ''}
    </div><p><a href="${href(route)}">${format(t.scheduleBack, { season: seasonName })}</a></p>
  </main>`;
}
