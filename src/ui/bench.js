/**
 * Interactive Hardware Trainer Deck Renderer
 * Renders components, banana-jack terminals, 7-segment meters, controls, and CRO.
 */

import { renderCROCanvas } from './cro.js';
import { renderColorCodeAndBreadboard } from './colorCodeTool.js';

export function renderBenchDeck({
  container,
  experiment,
  components,
  powered,
  simResult,
  onTogglePower,
  onParamChange,
  wireManager
}) {
  container.innerHTML = '';

  const chassis = document.createElement('div');
  chassis.className = 'trainer-chassis';

  // Top Trainer Header Strip (matches SINCOM / AL-E033B / NI ELVIS II+ panels)
  const headerStrip = document.createElement('div');
  headerStrip.className = 'trainer-header-strip';
  headerStrip.innerHTML = `
    <div class="trainer-brand">
      <span class="trainer-model-title">${experiment.kitName} — HARDWARE TRAINER DECK</span>
      <span class="trainer-model-sub">SRM UNIVERSITY AP · DEPARTMENT OF EEE · FIC 120L</span>
    </div>
    <div class="power-control-wrap">
      <span style="font-family:var(--font-tech);font-size:0.75rem;font-weight:700;color:var(--silkscreen);">MAINS POWER</span>
      <button id="btn-power-rocker" class="rocker-btn ${powered ? 'on' : ''}" aria-pressed="${powered}" title="Toggle Trainer Power">
        <span class="rocker-lever">${powered ? 'ON' : 'OFF'}</span>
      </button>
      <span class="power-led ${powered ? 'on' : ''}"></span>
    </div>
  `;
  headerStrip.querySelector('#btn-power-rocker').addEventListener('click', onTogglePower);
  chassis.appendChild(headerStrip);

  const pcbDeck = document.createElement('div');
  pcbDeck.className = 'trainer-pcb-deck';

  const grid = document.createElement('div');
  grid.className = 'deck-grid';

  let croCanvas = null;
  let croComp = null;

  for (const comp of components) {
    if (comp.typeId === 'cro') {
      croComp = comp;
      continue; // Render full-width CRO chassis below the grid
    }

    const card = document.createElement('div');
    const isMeter = comp.def.category === 'Meters';
    const isSource = comp.def.category === 'Sources';
    card.className = `deck-card ${isMeter || isSource ? '' : 'deck-card-soft'}`;

    const out = simResult?.results?.get(comp.instanceId) || comp.lastOutput || { value: '---', unit: '', status: 'open' };

    let displayHtml = '';
    if (isMeter || isSource) {
      displayHtml = `
        <div class="digital-meter-screen ${powered || comp.typeId === 'ohmmeter' ? '' : 'off'}">
          <span class="digital-meter-val" data-meter-val="${comp.instanceId}">${out.value}</span>
          <span class="digital-meter-unit">${out.unit}</span>
        </div>
      `;
    } else if (comp.typeId === 'diode_1n4007') {
      displayHtml = `
        <div style="font-family:var(--font-mono);font-size:0.74rem;color:var(--text-muted);display:flex;justify-content:space-between;background:#fff;padding:0.35rem 0.5rem;border-radius:6px;border:1px solid var(--border-light);">
          <span>A ──▷|── K</span>
          <span data-meter-val="${comp.instanceId}">Vd: ${powered ? out.value + ' V' : '---'}</span>
        </div>
      `;
    } else if (comp.typeId === 'bjt_bc107') {
      const bOut = out.outputs || {};
      displayHtml = `
        <div style="font-family:var(--font-mono);font-size:0.72rem;color:var(--text-muted);display:flex;justify-content:space-between;background:#fff;padding:0.35rem 0.5rem;border-radius:6px;border:1px solid var(--border-light);">
          <span>VBE: ${powered ? (bOut.vbe ?? 0).toFixed(2) + 'V' : '---'}</span>
          <span>IC: ${powered ? (bOut.icMa ?? 0).toFixed(2) + 'mA' : '---'}</span>
        </div>
      `;
    }

    // Parameter controls
    let controlsHtml = '';
    for (const p of comp.def.parameters) {
      const val = comp.params[p.paramName];
      if (p.options) {
        controlsHtml += `
          <div class="control-group">
            <div class="control-label-row"><span>${p.label}</span><span>${val}</span></div>
            <div class="preset-btn-row">
              ${p.options.map((opt) => `<button class="preset-btn ${val === opt ? 'active' : ''}" data-comp="${comp.instanceId}" data-param="${p.paramName}" data-val="${opt}">${opt}</button>`).join('')}
            </div>
          </div>
        `;
      } else {
        controlsHtml += `
          <div class="control-group">
            <div class="control-label-row">
              <span>${p.label}</span>
              <span data-param-readout="${comp.instanceId}.${p.paramName}">${val} ${p.unit}</span>
            </div>
            <input type="range" class="control-slider" min="${p.min}" max="${p.max}" step="${p.step}" value="${val}"
              data-comp="${comp.instanceId}" data-param="${p.paramName}" />
            ${
              p.presets
                ? `<div class="preset-btn-row">
                    ${p.presets.map((pr) => `<button class="preset-btn ${Number(val) === pr ? 'active' : ''}" data-comp="${comp.instanceId}" data-param="${p.paramName}" data-val="${pr}">${pr >= 1000 ? pr / 1000 + 'k' : pr}</button>`).join('')}
                   </div>`
                : ''
            }
          </div>
        `;
      }
    }

    // Banana Jack Terminals
    const terminalsHtml = `
      <div class="terminals-row">
        ${comp.def.terminals
          .map(
            (t) => `
          <div class="terminal-node">
            <div class="banana-jack jack-${t.color || 'black'}"
              data-instance="${comp.instanceId}"
              data-terminal="${t.id}"
              title="${comp.label} — ${t.name} (${t.maxRating})"></div>
            <span class="terminal-label">${t.name}</span>
          </div>
        `
          )
          .join('')}
      </div>
    `;

    card.innerHTML = `
      <div class="deck-card-header">
        <span class="deck-card-title">${comp.label}</span>
        <span class="deck-card-tag">${comp.def.partNumber}</span>
      </div>
      ${displayHtml}
      ${controlsHtml}
      ${terminalsHtml}
    `;

    grid.appendChild(card);
  }

  pcbDeck.appendChild(grid);

  // Render CRO if present in this experiment
  if (croComp) {
    const croWrap = document.createElement('div');
    croWrap.className = 'cro-chassis';
    croWrap.style.marginTop = '0.85rem';
    croWrap.innerHTML = `
      <div class="cro-crt-wrap">
        <canvas id="cro-crt-canvas" class="cro-canvas" width="520" height="230"></canvas>
        <div class="cro-readout-strip">
          <span>CH1 (Yellow): Vpp=${powered ? simResult.vRipplePp?.toFixed(2) : '0.00'}V</span>
          <span>VDC=${powered ? simResult.vDc?.toFixed(2) : '0.00'}V</span>
          <span>Vrms=${powered ? simResult.vRms?.toFixed(2) : '0.00'}V</span>
          <span>f=${simResult?.freq ?? 50}Hz</span>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;justify-content:space-between;gap:0.6rem;">
        <div class="deck-card-header">
          <span class="deck-card-title">${croComp.label}</span>
          <span class="deck-card-tag">CH1 / CH2</span>
        </div>
        <div class="cro-controls-grid">
          <div class="control-group">
            <div class="control-label-row"><span>Volts/Div</span><span>${croComp.params.voltsPerDiv} V</span></div>
            <input type="range" class="control-slider" min="0.5" max="10" step="0.5" value="${croComp.params.voltsPerDiv}"
              data-comp="${croComp.instanceId}" data-param="voltsPerDiv" />
          </div>
          <div class="control-group">
            <div class="control-label-row"><span>Time/Div</span><span>${croComp.params.timePerDivMs} ms</span></div>
            <input type="range" class="control-slider" min="0.2" max="20" step="0.2" value="${croComp.params.timePerDivMs}"
              data-comp="${croComp.instanceId}" data-param="timePerDivMs" />
          </div>
        </div>
        <div class="terminals-row">
          ${croComp.def.terminals
            .map(
              (t) => `
            <div class="terminal-node">
              <div class="banana-jack jack-${t.color || 'black'}" data-instance="${croComp.instanceId}" data-terminal="${t.id}"></div>
              <span class="terminal-label">${t.name}</span>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;
    pcbDeck.appendChild(croWrap);
    croCanvas = croWrap.querySelector('#cro-crt-canvas');
  }

  chassis.appendChild(pcbDeck);
  container.appendChild(chassis);

  // Exp 7 special Color Code & Breadboard interactive trainer
  if (experiment.id === 'exp7_intro_electronics') {
    renderColorCodeAndBreadboard(container, (ohms) => {
      const rTest = components.find((c) => c.instanceId === 'R_TEST');
      if (rTest) {
        onParamChange(rTest.instanceId, 'resistance', ohms);
      }
    });
  }

  // Bind sliders and preset buttons
  container.querySelectorAll('.control-slider').forEach((slider) => {
    slider.addEventListener('input', (e) => {
      onParamChange(e.target.dataset.comp, e.target.dataset.param, Number(e.target.value));
    });
  });

  container.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const raw = e.target.dataset.val;
      const val = isNaN(Number(raw)) ? raw : Number(raw);
      onParamChange(e.target.dataset.comp, e.target.dataset.param, val);
    });
  });

  if (croCanvas && croComp) {
    renderCROCanvas(croCanvas, simResult, croComp.params, powered);
  }

  wireManager.attachTerminalHandlers();
  requestAnimationFrame(() => wireManager.render());
}
