function startCarousel(carousel) {
  const scope = new AbortController();
  const options = { signal: scope.signal };
  const slides = [...carousel.querySelectorAll('.week-hero-slide')];
  const dots = [...carousel.querySelectorAll('[data-slide]')];
  const controls = carousel.querySelector('.week-hero-controls');
  const announcement = carousel.querySelector('.week-hero-announcement');
  const rotationButton = controls.querySelector('[data-rotation]');
  const rotationIcon = rotationButton.querySelector('span');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const slideDuration = 5000;
  let current = 0;
  let timer;
  let pointerOver = false;
  let rotationEnabled = !reducedMotion.matches;

  function scheduleNext() {
    clearTimeout(timer);
    if (rotationEnabled && !pointerOver && !document.hidden) {
      timer = setTimeout(() => {
        goTo(current + 1, false);
        scheduleNext();
      }, slideDuration);
    }
  }

  function setRotation(enabled) {
    rotationEnabled = enabled;
    rotationButton.setAttribute('aria-label', enabled ? rotationButton.dataset.pauseLabel : rotationButton.dataset.playLabel);
    rotationIcon.textContent = enabled ? 'Ⅱ' : '▶';
    scheduleNext();
  }

  function goTo(index, manual = true) {
    const next = (index + slides.length) % slides.length;
    if (next === current) return;
    slides[current].removeAttribute('data-active');
    slides[current].inert = true;
    dots[current].removeAttribute('aria-current');
    current = next;
    slides[current].setAttribute('data-active', '');
    const cover = slides[current].querySelector('img[data-src]');
    if (cover) {
      cover.srcset = cover.dataset.srcset;
      cover.src = cover.dataset.src;
      cover.removeAttribute('data-src');
    }
    slides[current].inert = false;
    dots[current].setAttribute('aria-current', 'true');
    if (manual) announcement.textContent = `${slides[current].getAttribute('aria-label')}. ${slides[current].dataset.title}`;
  }

  function navigate(index) {
    goTo(index);
    scheduleNext();
  }

  controls.hidden = false;
  rotationButton.addEventListener('click', () => setRotation(!rotationEnabled), options);
  carousel.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    pointerOver = true;
    scheduleNext();
  }, options);
  carousel.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    pointerOver = false;
    scheduleNext();
  }, options);
  carousel.addEventListener('focusin', event => {
    if (event.target.matches(':focus-visible')) setRotation(false);
  }, options);
  document.addEventListener('visibilitychange', scheduleNext, options);
  reducedMotion.addEventListener('change', event => {
    if (event.matches) setRotation(false);
  }, options);
  controls.querySelector('[data-prev]').addEventListener('click', () => navigate(current - 1), options);
  controls.querySelector('[data-next]').addEventListener('click', () => navigate(current + 1), options);
  dots.forEach((dot, index) => dot.addEventListener('click', () => navigate(index), options));
  controls.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      navigate(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  }, options);

  setRotation(rotationEnabled);
  return () => {
    clearTimeout(timer);
    scope.abort();
  };
}

const calendar = document.querySelector('[data-weekly-calendar]');
const carouselSlot = calendar.querySelector('[data-weekly-current]');
const initialCarousel = carouselSlot.firstElementChild.cloneNode(true);
const editions = [...calendar.querySelectorAll('template[data-activates-at]')]
  .map(template => ({ template, activatesAt: Date.parse(template.dataset.activatesAt) }))
  .sort((a, b) => a.activatesAt - b.activatesAt);
const previewWeek = calendar.hasAttribute('data-week-preview')
  ? new URLSearchParams(location.search).get('semana')
  : null;
const previewEdition = editions.find(edition => edition.template.dataset.week === previewWeek);
let activeEdition;
let stopCarousel;
let weekTimer;

function syncWeek() {
  const now = Date.now();
  const edition = previewEdition || editions.findLast(item => item.activatesAt <= now);
  if (!stopCarousel || edition !== activeEdition) {
    stopCarousel?.();
    if (edition || stopCarousel) carouselSlot.replaceChildren(edition ? edition.template.content.cloneNode(true) : initialCarousel.cloneNode(true));
    activeEdition = edition;
    stopCarousel = startCarousel(carouselSlot.querySelector('.week-hero'));
  }
  clearTimeout(weekTimer);
  const upcoming = !previewEdition && editions.find(item => item.activatesAt > now);
  if (upcoming) weekTimer = setTimeout(syncWeek, Math.min(upcoming.activatesAt - now, 2147483647));
}

document.addEventListener('visibilitychange', syncWeek);
syncWeek();
