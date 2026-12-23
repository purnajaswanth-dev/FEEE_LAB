/**
 * Slide-Out Observation Book Renderer
 * Tabs: Aim & Theory | Procedure | Observation & Graph | Verify
 */

import { renderCharacteristicGraph } from './cro.js';

export function renderObservationBook({
  container,
  experiment,
  activeTab,
  components,
  wires,
  powered,
  verificationResult
}) {
  if (!container) return;

  if (activeTab === 'theory') {
    container.innerHTML = `
      <div class="book-section">
        <h3>Aim</h3>
        <p>${experiment.aim}</p>
      </div>
      <div class="book-section">
        <h3>Apparatus Required</h3>
        <div class="obs-table-wrap">
          <table class="obs-table">
            <thead>
              <tr><th>S.No</th><th>Apparatus</th><th>Range</th><th>Qty</th></tr>
            </thead>
            <tbody>
              ${experiment.apparatus
                .map(
                  (a, i) => `<tr><td>${i + 1}</td><td style="text-align:left;">${a.name}</td><td>${a.range}</td><td>${a.qty}</td></tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
      <div class="book-section">
        <h3>Theory</h3>
        <p>${experiment.theory}</p>
      </div>
      <div class="book-section">
        <h3>Formulas</h3>
        ${experiment.formulas.map((f) => `<div class="book-formula-box">${f}</div>`).join('')}
      </div>
    `;
  } else if (activeTab === 'procedure') {
    container.innerHTML = `
      <div class="book-section">
        <h3>Step-by-Step Procedure</h3>
        <ol style="padding-left:1.25rem;display:flex;flex-direction:column;gap:0.45rem;">
          ${experiment.procedure.map((step) => `<li>${step}</li>`).join('')}
        </ol>
      </div>
      <div class="book-section">
        <h3>Precautions</h3>
        <ul style="padding-left:1.25rem;display:flex;flex-direction:column;gap:0.35rem;color:var(--text-muted);">
          ${experiment.precautions.map((p) => `<li>${p}</li>`).join('')}
        </ul>
      </div>
    `;
  } else if (activeTab === 'table') {
    const tbl = experiment.observationTable;
    const rows = tbl ? tbl.computeRows(components, wires, powered) : [];
    const headers = tbl ? tbl.headers : [];

    // Strict 1-to-1 column alignment check
    const alignedRows = rows.map((r) => {
      if (r.length === headers.length) return r;
      const copy = r.slice(0, headers.length);
      while (copy.length < headers.length) copy.push('—');
      return copy;
    });

    container.innerHTML = `
      <div class="book-section">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3>Live Observation Table</h3>
          <span style="font-family:var(--font-mono);font-size:0.7rem;color:var(--palette-teal-dark);">
            ${powered ? '● LIVE SOLVER' : '○ POWER OFF'}
          </span>
        </div>
        <div class="obs-table-wrap">
          <table class="obs-table">
            <thead>
              <tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${alignedRows
                .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`)
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
      ${
        experiment.graphConfig
          ? `
        <div class="book-section">
          <h3>${experiment.graphConfig.title}</h3>
          <div class="graph-canvas-wrap">
            <canvas id="obs-graph-canvas" class="graph-canvas" width="380" height="200"></canvas>
          </div>
        </div>
      `
          : ''
      }
    `;

    if (experiment.graphConfig) {
      const canvas = container.querySelector('#obs-graph-canvas');
      const series = experiment.graphConfig.computeSeries(components, wires, powered);
      renderCharacteristicGraph(canvas, experiment.graphConfig, series);
    }
  } else if (activeTab === 'verify') {
    if (!verificationResult) {
      container.innerHTML = `
        <div class="verify-card">
          <strong>Ready to Verify</strong>
          <p style="margin-top:0.35rem;color:var(--text-muted);font-size:0.8rem;">
            Wire the circuit on the hardware deck (or click <em>Load Reference Circuit</em>), switch ON the Mains Power, and click <strong>Verify Experiment</strong> below.
          </p>
        </div>
      `;
      return;
    }

    const { passed, stage1, stage2 } = verificationResult;
    container.innerHTML = `
      <div class="verify-card ${passed ? 'pass' : 'fail'}">
        <strong style="font-family:var(--font-tech);font-size:0.92rem;">
          ${passed ? '✓ EXPERIMENT VERIFIED (PASS)' : '✕ VERIFICATION INCOMPLETE'}
        </strong>
      </div>
      <div class="verify-card ${stage1.ok ? 'pass' : 'fail'}">
        <strong>Stage 1: Topology & Safety Check</strong>
        <ul class="verify-list">
          ${stage1.checks.map((c) => `<li><span>${c.ok ? '✓' : '✕'}</span><span>${c.msg}</span></li>`).join('')}
        </ul>
      </div>
      ${
        stage2.checks.length > 0
          ? `
        <div class="verify-card ${stage2.ok ? 'pass' : 'fail'}">
          <strong>Stage 2: Automated Sweep (±2% Tolerance)</strong>
          <ul class="verify-list">
            ${stage2.checks.map((c) => `<li><span>${c.ok ? '✓' : '✕'}</span><span>${c.msg}</span></li>`).join('')}
          </ul>
        </div>
      `
          : ''
      }
    `;
  }
}
