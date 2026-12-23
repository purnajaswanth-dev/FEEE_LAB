/**
 * SVG Wire Overlay & Terminal Interaction Manager
 * Supports click-A-then-click-B and drag-to-connect with 40px magnetic snapping.
 * Renders cubic Bezier curves with natural gravity drape.
 */

export const WIRE_COLORS = [
  { name: 'Red (+V)', hex: '#e53935' },
  { name: 'Slate (GND)', hex: '#334155' },
  { name: 'Blue', hex: '#1e88e5' },
  { name: 'Yellow', hex: '#fbc02d' },
  { name: 'Green', hex: '#43a047' },
  { name: 'Purple', hex: '#8e24aa' },
  { name: 'Orange', hex: '#fb8c00' },
  { name: 'Cyan', hex: '#00acc1' }
];

export class WireManager {
  constructor({ svgEl, stageEl, onWiresChanged }) {
    this.svgEl = svgEl;
    this.stageEl = stageEl;
    this.onWiresChanged = onWiresChanged;
    this.wires = [];
    this.activeColor = WIRE_COLORS[0].hex;
    this.selectedSource = null;
    this.dragState = null;

    this._bindGlobalEvents();
  }

  setColor(hex) {
    this.activeColor = hex;
  }

  setWires(wires) {
    this.wires = wires.map((w, i) => ({
      id: w.id || `w_${Date.now()}_${i}`,
      from: { ...w.from },
      to: { ...w.to },
      color: w.color || this.activeColor
    }));
    this.selectedSource = null;
    this.render();
  }

  clearWires() {
    this.wires = [];
    this.selectedSource = null;
    this.render();
    this.onWiresChanged(this.wires);
  }

  _getTerminalCenter(instanceId, terminalId) {
    const el = this.stageEl.querySelector(
      `.banana-jack[data-instance="${instanceId}"][data-terminal="${terminalId}"]`
    );
    if (!el) return null;
    const stageRect = this.stageEl.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    return {
      x: rect.left - stageRect.left + rect.width / 2,
      y: rect.top - stageRect.top + rect.height / 2,
      el
    };
  }

  _findNearestTerminal(clientX, clientY, maxRadius = 40) {
    const jacks = this.stageEl.querySelectorAll('.banana-jack');
    let best = null;
    let bestDist = maxRadius;
    for (const jack of jacks) {
      const r = jack.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dist = Math.hypot(clientX - cx, clientY - cy);
      if (dist <= bestDist) {
        bestDist = dist;
        best = {
          instanceId: jack.dataset.instance,
          terminalId: jack.dataset.terminal,
          el: jack
        };
      }
    }
    return best;
  }

  _computeBezierPath(p1, p2) {
    const dx = Math.abs(p2.x - p1.x);
    const dy = Math.abs(p2.y - p1.y);
    const sag = Math.min(95, 22 + dx * 0.24 + dy * 0.08);
    const c1x = p1.x + (p2.x - p1.x) * 0.25;
    const c1y = Math.max(p1.y, p2.y) + sag * 0.65;
    const c2x = p1.x + (p2.x - p1.x) * 0.75;
    const c2y = Math.max(p1.y, p2.y) + sag * 0.65;
    return `M ${p1.x} ${p1.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }

  _addWire(from, to) {
    if (from.instanceId === to.instanceId && from.terminalId === to.terminalId) return;
    const exists = this.wires.some(
      (w) =>
        (w.from.instanceId === from.instanceId &&
          w.from.terminalId === from.terminalId &&
          w.to.instanceId === to.instanceId &&
          w.to.terminalId === to.terminalId) ||
        (w.from.instanceId === to.instanceId &&
          w.from.terminalId === to.terminalId &&
          w.to.instanceId === from.instanceId &&
          w.to.terminalId === from.terminalId)
    );
    if (exists) return;

    this.wires.push({
      id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      from: { instanceId: from.instanceId, terminalId: from.terminalId },
      to: { instanceId: to.instanceId, terminalId: to.terminalId },
      color: this.activeColor
    });
    this.render();
    this.onWiresChanged(this.wires);
  }

  attachTerminalHandlers() {
    const jacks = this.stageEl.querySelectorAll('.banana-jack');
    for (const jack of jacks) {
      jack.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const term = { instanceId: jack.dataset.instance, terminalId: jack.dataset.terminal };
        this.dragState = {
          from: term,
          startX: e.clientX,
          startY: e.clientY,
          currX: e.clientX,
          currY: e.clientY,
          moved: false
        };
      });
    }
  }

  _bindGlobalEvents() {
    window.addEventListener('pointermove', (e) => {
      if (!this.dragState) return;
      const dist = Math.hypot(e.clientX - this.dragState.startX, e.clientY - this.dragState.startY);
      if (dist > 6) this.dragState.moved = true;
      this.dragState.currX = e.clientX;
      this.dragState.currY = e.clientY;

      // Magnetic snap highlight
      this.stageEl.querySelectorAll('.banana-jack.snap-target').forEach((el) => el.classList.remove('snap-target'));
      if (this.dragState.moved) {
        const nearest = this._findNearestTerminal(e.clientX, e.clientY, 40);
        if (nearest && !(nearest.instanceId === this.dragState.from.instanceId && nearest.terminalId === this.dragState.from.terminalId)) {
          nearest.el.classList.add('snap-target');
        }
        this.render();
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.dragState) return;
      const drag = this.dragState;
      this.dragState = null;
      this.stageEl.querySelectorAll('.banana-jack.snap-target').forEach((el) => el.classList.remove('snap-target'));

      if (drag.moved) {
        const nearest = this._findNearestTerminal(e.clientX, e.clientY, 40);
        if (nearest) {
          this._addWire(drag.from, { instanceId: nearest.instanceId, terminalId: nearest.terminalId });
        }
        this.selectedSource = null;
        this.render();
      } else {
        // Click-A-then-click-B mode
        if (!this.selectedSource) {
          this.selectedSource = drag.from;
        } else if (
          this.selectedSource.instanceId === drag.from.instanceId &&
          this.selectedSource.terminalId === drag.from.terminalId
        ) {
          this.selectedSource = null;
        } else {
          this._addWire(this.selectedSource, drag.from);
          this.selectedSource = null;
        }
        this.render();
      }
    });

    const reflow = () => requestAnimationFrame(() => this.render());
    window.addEventListener('resize', reflow);
    window.addEventListener('orientationchange', reflow);
  }

  render() {
    if (!this.svgEl || !this.stageEl) return;

    // Highlight selected source jack
    this.stageEl.querySelectorAll('.banana-jack.selected-source').forEach((el) => el.classList.remove('selected-source'));
    if (this.selectedSource) {
      const selEl = this.stageEl.querySelector(
        `.banana-jack[data-instance="${this.selectedSource.instanceId}"][data-terminal="${this.selectedSource.terminalId}"]`
      );
      if (selEl) selEl.classList.add('selected-source');
    }

    const svgParts = [];
    for (const w of this.wires) {
      const p1 = this._getTerminalCenter(w.from.instanceId, w.from.terminalId);
      const p2 = this._getTerminalCenter(w.to.instanceId, w.to.terminalId);
      if (!p1 || !p2) continue;
      const d = this._computeBezierPath(p1, p2);
      svgParts.push(`
        <g class="wire-group" data-wire-id="${w.id}">
          <path d="${d}" fill="none" stroke="transparent" stroke-width="14" class="wire-path-hit" data-wire-id="${w.id}" />
          <path d="${d}" fill="none" stroke="rgba(15,23,42,0.18)" stroke-width="5" stroke-linecap="round" transform="translate(0,2)" />
          <path d="${d}" fill="none" stroke="${w.color}" stroke-width="3.4" stroke-linecap="round" class="wire-path-vis" />
          <circle cx="${p1.x}" cy="${p1.y}" r="4.5" fill="${w.color}" stroke="#ffffff" stroke-width="1.5" />
          <circle cx="${p2.x}" cy="${p2.y}" r="4.5" fill="${w.color}" stroke="#ffffff" stroke-width="1.5" />
        </g>
      `);
    }

    // Live drag preview
    if (this.dragState && this.dragState.moved) {
      const p1 = this._getTerminalCenter(this.dragState.from.instanceId, this.dragState.from.terminalId);
      if (p1) {
        const stageRect = this.stageEl.getBoundingClientRect();
        const p2 = {
          x: this.dragState.currX - stageRect.left,
          y: this.dragState.currY - stageRect.top
        };
        const d = this._computeBezierPath(p1, p2);
        svgParts.push(
          `<path d="${d}" fill="none" stroke="${this.activeColor}" stroke-width="3" stroke-dasharray="6 4" stroke-linecap="round" />`
        );
      }
    }

    this.svgEl.innerHTML = svgParts.join('');

    // Wire click-to-remove
    this.svgEl.querySelectorAll('.wire-path-hit').forEach((hit) => {
      hit.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = hit.dataset.wireId;
        this.wires = this.wires.filter((w) => w.id !== id);
        this.render();
        this.onWiresChanged(this.wires);
      });
    });
  }
}
