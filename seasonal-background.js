/* Anime.js v4 aporta un único reloj para todas las partículas; no se crean bucles por ficha. */
const SEASONAL_CONFIG = {
  spring: { type: 'sakura', svg: ['assets/seasonal/sakura.svg'], count: 24, gravity: 5, fallSpeed: [16, 28], wind: { intensity: 16, direction: 1 }, rotation: [-24, 30], scale: [0.55, 1], size: [10, 18], opacity: [0.24, 0.48], turbulence: 12, flip: true },
  summer: { type: 'green-leaf', svg: ['assets/seasonal/leaf-green.svg'], count: 18, gravity: 3, fallSpeed: [10, 20], wind: { intensity: 22, direction: 1 }, rotation: [-16, 24], scale: [0.6, 1], size: [9, 17], opacity: [0.2, 0.42], turbulence: 8, flip: true },
  autumn: { type: 'autumn-leaf', svg: ['assets/seasonal/leaf-red.svg', 'assets/seasonal/leaf-orange.svg', 'assets/seasonal/leaf-gold.svg'], count: 22, gravity: 8, fallSpeed: [20, 38], wind: { intensity: 26, direction: -1 }, rotation: [-44, 54], scale: [0.5, 1], size: [10, 18], opacity: [0.25, 0.5], turbulence: 18, flip: true },
  winter: { type: 'snow', svg: ['assets/seasonal/snow.svg'], count: 28, gravity: 3, fallSpeed: [12, 23], wind: { intensity: 9, direction: 1 }, rotation: [-9, 12], scale: [0.45, 1], size: [7, 15], opacity: [0.26, 0.56], turbulence: 7, flip: false }
};

const SEASONAL_FIELDS = {
  density: { label: 'Densidad', min: 0, max: 800, step: 10, unit: '%', initial: 400 },
  fallSpeed: { label: 'Velocidad de caída', min: 0, max: 400, step: 10, unit: '%', initial: 200 },
  wind: { label: 'Intensidad del viento', min: 0, max: 400, step: 10, unit: '%', initial: 200 },
  direction: { label: 'Dirección del viento', min: -180, max: 180, step: 1, unit: '°', initial: 0 },
  size: { label: 'Tamaño', min: 25, max: 300, step: 5, unit: '%', initial: 150 },
  opacity: { label: 'Opacidad', min: 0, max: 100, step: 1, unit: '%', initial: 80 },
  turbulence: { label: 'Turbulencia', min: 0, max: 100, step: 1, unit: '%', initial: 40 },
  rotation: { label: 'Rotación', min: 0, max: 300, step: 5, unit: '%', initial: 100 },
  gusts: { label: 'Ráfagas de viento', min: 0, max: 100, step: 1, unit: '%', initial: 50 },
  blur: { label: 'Desenfoque', min: 0, max: 5, step: 0.1, unit: ' px', initial: 0.5 }
};
const SEASONAL_LAYERS = [
  { name: 'far', scale: 0.65, speed: 0.5, opacity: 0.6, blur: 1 },
  { name: 'middle', scale: 0.9, speed: 0.8, opacity: 0.8, blur: 0.6 },
  { name: 'near', scale: 1.2, speed: 1.15, opacity: 1, blur: 0.2 }
];
const SEASONAL_FLAT_LAYER = { name: 'flat', scale: 1, speed: 1, opacity: 1, blur: 1 };

class SeasonalBackground {
  constructor(container, { season = 'winter', config = SEASONAL_CONFIG } = {}) {
    if (!(container instanceof HTMLElement)) throw new TypeError('Se requiere un contenedor para el fondo');
    this.container = container; this.config = config;
    this.assetBase = document.body.dataset.assetsBase || '';
    this.storageKey = 'anime-seasonal-settings-v1'; this.settingsBySeason = this.readSettings();
    this.particles = []; this.timer = null; this.userPaused = false; this.destroyed = false;
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.mobile = matchMedia('(max-width: 720px)');
    this.onVisibility = () => this.syncPlayback();
    this.onMotion = () => { this.rebuild(); this.emit(); };
    this.onResize = () => {
      clearTimeout(this.resizeTimeout);
      this.resizeTimeout = setTimeout(() => {
        const oldWidth = this.width, oldHeight = this.height;
        this.width = innerWidth; this.height = innerHeight;
        if (oldWidth && oldHeight) for (const p of this.particles) {
          p.x *= this.width / oldWidth; p.y *= this.height / oldHeight;
          p.origin.x *= this.width / oldWidth; p.origin.y *= this.height / oldHeight;
        }
        this.adjustCount(); this.syncPlayback();
      }, 180);
    };
    document.addEventListener('visibilitychange', this.onVisibility);
    this.reducedMotion.addEventListener('change', this.onMotion);
    window.addEventListener('resize', this.onResize);
    try { this.setSeason(season); } catch (error) { this.destroy(); throw error; }
  }
  defaults(season) {
    const settings = Object.fromEntries(Object.entries(SEASONAL_FIELDS).map(([key, field]) => [key, field.initial]));
    settings.direction = this.config[season].wind.direction < 0 ? 180 : 0;
    return { ...settings, dynamicWind: true, depth: true, enabled: true };
  }
  sanitize(values, fallback) {
    const result = { ...fallback };
    if (!values || typeof values !== 'object' || Array.isArray(values)) return result;
    for (const [key, field] of Object.entries(SEASONAL_FIELDS)) {
      if (typeof values[key] === 'number' && Number.isFinite(values[key])) result[key] = Math.min(field.max, Math.max(field.min, values[key]));
    }
    for (const key of ['dynamicWind', 'depth', 'enabled']) if (typeof values[key] === 'boolean') result[key] = values[key];
    return result;
  }
  readSettings() {
    let stored;
    try { stored = JSON.parse(localStorage.getItem(this.storageKey)); } catch {}
    return Object.fromEntries(Object.keys(this.config).map(season => [season, this.sanitize(stored?.version === 1 ? stored.seasons?.[season] : null, this.defaults(season))]));
  }
  get settings() { return this.settingsBySeason[this.season]; }
  emit() { this.container.dispatchEvent(new CustomEvent('seasonalchange')); }
  setSeason(season) {
    if (this.destroyed) throw new Error('El fondo ya fue destruido');
    if (!Object.hasOwn(this.config, season)) throw new RangeError(`Estación desconocida: ${season}`);
    this.season = season; this.container.dataset.season = season;
    this.rebuild(); this.emit();
  }
  updateSettings(values) {
    if (this.destroyed) return;
    this.settingsBySeason[this.season] = this.sanitize(values, this.settings);
    this.adjustCount();
    if (values && ['size', 'opacity', 'blur', 'depth'].some(key => Object.hasOwn(values, key))) {
      for (const particle of this.particles) this.styleParticle(particle);
    }
    this.render(0); this.syncPlayback(); this.emit();
  }
  resetSettings() { this.updateSettings(this.defaults(this.season)); }
  saveSettings() {
    try { localStorage.setItem(this.storageKey, JSON.stringify({ version: 1, seasons: this.settingsBySeason })); return true; }
    catch { return false; }
  }
  exportSettings() { return { version: 1, season: this.season, settings: { ...this.settings } }; }
  clear() { this.timer?.cancel(); this.timer = null; this.particles = []; this.container.replaceChildren(); }
  rebuild() {
    this.clear();
    if (this.destroyed || this.reducedMotion.matches || !window.anime?.createTimer) return;
    this.width = innerWidth; this.height = innerHeight; this.previousTime = null; this.elapsed = 0;
    this.gust = 1; this.gustTarget = 1; this.nextGust = this.random(1, 4);
    this.adjustCount(); this.render(0);
    // Un solo reloj Anime.js para partículas, viento y turbulencias.
    this.timer = anime.createTimer({ autoplay: false, frameRate: 30, onUpdate: timer => {
      const now = timer.currentTime;
      const dt = this.previousTime === null ? 0 : Math.max(0, Math.min((now - this.previousTime) / 1000, 0.05));
      this.previousTime = now; this.elapsed += dt; this.render(dt);
    } });
    this.syncPlayback();
  }
  random(min, max) { return min + Math.random() * (max - min); }
  layer(particle) { return this.settings.depth ? SEASONAL_LAYERS[particle.layerIndex] : SEASONAL_FLAT_LAYER; }
  adjustCount() {
    if (this.destroyed || this.reducedMotion.matches) return;
    const cfg = this.config[this.season];
    const count = Math.round(cfg.count * this.settings.density / 100 * (this.mobile.matches ? 0.43 : 1));
    while (this.particles.length > count) this.particles.pop().image.remove();
    while (this.particles.length < count) {
      const image = document.createElement('img');
      image.className = 'seasonal-particle'; image.alt = ''; image.draggable = false;
      image.src = `${this.assetBase}/${cfg.svg[Math.floor(Math.random() * cfg.svg.length)]}`;
      const p = { image, baseSize: this.random(...cfg.size), baseScale: this.random(...cfg.scale), baseSpeed: this.random(...cfg.fallSpeed), spin: this.random(...cfg.rotation), layerIndex: Math.floor(this.random(0, 3)), alpha: this.random(0.85, 1), phase: this.random(0, Math.PI * 2), frequency: this.random(0.35, 1.05), rotation: this.random(0, 360), flipAngle: this.random(0, Math.PI * 2) };
      this.styleParticle(p); this.spawn(p, true);
      this.particles.push(p); this.container.append(image);
    }
  }
  styleParticle(p) {
    const layer = this.layer(p), s = this.settings;
    p.scale = p.baseScale * s.size / 100 * layer.scale;
    p.image.width = p.image.height = p.baseSize;
    p.image.style.opacity = s.opacity / 100 * layer.opacity * p.alpha;
    const blur = s.blur * layer.blur;
    p.image.style.filter = blur ? `blur(${blur.toFixed(2)}px)` : 'none';
    p.image.dataset.depth = layer.name;
  }
  windVector() {
    const s = this.settings, cfg = this.config[this.season];
    const variation = s.dynamicWind ? Math.sin(this.elapsed * 0.19) * s.gusts / 100 * 0.18 : 0;
    const angle = s.direction * Math.PI / 180 + variation;
    const speed = cfg.wind.intensity * s.wind / 100 * (s.dynamicWind ? 1 + (this.gust - 1) * s.gusts / 100 : 1);
    return { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed };
  }
  spawn(p, prewarm = false) {
    const layer = this.layer(p), wind = this.windVector();
    p.vx = wind.x * layer.speed; p.vy = (p.baseSpeed * this.settings.fallSpeed / 100 + wind.y) * layer.speed;
    const margin = 128;
    const side = Math.random() < Math.abs(p.vx) / (Math.abs(p.vx) + Math.abs(p.vy) + 1);
    if (side) { p.x = p.vx >= 0 ? -margin : this.width + margin; p.y = this.random(0, this.height); }
    else { p.x = this.random(0, this.width); p.y = p.vy >= 0 ? -margin : this.height + margin; }
    p.origin = { x: p.x, y: p.y }; p.age = 0; p.entered = false;
    // Precalentar reparte edades iniciales; toda emisión y reciclaje nacen fuera de pantalla.
    if (prewarm) {
      p.x = this.random(0, this.width); p.y = this.random(0, this.height);
      const fromX = p.vx > 0 ? (p.x + margin) / p.vx : p.vx < 0 ? (p.x - this.width - margin) / p.vx : Infinity;
      const fromY = p.vy > 0 ? (p.y + margin) / p.vy : p.vy < 0 ? (p.y - this.height - margin) / p.vy : Infinity;
      const age = Math.min(fromX, fromY);
      if (Number.isFinite(age)) p.origin = { x: p.x - p.vx * age, y: p.y - p.vy * age };
      p.entered = true;
    }
  }
  render(dt) {
    const cfg = this.config[this.season], s = this.settings;
    if (!s) return;
    if (s.dynamicWind && this.elapsed >= this.nextGust) {
      this.gustTarget = 1 + this.random(-0.75, 1.25);
      this.nextGust = this.elapsed + this.random(1.5, 5.5);
    }
    this.gust += (this.gustTarget - this.gust) * (1 - Math.exp(-dt * 0.7));
    const wind = this.windVector(), turbulence = cfg.turbulence * s.turbulence / 100;
    for (const p of this.particles) {
      const layer = this.layer(p), phase = this.elapsed * p.frequency + p.phase;
      const vx = (wind.x + Math.sin(phase) * turbulence + Math.sin(phase * 0.37 + p.phase) * turbulence * 0.4) * layer.speed;
      const vy = (p.baseSpeed * s.fallSpeed / 100 * (1 + Math.sin(phase * 0.43) * s.turbulence / 100 * 0.12) + wind.y) * layer.speed;
      const settle = 1 - Math.exp(-dt * (0.6 + cfg.gravity / 10));
      p.vx += (vx - p.vx) * settle; p.vy += (vy - p.vy) * settle;
      p.x += p.vx * dt; p.y += p.vy * dt; p.age += dt;
      p.rotation += p.spin * s.rotation / 100 * dt; p.flipAngle += p.frequency * s.rotation / 100 * dt;
      const inside = p.x >= -128 && p.x <= this.width + 128 && p.y >= -128 && p.y <= this.height + 128;
      if (inside) p.entered = true;
      if ((!inside && p.entered) || (!p.entered && p.age > 15)) this.spawn(p);
      const flip = cfg.flip ? Math.cos(p.flipAngle) : 1;
      const sway = Math.sin(phase) * turbulence * s.rotation / 100;
      p.image.style.transform = `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,0) rotate(${(p.rotation + sway).toFixed(2)}deg) scale(${(p.scale * flip).toFixed(3)},${p.scale.toFixed(3)})`;
    }
  }
  syncPlayback() {
    this.container.hidden = this.reducedMotion.matches || !this.settings.enabled;
    if (!this.timer) return;
    const paused = this.userPaused || document.hidden || this.reducedMotion.matches || !this.settings.enabled || !this.particles.length || this.settings.opacity === 0;
    if (paused) { this.timer.pause(); this.previousTime = null; }
    else if (this.timer.paused) { this.previousTime = null; this.timer.resume(); }
  }
  pause() { this.userPaused = true; this.syncPlayback(); this.emit(); }
  resume() { this.userPaused = false; this.syncPlayback(); this.emit(); }
  destroy() {
    this.destroyed = true; clearTimeout(this.resizeTimeout); this.clear();
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.reducedMotion.removeEventListener('change', this.onMotion);
    window.removeEventListener('resize', this.onResize);
  }
}
window.SeasonalBackground = SeasonalBackground;
window.SEASONAL_CONFIG = SEASONAL_CONFIG;
window.SEASONAL_FIELDS = SEASONAL_FIELDS;

