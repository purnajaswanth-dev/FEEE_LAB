/**
 * FEEE Virtual Lab (FIC 120L) — Main Application Controller
 */

import { EXPERIMENTS, getExperimentById } from './curriculum/experiments.js';
import { createComponentInstance } from './engine/components.js';
import { resetSimulationState } from './engine/netlist.js';
import { solveDCNetwork, solveTransientNetwork } from './engine/solver.js';
import { verifyExperiment } from './engine/verifier.js';
import { WireManager, WIRE_COLORS } from './ui/wires.js';
import { renderBenchDeck } from './ui/bench.js';
import { renderObservationBook } from './ui/manual.js';

const state = {
  expId: EXPERIMENTS[0].id,
  components: [],
  wires: [],
  powered: false,
  activeTab: 'theory',
  verifiedSet: new Set(),
  lastVerification: null,
  simResult: null
};

const els = {
  expSelect: document.getElementById('exp-select'),
  benchTitle: document.getElementById('bench-exp-title'),
  kitBadge: document.getElementById('bench-kit-badge'),
  safetyPill: document.getElementById('safety-status-pill'),
  safetyText: document.getElementById('safety-status-text'),
  wireColorPicker: document.getElementById('wire-color-picker'),
  stageEl: document.getElementById('lab-bench-stage'),
  svgEl: document.getElementById('wire-svg-layer'),
  deckContainer: document.getElementById('bench-deck-container'),
  floatingBar: document.getElementById('floating-meter-bar'),
  bookEl: document.getElementById('observation-book'),
  bookHeading: document.getElementById('book-exp-heading'),
  bookContent: document.getElementById('book-content'),
  progressPill: document.getElementById('book-progress-pill'),
  btnClearWires: document.getElementById('btn-clear-wires'),
  btnResetBench: document.getElementById('btn-reset-bench'),
  btnToggleManual: document.getElementById('btn-toggle-manual'),
  btnLoadRef: document.getElementById('btn-load-ref'),
  btnVerifyExp: document.getElementById('btn-verify-exp')
};

const wireManager = new WireManager({
  svgEl: els.svgEl,
  stageEl: els.stageEl,
  onWiresChanged: (newWires) => {
    state.wires = newWires;
    state.lastVerification = null;
    runSimulationAndRender();
  }
});

function initWireColorPicker() {
  els.wireColorPicker.innerHTML = WIRE_COLORS.map(
    (c, idx) =>
      `<button class="wire-swatch ${idx === 0 ? 'active' : ''}" data-color="${c.hex}" title="${c.name}" style="background:${c.hex};"></button>`
  ).join('');

  els.wireColorPicker.querySelectorAll('.wire-swatch').forEach((btn) => {
    btn.addEventListener('click', () => {
      els.wireColorPicker.querySelectorAll('.wire-swatch').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      wireManager.setColor(btn.dataset.color);
    });
  });
}

function initExpSelector() {
  els.expSelect.innerHTML = EXPERIMENTS.map(
    (exp) => `<option value="${exp.id}">${exp.number}. ${exp.title}</option>`
  ).join('');

  els.expSelect.addEventListener('change', (e) => {
    loadExperiment(e.target.value);
  });
}

function loadExperiment(expId) {
  const exp = getExperimentById(expId);
  state.expId = exp.id;
  state.powered = false;
  state.lastVerification = null;

  // Build fresh component instances and clear all ghost state
  state.components = exp.components.map((c) =>
    createComponentInstance(c.typeId, c.instanceId, c.label, c.params)
  );
  resetSimulationState(state.components);

  // Start with empty wires (or study experiments can still be wired/loaded)
  state.wires = [];
  wireManager.setWires([]);

  els.expSelect.value = exp.id;
  els.benchTitle.textContent = `Experiment ${exp.number}: ${exp.title}`;
  els.kitBadge.textContent = exp.kitName;
  els.bookHeading.textContent = `Exp ${exp.number}: ${exp.title}`;

  runSimulationAndRender();
}

function runSimulation() {
  const exp = getExperimentById(state.expId);
  resetSimulationState(state.components);
  if (exp.solverType === 'transient') {
    state.simResult = solveTransientNetwork(state.components, state.wires, state.powered);
  } else {
    state.simResult = solveDCNetwork(state.components, state.wires, state.powered);
  }
}

function updateSafetyPill() {
  const safety = state.simResult?.safety;
  els.safetyPill.classList.remove('safety-ok', 'safety-warn', 'safety-danger');
  if (!safety) {
    els.safetyPill.classList.add('safety-ok');
    els.safetyText.textContent = 'BENCH READY';
    return;
  }
  if (!safety.safe) {
    els.safetyPill.classList.add('safety-danger');
    els.safetyText.textContent = safety.errors[0];
  } else if (!state.powered) {
    els.safetyPill.classList.add('safety-warn');
    els.safetyText.textContent = 'POWER OFF — SWITCH ON TO MEASURE';
  } else {
    els.safetyPill.classList.add('safety-ok');
    els.safetyText.textContent = 'CIRCUIT ENERGIZED · SAFE';
  }
}

function updateFloatingMeterBar() {
  const meters = state.components.filter((c) => c.def.category === 'Meters');
  if (meters.length === 0) {
    els.floatingBar.innerHTML = `<span>Wires connected: ${state.wires.length}</span><span>Power: ${state.powered ? 'ON' : 'OFF'}</span>`;
    return;
  }
  const readouts = meters
    .map((m) => {
      const out = state.simResult?.results?.get(m.instanceId) || m.lastOutput || { value: '---', unit: '' };
      return `<span><strong>${m.label}:</strong> ${out.value} ${out.unit}</span>`;
    })
    .join(' · ');
  els.floatingBar.innerHTML = `<div>${readouts}</div><div>Wires: ${state.wires.length}</div>`;
}

function renderBook() {
  const exp = getExperimentById(state.expId);
  els.progressPill.textContent = `${state.verifiedSet.size} / ${EXPERIMENTS.length} Verified`;
  renderObservationBook({
    container: els.bookContent,
    experiment: exp,
    activeTab: state.activeTab,
    components: state.components,
    wires: state.wires,
    powered: state.powered,
    verificationResult: state.lastVerification
  });
}

function runSimulationAndRender() {
  const exp = getExperimentById(state.expId);
  runSimulation();
  updateSafetyPill();

  renderBenchDeck({
    container: els.deckContainer,
    experiment: exp,
    components: state.components,
    powered: state.powered,
    simResult: state.simResult,
    onTogglePower: () => {
      state.powered = !state.powered;
      runSimulationAndRender();
    },
    onParamChange: (instanceId, paramName, value) => {
      const comp = state.components.find((c) => c.instanceId === instanceId);
      if (comp) {
        comp.params[paramName] = value;
        runSimulationAndRender();
      }
    },
    wireManager
  });

  updateFloatingMeterBar();
  renderBook();
}

// Button & Tab Handlers
document.querySelectorAll('.book-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.book-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    state.activeTab = tab.dataset.tab;
    renderBook();
  });
});

els.btnClearWires.addEventListener('click', () => {
  wireManager.clearWires();
});

els.btnResetBench.addEventListener('click', () => {
  loadExperiment(state.expId);
});

els.btnToggleManual.addEventListener('click', () => {
  els.bookEl.classList.toggle('collapsed');
  els.btnToggleManual.classList.toggle('nav-btn-active');
  setTimeout(() => wireManager.render(), 220);
});

els.btnLoadRef.addEventListener('click', () => {
  const exp = getExperimentById(state.expId);
  state.wires = exp.referenceWires.map((w, i) => ({
    id: `ref_${i}`,
    from: { ...w.from },
    to: { ...w.to },
    color: w.color || '#e53935'
  }));
  state.powered = true;
  state.lastVerification = null;
  wireManager.setWires(state.wires);
  runSimulationAndRender();
});

els.btnVerifyExp.addEventListener('click', () => {
  const exp = getExperimentById(state.expId);
  const res = verifyExperiment(exp, state.components, state.wires, state.powered);
  state.lastVerification = res;
  if (res.passed) {
    state.verifiedSet.add(exp.id);
  }
  // Switch to Verify tab automatically
  state.activeTab = 'verify';
  document.querySelectorAll('.book-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.tab === 'verify');
  });
  renderBook();
});

// Boot
initWireColorPicker();
initExpSelector();
loadExperiment(EXPERIMENTS[0].id);
