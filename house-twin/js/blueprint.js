// ตัวควบคุมหน้าต่างแบบก่อสร้าง 2D รองรับหลายอาคาร: ซูม/แพน, พิมพ์เขียว/กระดาษขาว, วัดระยะ 2D, ซิงค์ 3D และส่งออก SVG
import { PLAN_SCALE as DEF_PLAN_SCALE, ELEV_SCALE as DEF_ELEV_SCALE } from './bp-arch.js';
import { SHEETS as DEF_SHEETS, renderSheetSVG as defRender } from './bp-struct.js';

export class BlueprintViewer {
  constructor({ hostEl, tabsEl, titleEl, onSelectPart, onSheetChange }) {
    this.hostEl = hostEl;
    this.tabsEl = tabsEl;
    this.titleEl = titleEl;
    this.onSelectPart = onSelectPart;
    this.onSheetChange = onSheetChange;

    this.house = null;
    this.meta = null;
    this.sheets = DEF_SHEETS;
    this.sheetId = 'S-101';
    this.theme = 'blueprint';
    this.measureOn = false;
    this.measurePts = [];
    this.hlPartId = null;
    this.hlPos = null;

    this.scale = 1;
    this.tx = 0;
    this.ty = 0;
    this.drag = null;

    this.renderTabs();
    this.bindPointer();
  }

  setHouse(houseModule) {
    this.house = houseModule;
    this.meta = houseModule.META;
    this.sheets = houseModule.SHEETS || DEF_SHEETS;
    if (!this.sheets.some((s) => s.id === this.sheetId)) this.sheetId = this.sheets[0].id;
    this.measurePts = [];
    this.hlPartId = null;
    this.hlPos = null;
    this.resetZoom();
    this.renderTabs();
    this.render();
  }

  setSheet(sheetId, triggerCallback = false) {
    this.sheetId = sheetId;
    this.measurePts = [];
    this.resetZoom();
    this.render();
    this.syncTabs();
    if (triggerCallback && this.onSheetChange) {
      const sh = this.sheets.find((x) => x.id === sheetId);
      if (sh) this.onSheetChange(sh);
    }
  }

  setTheme(theme) {
    this.theme = theme;
    this.hostEl.dataset.theme = theme;
  }

  toggleMeasure(force) {
    this.measureOn = force !== undefined ? force : !this.measureOn;
    this.measurePts = [];
    this.hostEl.classList.toggle('measuring', this.measureOn);
    this.drawMeasure();
    return this.measureOn;
  }

  highlightPart(partId, pos, autoSwitchSheet = null) {
    this.hlPartId = partId;
    this.hlPos = pos;
    if (autoSwitchSheet && autoSwitchSheet !== this.sheetId) {
      this.sheetId = autoSwitchSheet;
      this.syncTabs();
    }
    this.render();
  }

  resetZoom() {
    this.scale = 1;
    this.tx = 0;
    this.ty = 0;
    this.applyTransform();
  }

  zoomBy(factor) {
    this.scale = Math.min(4.5, Math.max(0.65, this.scale * factor));
    this.applyTransform();
  }

  applyTransform() {
    const svg = this.hostEl.querySelector('.cad-svg');
    if (svg) svg.style.transform = `translate(${this.tx}px, ${this.ty}px) scale(${this.scale})`;
  }

  renderTabs() {
    this.tabsEl.innerHTML = this.sheets
      .map(
        (s) =>
          `<button type="button" data-sheet="${s.id}" aria-pressed="${s.id === this.sheetId}">
            <span class="st-cat st-${s.cat.toLowerCase()}">${s.id}</span>
            <span class="st-title">${s.title}</span>
          </button>`
      )
      .join('');
    this.tabsEl.querySelectorAll('button').forEach((btn) => {
      btn.onclick = () => this.setSheet(btn.dataset.sheet, true);
    });
  }

  syncTabs() {
    this.tabsEl.querySelectorAll('button').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.sheet === this.sheetId));
    });
  }

  render() {
    if (!this.meta) return;
    const sheet = this.sheets.find((x) => x.id === this.sheetId) || this.sheets[0];
    this.titleEl.textContent = `${sheet.id} · ${sheet.title}`;
    this.hostEl.dataset.theme = this.theme;
    const renderFn = this.house?.renderBlueprint || defRender;
    this.hostEl.innerHTML = renderFn(this.meta, this.sheetId, this.hlPartId, this.hlPos);
    if (this.hlPartId) {
      this.hostEl.querySelectorAll(`[data-part="${this.hlPartId}"]`).forEach((el) => el.classList.add('cad-active'));
    }
    this.applyTransform();
    this.drawMeasure();
  }

  clientToSvg(clientX, clientY) {
    const svg = this.hostEl.querySelector('.cad-svg');
    if (!svg) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    return ctm ? pt.matrixTransform(ctm.inverse()) : null;
  }

  drawMeasure() {
    const layer = this.hostEl.querySelector('#cad-measure-layer');
    if (!layer) return;
    if (!this.measurePts.length) {
      layer.innerHTML = '';
      return;
    }
    const planSc = this.house?.PLAN_SCALE || DEF_PLAN_SCALE;
    const elevSc = this.house?.ELEV_SCALE || DEF_ELEV_SCALE;
    const pxPerM = this.sheetId === 'A-201' || this.sheetId === 'A-301' ? elevSc : planSc;
    let out = '';
    for (const p of this.measurePts) out += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" class="cad-m-dot"/>`;
    if (this.measurePts.length === 2) {
      const [a, b] = this.measurePts;
      const meters = (Math.hypot(b.x - a.x, b.y - a.y) / pxPerM).toFixed(2);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      out += `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" class="cad-m-line"/>`;
      out += `<g transform="translate(${mx.toFixed(1)},${(my - 14).toFixed(1)})"><rect x="-36" y="-12" width="72" height="22" rx="5" class="cad-m-bg"/><text x="0" y="3" text-anchor="middle" class="cad-m-txt">${meters} ม.</text></g>`;
    }
    layer.innerHTML = out;
  }

  bindPointer() {
    this.hostEl.addEventListener('wheel', (e) => { e.preventDefault(); this.zoomBy(e.deltaY < 0 ? 1.14 : 0.88); }, { passive: false });
    this.hostEl.addEventListener('pointerdown', (e) => { if (e.button === 0) this.drag = { x: e.clientX, y: e.clientY, tx: this.tx, ty: this.ty, moved: false }; });
    addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
      if (Math.hypot(dx, dy) > 4) this.drag.moved = true;
      if (this.drag.moved && !this.measureOn) { this.tx = this.drag.tx + dx; this.ty = this.drag.ty + dy; this.applyTransform(); }
    });
    addEventListener('pointerup', (e) => {
      const d = this.drag; this.drag = null;
      if (!d || !this.hostEl.contains(e.target) || (d.moved && !this.measureOn)) return;
      if (this.measureOn) {
        const pt = this.clientToSvg(e.clientX, e.clientY);
        if (!pt) return;
        if (this.measurePts.length >= 2) this.measurePts = [];
        this.measurePts.push({ x: pt.x, y: pt.y });
        this.drawMeasure();
        return;
      }
      const hitEl = e.target.closest?.('[data-part]');
      if (hitEl && this.onSelectPart) this.onSelectPart(hitEl.dataset.part);
    });
  }

  exportSVG() {
    const svg = this.hostEl.querySelector('.cad-svg');
    if (!svg) return;
    const clone = svg.cloneNode(true);
    clone.removeAttribute('style');
    const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    const paper = this.theme === 'paper';
    styleEl.textContent = `
      .cad-border{fill:${paper?'#fff':'#0c1c30'};stroke:${paper?'#1c2026':'#80c4ff'};stroke-width:2}
      .cad-border-inner{fill:none;stroke:${paper?'#1c2026':'#5393cc'};stroke-width:1}
      text{font-family:"IBM Plex Sans Thai",sans-serif;fill:${paper?'#1c2026':'#e6f3ff'}}
      .cad-grid line{stroke:${paper?'#c86048':'#3a7cb8'};stroke-width:.8}
      .cad-bubble{fill:${paper?'#fff':'#0c1c30'};stroke:${paper?'#b45334':'#6cc0ff'};stroke-width:1.4}
      .cad-wall-outer,.cad-wall line{fill:none;stroke:${paper?'#1c2026':'#ffffff'};stroke-width:3}
      .cad-beam line{stroke:${paper?'#b45334':'#ffb84d'};stroke-width:3}
      .cad-col{fill:${paper?'#1c2026':'#ffd166'}}
      .cad-footing{fill:rgba(180,83,52,.15);stroke:${paper?'#b45334':'#ff8c5a'};stroke-width:1.6}
      .cad-dim line{stroke:${paper?'#5c5e63':'#7cb8e8'};stroke-width:.9}
      .tb-frame{fill:${paper?'#faf8f4':'#091526'};stroke:${paper?'#1c2026':'#6cc0ff'};stroke-width:1.2}
    `;
    clone.prepend(styleEl);
    const blob = new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${this.meta.code}-${this.sheetId}.svg`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
}
