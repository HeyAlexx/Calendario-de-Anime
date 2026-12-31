export const LOCALES = [
  { id: 'es', path: '', short: 'ES', label: 'Español', flag: 'es', og: 'es_ES' },
  { id: 'en', path: 'en/', short: 'EN', label: 'English', flag: 'gb', og: 'en_US' },
  { id: 'pt-BR', path: 'pt-br/', short: 'PT', label: 'Português (Brasil)', flag: 'br', og: 'pt_BR' }
];

const labels = {
  winter: ['Invierno', 'Winter', 'Inverno'], spring: ['Primavera', 'Spring', 'Primavera'],
  summer: ['Verano', 'Summer', 'Verão'], autumn: ['Otoño', 'Fall', 'Outono'],
  unclassified: ['Por clasificar', 'To be classified', 'A classificar'],
  unclassifiedDescription: ['Estrenos confirmados para el año, sin mes o temporada definida.', 'Confirmed premieres for the year, without a specific month or season.', 'Estreias confirmadas para o ano, sem mês ou temporada definida.'],
  unclassifiedMeta: ['Series, películas y especiales de anime anunciados para {year} que todavía esperan mes o temporada de estreno.', 'Browse anime series, films, and specials announced for {year} that are still awaiting a premiere month or season.', 'Veja séries, filmes e especiais de anime anunciados para {year} que ainda aguardam mês ou temporada de estreia.'],
  unclassifiedView: ['Ver estrenos', 'View premieres', 'Ver estreias'],
  confirming: ['Confirmando', 'Confirming', 'Confirmando'],
  confirmingPreview: ['Primeros títulos de la lista', 'First titles on the list', 'Primeiros títulos da lista'],
  confirmingAnime36: ['Alya · T2', 'Alya · S2', 'Alya · T2'],
  confirmingAnime37: ['Mushoku Tensei · T3, parte 2', 'Mushoku Tensei · S3, Part 2', 'Mushoku Tensei · T3, parte 2'],
  confirmingAnime38: ['Gachiakuta · T2', 'Gachiakuta · S2', 'Gachiakuta · T2'],
  gachiakutaArt: ['Ilustración de Kei Urana para el anuncio de la segunda temporada', 'Kei Urana’s illustration for the season two announcement', 'Ilustração de Kei Urana para o anúncio da segunda temporada'],
  months: ['Enero|Febrero|Marzo|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre',
    'January|February|March|April|May|June|July|August|September|October|November|December',
    'Janeiro|Fevereiro|Março|Abril|Maio|Junho|Julho|Agosto|Setembro|Outubro|Novembro|Dezembro'],
  days: ['Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo',
    'Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday',
    'Segunda-feira|Terça-feira|Quarta-feira|Quinta-feira|Sexta-feira|Sábado|Domingo'],
  shortDays: ['Lun|Mar|Mié|Jue|Vie|Sáb|Dom', 'Mon|Tue|Wed|Thu|Fri|Sat|Sun', 'Seg|Ter|Qua|Qui|Sex|Sáb|Dom'],
  language: ['Idioma', 'Language', 'Idioma'],
  home: ['Inicio', 'Home', 'Início'], seasons: ['Temporadas', 'Seasons', 'Temporadas'],
  directory: ['Temporadas de anime', 'Anime Seasons', 'Temporadas de anime'],
  directoryIntro: ['Estrenos de anime en Japón, organizados por temporada.', 'Japanese anime premieres, organized by season.', 'Estreias de anime no Japão, organizadas por temporada.'],
  homeTitle: ['Calendario de Anime por Temporadas', 'Seasonal Anime Calendar', 'Calendário de anime por temporada'],
  homeDescription: ['Explora las temporadas de Anime Calendar: estrenos de anime, fechas, sinopsis, estudios, películas y especiales.', 'Explore Anime Calendar for seasonal anime premieres, release dates, synopses, studios, films, and specials.', 'Explore o Anime Calendar para ver estreias por temporada, datas, sinopses, estúdios, filmes e especiais.'],
  homeEditorialLabel: ['Calendario de anime', 'Anime calendar', 'Calendário de anime'],
  homeEditorialTitle: ['Estrenos de {season}', '{season} Anime Premieres', 'Estreias do {season}'],
  homeEditorialIntro: ['Descubre qué series, películas y especiales se estrenan en Japón y consulta su fecha de estreno.', 'Find out which anime series, films, and specials are premiering in Japan and check their release dates.', 'Descubra quais séries, filmes e especiais de anime estreiam no Japão e confira as datas de estreia.'],
  homeEditorialAction: ['Ver {season}', 'Explore {season}', 'Ver {season}'],
  homeExploreSeasons: ['Explorar temporadas', 'Explore seasons', 'Explorar temporadas'],
  releaseTitle: ['Estrenos de anime', 'Anime premieres', 'Estreias de anime'],
  catalogTitle: ['Estrenos de Anime: {season}', 'Anime Premieres: {season}', 'Estreias de anime: {season}'],
  catalogDescription: ['Consulta los estrenos de anime de {season}: fechas, sinopsis, estudios, películas y especiales.', 'See anime premieres for {season}, including release dates, synopses, studios, films, and specials.', 'Confira as estreias de anime de {season}: datas, sinopses, estúdios, filmes e especiais.'],
  catalogIntro: ['Series, cortos, películas y especiales.', 'Series, shorts, films, and specials.', 'Séries, curtas, filmes e especiais.'],
  viewSeasons: ['Ver temporadas', 'View seasons', 'Ver temporadas'],
  collecting: ['Recopilando Datos', 'Gathering data', 'Coletando dados'],
  premiere: ['estreno', 'premiere', 'estreia'], premieres: ['estrenos', 'premieres', 'estreias'],
  season: ['Temporada', 'Season', 'Temporada'],
  TV: ['Series de televisión', 'TV series', 'Séries de TV'],
  SHORT: ['Cortos', 'Shorts', 'Curtas'], MOVIE: ['Películas', 'Films', 'Filmes'],
  SPECIAL: ['OVAs, ONAs y especiales', 'OVAs, ONAs, and specials', 'OVAs, ONAs e especiais'],
  filmNote: ['Fechas de estreno en Japón, según la fuente.', 'Japanese release dates, as reported by the source.', 'Datas de estreia no Japão, conforme a fonte.'],
  studioUnknown: ['Estudio no indicado', 'Studio not listed', 'Estúdio não informado'],
  official: ['Anuncio oficial', 'Official announcement', 'Anúncio oficial'],
  cover: ['Portada de {title}', 'Cover for {title}', 'Capa de {title}'],
  coverMissing: ['Portada de {title} disponible próximamente', 'Cover for {title} coming soon', 'Capa de {title} disponível em breve'],
  coverSoon: ['Pronto', 'Coming soon', 'Em breve'],
  readMore: ['Leer más', 'Read more', 'Leia mais'], readLess: ['Leer menos', 'Read less', 'Leia menos'],
  readAbout: ['{action} sobre {title}', '{action} about {title}', '{action} sobre {title}'],
  pending: ['Por anunciar', 'To be announced', 'A anunciar'],
  pendingDate: ['Fecha por anunciar', 'Date to be announced', 'Data a anunciar'],
  pendingDay: ['día por confirmar', 'day to be confirmed', 'dia a confirmar'],
  pendingSeason: ['mes y día por confirmar', 'month and day to be confirmed', 'mês e dia a confirmar'],
  categories: ['Categorías de estrenos', 'Premiere categories', 'Categorias de estreia'],
  breadcrumbs: ['Ruta de navegación', 'Breadcrumb', 'Caminho de navegação'],
  schedule: ['Horario Semanal', 'Weekly Schedule', 'Calendário semanal'],
  scheduleNav: ['Horarios', 'Schedules', 'Calendários'],
  scheduleFor: ['Horario semanal de {season}', '{season} weekly schedule', 'Calendário semanal de {season}'],
  scheduleTitle: ['Horario semanal de anime de {season}', '{season} Anime Weekly Schedule', 'Calendário semanal de anime de {season}'],
  scheduleDescription: ['Consulta el horario semanal de {season}: estrenos de anime de lunes a domingo, fechas y fichas de cada título.', 'See the {season} weekly anime schedule, with premiere dates from Monday to Sunday and links to each title.', 'Confira o calendário semanal de anime de {season}, com estreias de segunda a domingo, datas e fichas dos títulos.'],
  scheduleNote: ['Las fechas corresponden al estreno de cada título según el calendario de {season}.', 'Dates show each title’s premiere in the {season} calendar.', 'As datas indicam a estreia de cada título no calendário de {season}.'],
  scheduleCollecting: ['Recopilando datos. Todavía no hay estrenos con día confirmado.', 'Gathering data. No exact premiere dates have been confirmed yet.', 'Coletando dados. Ainda não há estreias com dia confirmado.'],
  scheduleBack: ['Volver al catálogo de {season}', 'Back to the {season} catalog', 'Voltar ao catálogo de {season}'],
  scheduleOutside: ['Fuera de la ventana de {season}', 'Outside the {season} release window', 'Fora do período de {season}'],
  daysNav: ['Días de estreno', 'Premiere days', 'Dias de estreia'],
  noPremieres: ['Sin estrenos registrados.', 'No premieres listed.', 'Nenhuma estreia registrada.'],
  noPending: ['Sin estrenos pendientes.', 'No pending premieres.', 'Nenhuma estreia pendente.'],
  skip: ['Ir al catálogo', 'Skip to catalog', 'Ir para o catálogo'],
  search: ['Buscar anime', 'Search anime', 'Buscar anime'],
  noMatches: ['Sin títulos que coincidan con la búsqueda.', 'No titles match your search.', 'Nenhum título corresponde à busca.'],
  oneMatch: ['título encontrado', 'title found', 'título encontrado'], manyMatches: ['títulos encontrados', 'titles found', 'títulos encontrados'],
  legal: ['Los derechos de las obras y sus materiales pertenecen a sus respectivos titulares y se utilizan únicamente con fines informativos.', 'Rights to the works and materials belong to their respective owners. Materials appear for informational purposes.', 'Os direitos das obras e dos materiais pertencem aos respectivos titulares. Os materiais são usados apenas para fins informativos.'],
  errorTitle: ['Página no encontrada', 'Page not found', 'Página não encontrada'],
  errorBody: ['Vuelve al inicio o busca un anime en el catálogo.', 'Return home or search the anime catalog.', 'Volte ao início ou busque um anime no catálogo.'],
  errorDescription: ['Vuelve al índice de temporadas de Anime Calendar.', 'Return to the Anime Calendar season directory.', 'Volte ao índice de temporadas do Anime Calendar.'],
  errorActions: ['Opciones de la página no encontrada', 'Page not found options', 'Opções da página não encontrada'],
  backHome: ['Volver al inicio', 'Back to home', 'Voltar ao início'],
  socialAlt: ['Mascota oficial de Anime Calendar by Code Alex con el logotipo rosa y violeta', 'Anime Calendar by Code Alex mascot with the pink and purple logo', 'Mascote oficial do Anime Calendar by Code Alex com o logotipo rosa e roxo'],
  darkTheme: ['Tema oscuro', 'Dark theme', 'Tema escuro'],
  switchLight: ['Cambiar a tema claro', 'Switch to light theme', 'Mudar para o tema claro'],
  switchDark: ['Cambiar a tema oscuro', 'Switch to dark theme', 'Mudar para o tema escuro'],
  pause: ['Pausar fondo', 'Pause background', 'Pausar fundo'], resume: ['Reanudar fondo', 'Resume background', 'Retomar fundo'],
  ambientSettings: ['Ajustes del fondo', 'Background settings', 'Configurações do fundo'],
  ambientTitle: ['Fondo ambiental', 'Ambient background', 'Fundo ambiente'],
  ambientClose: ['Cerrar ajustes del fondo', 'Close background settings', 'Fechar configurações do fundo'],
  ambientSeason: ['Estación de prueba', 'Preview season', 'Prévia da estação'],
  dynamicWind: ['Viento dinámico', 'Dynamic wind', 'Vento dinâmico'],
  depth: ['Profundidad ambiental', 'Ambient depth', 'Profundidade do ambiente'],
  enabled: ['Partículas activadas', 'Particles enabled', 'Partículas ativadas'],
  reduced: ['Tu sistema solicita movimiento reducido. El fondo permanece detenido.', 'Your system requests reduced motion. The background stays still.', 'Seu sistema solicita movimento reduzido. O fundo permanece estático.'],
  reset: ['Restaurar', 'Reset', 'Restaurar'], save: ['Guardar', 'Save', 'Salvar'], copy: ['Copiar JSON', 'Copy JSON', 'Copiar JSON'],
  resetLabel: ['Restaurar valores predeterminados de esta estación', 'Restore defaults for this season', 'Restaurar os padrões desta estação'],
  saveLabel: ['Guardar configuración de las estaciones', 'Save seasonal settings', 'Salvar as configurações das estações'],
  restored: ['Valores restaurados. Guarda para conservarlos.', 'Defaults restored. Save to keep them.', 'Padrões restaurados. Salve para mantê-los.'],
  saved: ['Configuración guardada.', 'Settings saved.', 'Configurações salvas.'],
  saveError: ['No se pudo guardar. El almacenamiento está bloqueado o lleno.', 'Could not save. Storage is blocked or full.', 'Não foi possível salvar. O armazenamento está bloqueado ou cheio.'],
  copied: ['JSON copiado.', 'JSON copied.', 'JSON copiado.'],
  copyLabel: ['Configuración JSON para copiar', 'JSON settings to copy', 'Configurações JSON para copiar'],
  copyHint: ['Copia el JSON seleccionado con Ctrl+C o el menú del dispositivo.', 'Copy the selected JSON using Ctrl+C or your device menu.', 'Copie o JSON selecionado com Ctrl+C ou pelo menu do dispositivo.'],
  density: ['Densidad', 'Density', 'Densidade'], fallSpeed: ['Velocidad de caída', 'Fall speed', 'Velocidade de queda'],
  wind: ['Intensidad del viento', 'Wind strength', 'Intensidade do vento'], direction: ['Dirección del viento', 'Wind direction', 'Direção do vento'],
  size: ['Tamaño', 'Size', 'Tamanho'], opacity: ['Opacidad', 'Opacity', 'Opacidade'],
  turbulence: ['Turbulencia', 'Turbulence', 'Turbulência'], rotation: ['Rotación', 'Rotation', 'Rotação'],
  gusts: ['Ráfagas de viento', 'Wind gusts', 'Rajadas de vento'], blur: ['Desenfoque', 'Blur', 'Desfoque'],
  Novela: ['Novela', 'Novel', 'Romance'], Otro: ['Otro', 'Other', 'Outro'],
  'Manga + Original': ['Manga + Original', 'Manga + Original', 'Mangá + Original'],
  Manga: ['Manga', 'Manga', 'Mangá'],
  'Mix Project': ['Mix Project', 'Multimedia project', 'Projeto multimídia']
};

export const language = index => Object.fromEntries(Object.entries(labels).map(([key, values]) => [key, values[index]]));
export const format = (pattern, values) => pattern.replace(/\{(\w+)\}/g, (_, key) => values[key]);
export function localizeEntry(anime, translations, locale) {
  const english = translations?.title?.en || anime.titleAlt;
  const displayTitle = translations?.title?.[locale] || (locale === 'es' ? anime.title : english) || anime.title;
  return {
    ...anime,
    displayTitle,
    displayAlternates: [...new Set([locale === 'en' ? anime.title : english, anime.titleJa].filter(title => title && title !== displayTitle))],
    displaySynopsis: translations?.synopsis?.[locale] || anime.synopsis,
    synopsisLanguage: translations?.synopsis?.[locale] ? locale : 'es'
  };
}

export function releaseLabel(anime, data, locale, t) {
  const input = anime.releaseDate;
  if (!input) return t.pending;
  if (data.season === 'unclassified') return `${data.year} · ${t.pendingSeason}`;
  if (locale === 'es') return input;
  const match = input.match(/^(\d{1,2}) d(?:e)? (\p{L}+)(?: (?:de )?(\d{4}))?$/u);
  const months = language(0).months.toLowerCase().split('|');
  const month = match ? months.indexOf(match[2]) : -1;
  if (month >= 0) {
    const year = Number(match[3] || (data.season === 'winter' && month === 11 ? data.year - 1 : data.year));
    const options = { month: 'long', day: 'numeric', timeZone: 'UTC', ...(match[3] ? { year: 'numeric' } : {}) };
    return new Intl.DateTimeFormat(locale, options).format(new Date(Date.UTC(year, month, Number(match[1]))));
  }
  if (anime.releaseMonth) {
    const name = t.months.split('|')[anime.releaseMonth - 1];
    const date = locale === 'en' ? `${name} ${data.year}` : `${name} de ${data.year}`;
    return input.includes('día por confirmar') ? `${date} · ${t.pendingDay}` : date;
  }
  if (input.includes('por confirmar')) return `${t[data.season]} ${data.year} · ${t.pendingSeason}`;
  return input;
}

export function editionLabel(edition, locale, compact = false) {
  if (!edition) return '';
  if (/^\d+$/.test(edition)) {
    const labels = { es: ['Temporada', 'T'], en: ['Season', 'S'], 'pt-BR': ['Temporada', 'T'] };
    return compact ? labels[locale][1] + edition : `${labels[locale][0]} ${edition}`;
  }
  return locale === 'en' ? edition.replace(/^Parte (\d+)/, 'Part $1').replace(/^Película$/, 'Film') : locale === 'pt-BR' ? edition.replace(/^Película$/, 'Filme') : edition;
}
