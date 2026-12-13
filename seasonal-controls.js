class SeasonalControls {
  constructor(background, root) {
    this.background = background; this.root = root;
    this.trigger = root.querySelector('.ambient-settings');
    this.inputs = {}; this.outputs = {};
    this.abort = new AbortController();
    const listen = (node, event, handler) => node.addEventListener(event, handler, { signal: this.abort.signal });
    const make = (tag, className, text) => {
      const node = document.createElement(tag); if (className) node.className = className;
      if (text != null) node.textContent = text; return node;
    };
    this.panel = make('section', 'ambient-panel');
    this.panel.id = 'ambient-panel'; this.panel.hidden = true;
    this.panel.setAttribute('aria-labelledby', 'ambient-panel-title');
    const heading = make('div', 'ambient-panel-heading');
    const title = make('strong', '', 'Fondo ambiental'); title.id = 'ambient-panel-title';
    const close = make('button', 'ambient-close', '×'); close.type = 'button'; close.setAttribute('aria-label', 'Cerrar ajustes del fondo');
    heading.append(title, close); this.panel.append(heading);
    const seasonLabel = make('label', 'ambient-season', 'Estación de prueba');
    this.select = make('select'); this.select.id = 'ambient-season'; seasonLabel.htmlFor = this.select.id;
    for (const [value, label] of Object.entries({ spring: 'Primavera', summer: 'Verano', autumn: 'Otoño', winter: 'Invierno' })) {
      const option = make('option', '', label); option.value = value; this.select.append(option);
    }
    seasonLabel.append(this.select); this.panel.append(seasonLabel);
    for (const [key, field] of Object.entries(SEASONAL_FIELDS)) {
      const row = make('div', 'ambient-range');
      const label = make('label', '', field.label); label.htmlFor = `ambient-${key}`;
      const output = make('output'); output.htmlFor = label.htmlFor;
      const input = make('input'); input.id = label.htmlFor; input.type = 'range';
      input.min = field.min; input.max = field.max; input.step = field.step;
      this.inputs[key] = input; this.outputs[key] = output;
      row.append(label, output, input); this.panel.append(row);
      listen(input, 'input', () => background.updateSettings({ [key]: input.valueAsNumber }));
    }
    const switches = make('div', 'ambient-switches');
    for (const [key, text] of Object.entries({ dynamicWind: 'Viento dinámico', depth: 'Profundidad ambiental', enabled: 'Partículas activadas' })) {
      const label = make('label', 'ambient-switch'); const input = make('input');
      input.type = 'checkbox'; input.id = `ambient-${key}`; input.setAttribute('role', 'switch');
      this.inputs[key] = input; label.append(input, document.createTextNode(text)); switches.append(label);
      listen(input, 'change', () => background.updateSettings({ [key]: input.checked }));
    }
    this.panel.append(switches);
    this.motionNote = make('p', 'ambient-note', 'Tu sistema solicita movimiento reducido. El fondo permanece detenido.');
    this.panel.append(this.motionNote);
    const actions = make('div', 'ambient-actions');
    const reset = make('button', '', 'Restaurar'); const save = make('button', '', 'Guardar'); const copy = make('button', '', 'Copiar JSON');
    for (const button of [reset, save, copy]) button.type = 'button';
    reset.setAttribute('aria-label', 'Restaurar valores predeterminados de esta estación');
    save.setAttribute('aria-label', 'Guardar configuración de las estaciones');
    actions.append(reset, save, copy); this.panel.append(actions);
    this.status = make('p', 'ambient-status'); this.status.setAttribute('role', 'status'); this.panel.append(this.status);
    this.root.append(this.panel); this.trigger.hidden = false;
    listen(this.trigger, 'click', () => this.setOpen(this.panel.hidden));
    listen(close, 'click', () => this.setOpen(false, true));
    listen(document, 'pointerdown', event => { if (!this.panel.hidden && !root.contains(event.target)) this.setOpen(false); });
    listen(document, 'keydown', event => { if (event.key === 'Escape' && !this.panel.hidden) { event.preventDefault(); this.setOpen(false, true); } });
    listen(this.select, 'change', () => { background.setSeason(this.select.value); this.status.textContent = ''; });
    listen(reset, 'click', () => { background.resetSettings(); this.status.textContent = 'Valores restaurados. Guarda para conservarlos.'; });
    listen(save, 'click', () => { this.status.textContent = background.saveSettings() ? 'Configuración guardada.' : 'No se pudo guardar. El almacenamiento está bloqueado o lleno.'; });
    listen(copy, 'click', () => this.copy(copy));
    listen(background.container, 'seasonalchange', () => this.refresh());
    this.refresh();
  }
  refresh() {
    const s = this.background.settings;
    this.select.value = this.background.season;
    for (const [key, input] of Object.entries(this.inputs)) {
      if (input.type === 'checkbox') input.checked = s[key];
      else {
        input.value = s[key];
        const value = `${Number(s[key].toFixed(1))}${SEASONAL_FIELDS[key].unit}`;
        this.outputs[key].textContent = value; input.setAttribute('aria-valuetext', value);
      }
    }
    this.motionNote.hidden = !this.background.reducedMotion.matches;
  }
  setOpen(open, restoreFocus = false) {
    this.panel.hidden = !open; this.trigger.setAttribute('aria-expanded', String(open));
    if (open) this.select.focus();
    else if (restoreFocus) this.trigger.focus();
  }
  async copy(button) {
    const json = JSON.stringify(this.background.exportSettings(), null, 2);
    this.panel.querySelector('.ambient-copy')?.remove();
    try {
      await navigator.clipboard.writeText(json); this.status.textContent = 'JSON copiado.';
    } catch {
      // El fallback mantiene la copia disponible cuando Clipboard no tiene permiso.
      const area = document.createElement('textarea'); area.value = json; area.className = 'ambient-copy';
      area.setAttribute('aria-label', 'Configuración JSON para copiar'); area.readOnly = true;
      this.panel.append(area); area.focus(); area.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch {}
      if (copied) { area.remove(); button.focus(); this.status.textContent = 'JSON copiado.'; }
      else this.status.textContent = 'Copia el JSON seleccionado con Ctrl+C o el menú del dispositivo.';
    }
  }
  destroy() { this.abort.abort(); this.panel.remove(); this.trigger.hidden = true; this.trigger.setAttribute('aria-expanded', 'false'); }
}
window.SeasonalControls = SeasonalControls;
