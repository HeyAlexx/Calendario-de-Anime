
const carousel = document.querySelector('.week-hero');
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
  rotationButton.setAttribute('aria-label', enabled ? 'Pausar reproducción' : 'Reproducir diapositivas');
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
  if (manual) announcement.textContent = `${current + 1} de ${slides.length}. ${slides[current].dataset.title}`;
}

function navigate(index) {
  goTo(index);
  scheduleNext();
}

controls.hidden = false;
rotationButton.addEventListener('click', () => setRotation(!rotationEnabled));
carousel.addEventListener('pointerenter', event => {
  if (event.pointerType !== 'mouse') return;
  pointerOver = true;
  scheduleNext();
});
carousel.addEventListener('pointerleave', event => {
  if (event.pointerType !== 'mouse') return;
  pointerOver = false;
  scheduleNext();
});
carousel.addEventListener('focusin', event => {
  if (event.target.matches(':focus-visible')) setRotation(false);
});
document.addEventListener('visibilitychange', scheduleNext);
reducedMotion.addEventListener('change', event => {
  if (event.matches) setRotation(false);
});
controls.querySelector('[data-prev]').addEventListener('click', () => navigate(current - 1));
controls.querySelector('[data-next]').addEventListener('click', () => navigate(current + 1));
dots.forEach((dot, index) => dot.addEventListener('click', () => navigate(index)));
controls.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    navigate(current + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});

setRotation(rotationEnabled);
