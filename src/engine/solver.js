/**
 * Domain-Specific MNA (Modified Nodal Analysis), Non-Linear Newton-Raphson,
 * Ohmmeter Equivalent Resistance, and Transient Time-Stepped Solver.
 */

import { buildNetlist, runSafetyChecks } from './netlist.js';

/**
 * Gaussian elimination with partial pivoting for dense linear system A * x = b.
 */
export function solveLinearSystem(A, b) {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-14) {
      // Singular or floating sub-node: add tiny gmin regularization
      M[col][col] = 1e-12;
    } else if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n];
    for (let c = r + 1; c < n; c++) {
      sum -= M[r][c] * x[c];
    }
    x[r] = sum / M[r][r];
  }
  return x;
}

/**
 * Silicon 1N4007 Diode I-V model:
 * Forward: Shockley equation with series resistance Rs = 0.5 ohm
 * Reverse: microampere leakage + breakdown above 1000V
 */
function diodeEval(vd, vKnee = 0.65) {
  const vt = 0.02585;
  const n = 1.8;
  const nVt = n * vt;
  // Calibrate Is so Vf ≈ vKnee at ~10 mA
  const is = 0.01 / Math.exp(vKnee / nVt);
  const gLeak = 1e-7; // 0.1 uA per volt reverse leakage

  if (vd >= -5) {
    const vdClamped = Math.min(vd, 0.95);
    const expVal = Math.exp(vdClamped / nVt);
    const id = is * (expVal - 1) + vd * gLeak;
    const gd = (is / nVt) * expVal + gLeak;
    const ieq = id - gd * vd;
    return { id, gd, ieq };
  }
  const id = -is + vd * gLeak;
  return { id, gd: gLeak, ieq: id - gLeak * vd };
}

/**
 * NPN BJT (BC107) Ebers-Moll-inspired smooth model for CE Input & Output characteristics
 */
function bjtEval(vbe, vce, beta = 200) {
  const vt = 0.02585;
  const nVt = 1.6 * vt;
  const isBe = 2e-14;
  const vbeClamped = Math.min(Math.max(vbe, -5), 0.92);
  const expBe = Math.exp(vbeClamped / nVt);
  const ib = isBe * (expBe - 1) + Math.max(0, vbe) * 1e-8;
  const gbe = (isBe / nVt) * expBe + 1e-8;

  // Collector current with Early voltage VA=100V and smooth saturation knee
  const earlyFactor = 1 + Math.max(0, vce) / 100;
  const satFactor = Math.tanh(Math.max(0, vce) / 0.15);
  const ic = vce >= 0 ? beta * ib * earlyFactor * satFactor : -beta * ib * 0.5;
  const gce = vce >= 0 ? (beta * ib * earlyFactor) / (0.15 * Math.pow(Math.cosh(vce / 0.15), 2)) + 1e-6 : 1e-5;
  const gm = vce >= 0 ? beta * gbe * earlyFactor * satFactor : 0;

  return { ib, ic, gbe, gce, gm };
}

/**
 * Solves DC circuits (linear + diodes + BJTs) using MNA + Newton-Raphson.
 */
export function solveDCNetwork(components, wires, powered) {
  const netlist = buildNetlist(components, wires);
  const safety = runSafetyChecks(components, wires, netlist, powered);
  const { getNodeId } = netlist;

  // Choose ground node: first dc_supply.neg, or first ac_function_gen.neg, or transformer sec_ct, or node 0
  let gndNode = 0;
  const supply = components.find((c) => c.typeId === 'dc_supply') ||
                 components.find((c) => c.typeId === 'ac_function_gen');
  if (supply) {
    gndNode = getNodeId(supply.instanceId, 'neg');
  } else {
    const xfmr = components.find((c) => c.typeId === 'transformer_ct');
    if (xfmr) gndNode = getNodeId(xfmr.instanceId, 'sec_ct');
  }

  // Map all non-ground electrical nodes to matrix indices 0..N-1
  const nodeToIdx = new Map();
  let numNodes = 0;
  for (const nid of netlist.rootToId.values()) {
    if (nid !== gndNode && !nodeToIdx.has(nid)) {
      nodeToIdx.set(nid, numNodes++);
    }
  }

  const voltageSources = components.filter((c) => c.typeId === 'dc_supply');
  const numVS = voltageSources.length;
  const dim = numNodes + numVS;

  const getIdx = (nid) => (nid === gndNode ? -1 : nodeToIdx.get(nid));

  if (!safety.safe || !powered || dim === 0) {
    // Still compute ohmmeter if power is OFF!
    const ohmResults = solveOhmmeters(components, netlist, gndNode, nodeToIdx, numNodes);
    const results = new Map();
    for (const comp of components) {
      if (comp.typeId === 'ohmmeter') {
        const r = ohmResults.get(comp.instanceId);
        const evalOut = comp.def.evaluate({ resistance: r }, { powered: true, params: comp.params });
        comp.lastOutput = evalOut;
        results.set(comp.instanceId, evalOut);
      } else {
        const evalOut = comp.def.evaluate(
          { shorted: !safety.safe },
          { powered: false, params: comp.params }
        );
        comp.lastOutput = evalOut;
        results.set(comp.instanceId, evalOut);
      }
    }
    return { netlist, safety, nodeVoltages: new Map(), results };
  }

  // Newton-Raphson loop for non-linear devices (Diodes & BJTs)
  const hasNonlinear = components.some((c) => c.typeId === 'diode_1n4007' || c.typeId === 'bjt_bc107');
  const maxIter = hasNonlinear ? 40 : 1;
  let x = new Array(dim).fill(0);

  for (let iter = 0; iter < maxIter; iter++) {
    const G = Array.from({ length: dim }, () => new Array(dim).fill(0));
    const z = new Array(dim).fill(0);

    // Tiny Gmin to ground on every node to prevent singular matrices on floating nodes
    for (let i = 0; i < numNodes; i++) {
      G[i][i] += 1e-11;
    }

    const addConductance = (n1, n2, g) => {
      const i1 = getIdx(n1);
      const i2 = getIdx(n2);
      if (i1 >= 0) G[i1][i1] += g;
      if (i2 >= 0) G[i2][i2] += g;
      if (i1 >= 0 && i2 >= 0) {
        G[i1][i2] -= g;
        G[i2][i1] -= g;
      }
    };

    const addCurrentSource = (nFrom, nTo, curr) => {
      const iFrom = getIdx(nFrom);
      const iTo = getIdx(nTo);
      if (iFrom >= 0) z[iFrom] -= curr;
      if (iTo >= 0) z[iTo] += curr;
    };

    const voltageOf = (nid) => {
      const idx = getIdx(nid);
      return idx >= 0 ? x[idx] : 0;
    };

    for (const comp of components) {
      if (comp.typeId === 'resistor') {
        const g = 1 / Math.max(0.01, Number(comp.params.resistance ?? 220));
        addConductance(getNodeId(comp.instanceId, 'a'), getNodeId(comp.instanceId, 'b'), g);
      } else if (comp.typeId === 'short_link') {
        addConductance(getNodeId(comp.instanceId, 'a'), getNodeId(comp.instanceId, 'b'), 100);
      } else if (comp.typeId === 'ammeter') {
        addConductance(getNodeId(comp.instanceId, 'pos'), getNodeId(comp.instanceId, 'neg'), 10); // 0.1 ohm shunt
      } else if (comp.typeId === 'voltmeter') {
        addConductance(getNodeId(comp.instanceId, 'pos'), getNodeId(comp.instanceId, 'neg'), 1e-7); // 10 MOhm
      } else if (comp.typeId === 'diode_1n4007') {
        const na = getNodeId(comp.instanceId, 'anode');
        const nk = getNodeId(comp.instanceId, 'cathode');
        const vd = voltageOf(na) - voltageOf(nk);
        const { gd, ieq } = diodeEval(vd, Number(comp.params.vKnee ?? 0.65));
        addConductance(na, nk, gd);
        addCurrentSource(na, nk, ieq);
      } else if (comp.typeId === 'bjt_bc107') {
        const nc = getNodeId(comp.instanceId, 'collector');
        const nb = getNodeId(comp.instanceId, 'base');
        const ne = getNodeId(comp.instanceId, 'emitter');
        const vbe = voltageOf(nb) - voltageOf(ne);
        const vce = voltageOf(nc) - voltageOf(ne);
        const beta = Number(comp.params.beta ?? 200);
        const { ib, ic, gbe, gce, gm } = bjtEval(vbe, vce, beta);

        // Stamp B-E linearized diode
        addConductance(nb, ne, gbe);
        addCurrentSource(nb, ne, ib - gbe * vbe);

        // Stamp C-E controlled source + output conductance
        const icEq = ic - gce * vce - gm * vbe;
        addConductance(nc, ne, gce);
        addCurrentSource(nc, ne, icEq);
        // VCCS gm * (Vb - Ve) from C to E
        const iC = getIdx(nc);
        const iE = getIdx(ne);
        const iB = getIdx(nb);
        if (iC >= 0) {
          if (iB >= 0) G[iC][iB] += gm;
          if (iE >= 0) G[iC][iE] -= gm;
        }
        if (iE >= 0) {
          if (iB >= 0) G[iE][iB] -= gm;
          if (iE >= 0) G[iE][iE] += gm;
        }
      }
    }

    // Stamp Voltage Sources
    voltageSources.forEach((vs, k) => {
      const row = numNodes + k;
      const nPos = getNodeId(vs.instanceId, 'pos');
      const nNeg = getNodeId(vs.instanceId, 'neg');
      const iPos = getIdx(nPos);
      const iNeg = getIdx(nNeg);
      if (iPos >= 0) {
        G[iPos][row] += 1;
        G[row][iPos] += 1;
      }
      if (iNeg >= 0) {
        G[iNeg][row] -= 1;
        G[row][iNeg] -= 1;
      }
      z[row] = Number(vs.params.voltage ?? 0);
    });

    const nextX = solveLinearSystem(G, z);
    let maxDiff = 0;
    for (let i = 0; i < dim; i++) {
      // Damped step for non-linear convergence
      const diff = nextX[i] - x[i];
      maxDiff = Math.max(maxDiff, Math.abs(diff));
      if (hasNonlinear && Math.abs(diff) > 0.25 && i < numNodes) {
        x[i] += Math.sign(diff) * 0.25;
      } else {
        x[i] = nextX[i];
      }
    }
    if (maxDiff < 1e-6) break;
  }

  // Extract node voltages
  const nodeVoltages = new Map();
  for (const nid of netlist.rootToId.values()) {
    const idx = getIdx(nid);
    nodeVoltages.set(nid, idx >= 0 ? x[idx] : 0);
  }

  const results = new Map();
  for (const comp of components) {
    let termVals = {};
    if (comp.typeId === 'dc_supply') {
      const vsIdx = voltageSources.indexOf(comp);
      const iOut = vsIdx >= 0 ? -x[numNodes + vsIdx] : 0;
      termVals = { currentOut: iOut, shorted: false };
    } else if (comp.typeId === 'resistor') {
      const va = nodeVoltages.get(getNodeId(comp.instanceId, 'a')) ?? 0;
      const vb = nodeVoltages.get(getNodeId(comp.instanceId, 'b')) ?? 0;
      termVals = { va, vb };
    } else if (comp.typeId === 'voltmeter') {
      const vp = nodeVoltages.get(getNodeId(comp.instanceId, 'pos')) ?? 0;
      const vn = nodeVoltages.get(getNodeId(comp.instanceId, 'neg')) ?? 0;
      termVals = { voltage: vp - vn };
    } else if (comp.typeId === 'ammeter') {
      const vp = nodeVoltages.get(getNodeId(comp.instanceId, 'pos')) ?? 0;
      const vn = nodeVoltages.get(getNodeId(comp.instanceId, 'neg')) ?? 0;
      const iMa = ((vp - vn) / 0.1) * 1000;
      termVals = { currentMa: iMa };
    } else if (comp.typeId === 'diode_1n4007') {
      const va = nodeVoltages.get(getNodeId(comp.instanceId, 'anode')) ?? 0;
      const vk = nodeVoltages.get(getNodeId(comp.instanceId, 'cathode')) ?? 0;
      const vd = va - vk;
      const { id } = diodeEval(vd, Number(comp.params.vKnee ?? 0.65));
      termVals = { vd, idMa: id * 1000 };
    } else if (comp.typeId === 'bjt_bc107') {
      const vc = nodeVoltages.get(getNodeId(comp.instanceId, 'collector')) ?? 0;
      const vb = nodeVoltages.get(getNodeId(comp.instanceId, 'base')) ?? 0;
      const ve = nodeVoltages.get(getNodeId(comp.instanceId, 'emitter')) ?? 0;
      const { ib, ic } = bjtEval(vb - ve, vc - ve, Number(comp.params.beta ?? 200));
      termVals = { vbe: vb - ve, vce: vc - ve, ibUa: ib * 1e6, icMa: ic * 1000 };
    }
    const evalOut = comp.def.evaluate(termVals, { powered, params: comp.params });
    comp.lastOutput = evalOut;
    results.set(comp.instanceId, evalOut);
  }

  return { netlist, safety, nodeVoltages, results };
}

/**
 * Computes equivalent resistance across any ohmmeter connected to a de-energized network.
 */
function solveOhmmeters(components, netlist, gndNode, nodeToIdx, numNodes) {
  const out = new Map();
  const { getNodeId } = netlist;
  const ohmmeters = components.filter((c) => c.typeId === 'ohmmeter');
  if (ohmmeters.length === 0 || numNodes === 0) return out;

  const getIdx = (nid) => (nid === gndNode ? -1 : nodeToIdx.get(nid));

  for (const ohm of ohmmeters) {
    const nPos = getNodeId(ohm.instanceId, 'pos');
    const nNeg = getNodeId(ohm.instanceId, 'neg');
    if (nPos === nNeg) {
      out.set(ohm.instanceId, 0);
      continue;
    }

    const G = Array.from({ length: numNodes }, () => new Array(numNodes).fill(0));
    const z = new Array(numNodes).fill(0);
    for (let i = 0; i < numNodes; i++) G[i][i] = 1e-11;

    const addG = (a, b, g) => {
      const ia = getIdx(a);
      const ib = getIdx(b);
      if (ia >= 0) G[ia][ia] += g;
      if (ib >= 0) G[ib][ib] += g;
      if (ia >= 0 && ib >= 0) {
        G[ia][ib] -= g;
        G[ib][ia] -= g;
      }
    };

    for (const comp of components) {
      if (comp.typeId === 'resistor') {
        addG(getNodeId(comp.instanceId, 'a'), getNodeId(comp.instanceId, 'b'), 1 / Number(comp.params.resistance ?? 220));
      } else if (comp.typeId === 'short_link') {
        addG(getNodeId(comp.instanceId, 'a'), getNodeId(comp.instanceId, 'b'), 100);
      } else if (comp.typeId === 'ammeter') {
        addG(getNodeId(comp.instanceId, 'pos'), getNodeId(comp.instanceId, 'neg'), 10);
      }
    }

    // Inject 1A test current into pos, extract from neg
    const ip = getIdx(nPos);
    const ineg = getIdx(nNeg);
    if (ip >= 0) z[ip] += 1;
    if (ineg >= 0) z[ineg] -= 1;

    const v = solveLinearSystem(G, z);
    const vp = ip >= 0 ? v[ip] : 0;
    const vn = ineg >= 0 ? v[ineg] : 0;
    const req = Math.abs(vp - vn);
    out.set(ohm.instanceId, req > 1e8 ? Infinity : req);
  }
  return out;
}

/**
 * Generates an instantaneous sample for AC waveforms (sine, square, triangle, sawtooth).
 */
export function sampleWaveform(waveform, vp, freq, tSec) {
  const phase = (freq * tSec) % 1;
  switch (waveform) {
    case 'square':
      return phase < 0.5 ? vp : -vp;
    case 'triangle':
      return phase < 0.25
        ? 4 * vp * phase
        : phase < 0.75
        ? 2 * vp - 4 * vp * phase
        : -4 * vp + 4 * vp * phase;
    case 'sawtooth':
      return vp * (2 * phase - 1);
    case 'sine':
    default:
      return vp * Math.sin(2 * Math.PI * freq * tSec);
  }
}

/**
 * Transient Time-Stepped Solver (Δt) for AC, Rectifier, Clipper, and CRO experiments.
 */
export function solveTransientNetwork(components, wires, powered) {
  const netlist = buildNetlist(components, wires);
  const safety = runSafetyChecks(components, wires, netlist, powered);
  const { getNodeId } = netlist;

  const fg = components.find((c) => c.typeId === 'ac_function_gen');
  const xfmr = components.find((c) => c.typeId === 'transformer_ct');
  const cro = components.find((c) => c.typeId === 'cro');

  const freq = Number(fg?.params.freq ?? xfmr?.params.freq ?? 50);
  const vp = powered ? (fg ? Number(fg.params.vpp ?? 10) / 2 : Number(xfmr?.params.vSecPeak ?? 5)) : 0;
  const waveform = fg?.params.waveform || 'sine';

  const cycles = 3;
  const totalTime = cycles / Math.max(1, freq);
  const steps = 240;
  const dt = totalTime / steps;

  const timeMs = [];
  const ch1 = [];
  const ch2 = [];

  if (!powered || !safety.safe || (!fg && !xfmr)) {
    for (let k = 0; k < steps; k++) {
      timeMs.push((k * dt) * 1000);
      ch1.push(0);
      ch2.push(0);
    }
    return { netlist, safety, timeMs, ch1, ch2, freq, vPeak: 0, vRms: 0, vDc: 0, vRipplePp: 0 };
  }

  // Determine ground node
  let gndNode = 0;
  if (xfmr) gndNode = getNodeId(xfmr.instanceId, 'sec_ct');
  else if (fg) gndNode = getNodeId(fg.instanceId, 'neg');
  else if (cro) gndNode = getNodeId(cro.instanceId, 'ch1_neg');

  const nodeToIdx = new Map();
  let numNodes = 0;
  for (const nid of netlist.rootToId.values()) {
    if (nid !== gndNode && !nodeToIdx.has(nid)) {
      nodeToIdx.set(nid, numNodes++);
    }
  }
  const getIdx = (nid) => (nid === gndNode ? -1 : nodeToIdx.get(nid));

  // Voltage sources in transient: either fg (1 source) or xfmr secondary (2 sources: sec_top, sec_bot)
  const acSources = [];
  if (xfmr) {
    acSources.push({ nPos: getNodeId(xfmr.instanceId, 'sec_top'), nNeg: getNodeId(xfmr.instanceId, 'sec_ct'), polarity: 1 });
    acSources.push({ nPos: getNodeId(xfmr.instanceId, 'sec_bot'), nNeg: getNodeId(xfmr.instanceId, 'sec_ct'), polarity: -1 });
  } else if (fg) {
    acSources.push({ nPos: getNodeId(fg.instanceId, 'pos'), nNeg: getNodeId(fg.instanceId, 'neg'), polarity: 1 });
  }

  const dim = numNodes + acSources.length;
  const capacitors = components.filter((c) => c.typeId === 'capacitor');
  const capPrevV = new Map(capacitors.map((c) => [c.instanceId, 0]));
  let x = new Array(dim).fill(0);

  for (let k = 0; k < steps; k++) {
    const tSec = k * dt;
    const vInst = sampleWaveform(waveform, vp, freq, tSec);

    // 4 Newton-Raphson iterations per time step for diode switching accuracy
    for (let nr = 0; nr < 6; nr++) {
      const G = Array.from({ length: dim }, () => new Array(dim).fill(0));
      const z = new Array(dim).fill(0);
      for (let i = 0; i < numNodes; i++) G[i][i] += 1e-10;

      const addG = (n1, n2, g) => {
        const i1 = getIdx(n1);
        const i2 = getIdx(n2);
        if (i1 >= 0) G[i1][i1] += g;
        if (i2 >= 0) G[i2][i2] += g;
        if (i1 >= 0 && i2 >= 0) {
          G[i1][i2] -= g;
          G[i2][i1] -= g;
        }
      };

      const addI = (nFrom, nTo, curr) => {
        const iFrom = getIdx(nFrom);
        const iTo = getIdx(nTo);
        if (iFrom >= 0) z[iFrom] -= curr;
        if (iTo >= 0) z[iTo] += curr;
      };

      const vOf = (nid) => {
        const idx = getIdx(nid);
        return idx >= 0 ? x[idx] : 0;
      };

      for (const comp of components) {
        if (comp.typeId === 'resistor') {
          addG(getNodeId(comp.instanceId, 'a'), getNodeId(comp.instanceId, 'b'), 1 / Number(comp.params.resistance ?? 1000));
        } else if (comp.typeId === 'short_link') {
          addG(getNodeId(comp.instanceId, 'a'), getNodeId(comp.instanceId, 'b'), 100);
        } else if (comp.typeId === 'capacitor') {
          const cFarads = Number(comp.params.capacitanceUf ?? 4.7) * 1e-6;
          const gc = cFarads / dt;
          const nPos = getNodeId(comp.instanceId, 'pos');
          const nNeg = getNodeId(comp.instanceId, 'neg');
          addG(nPos, nNeg, gc);
          // Backward Euler companion current source: gc * vPrev from neg to pos
          addI(nNeg, nPos, gc * (capPrevV.get(comp.instanceId) ?? 0));
        } else if (comp.typeId === 'diode_1n4007') {
          const na = getNodeId(comp.instanceId, 'anode');
          const nk = getNodeId(comp.instanceId, 'cathode');
          const vd = vOf(na) - vOf(nk);
          const { gd, ieq } = diodeEval(vd, Number(comp.params.vKnee ?? 0.65));
          addG(na, nk, gd);
          addI(na, nk, ieq);
        } else if (comp.typeId === 'cro') {
          addG(getNodeId(comp.instanceId, 'ch1_pos'), getNodeId(comp.instanceId, 'ch1_neg'), 1e-6);
          addG(getNodeId(comp.instanceId, 'ch2_pos'), getNodeId(comp.instanceId, 'ch2_neg'), 1e-6);
        }
      }

      acSources.forEach((src, sIdx) => {
        const row = numNodes + sIdx;
        const ip = getIdx(src.nPos);
        const ineg = getIdx(src.nNeg);
        if (ip >= 0) {
          G[ip][row] += 1;
          G[row][ip] += 1;
        }
        if (ineg >= 0) {
          G[ineg][row] -= 1;
          G[row][ineg] -= 1;
        }
        z[row] = vInst * src.polarity;
      });

      const nextX = solveLinearSystem(G, z);
      let maxDiff = 0;
      for (let i = 0; i < dim; i++) {
        maxDiff = Math.max(maxDiff, Math.abs(nextX[i] - x[i]));
        x[i] = nextX[i];
      }
      if (maxDiff < 1e-4) break;
    }

    // Update capacitor voltages for next Δt
    for (const cap of capacitors) {
      const vpIdx = getIdx(getNodeId(cap.instanceId, 'pos'));
      const vnIdx = getIdx(getNodeId(cap.instanceId, 'neg'));
      const vc = (vpIdx >= 0 ? x[vpIdx] : 0) - (vnIdx >= 0 ? x[vnIdx] : 0);
      capPrevV.set(cap.instanceId, vc);
    }

    timeMs.push(tSec * 1000);

    // Record CRO CH1 & CH2
    if (cro) {
      const c1p = getIdx(getNodeId(cro.instanceId, 'ch1_pos'));
      const c1n = getIdx(getNodeId(cro.instanceId, 'ch1_neg'));
      const c2p = getIdx(getNodeId(cro.instanceId, 'ch2_pos'));
      const c2n = getIdx(getNodeId(cro.instanceId, 'ch2_neg'));
      ch1.push((c1p >= 0 ? x[c1p] : 0) - (c1n >= 0 ? x[c1n] : 0));
      ch2.push((c2p >= 0 ? x[c2p] : 0) - (c2n >= 0 ? x[c2n] : 0));
    } else {
      ch1.push(vInst);
      ch2.push(0);
    }
  }

  // Compute steady-state metrics from the last exact cycle
  const stepsPerCycle = Math.round(steps / cycles);
  const steady = ch1.slice(steps - stepsPerCycle);
  const vMax = Math.max(...steady);
  const vMin = Math.min(...steady);
  const vDc = steady.reduce((a, b) => a + b, 0) / steady.length;
  const vRms = Math.sqrt(steady.reduce((a, b) => a + b * b, 0) / steady.length);
  const vRipplePp = vMax - vMin;

  return {
    netlist,
    safety,
    timeMs,
    ch1,
    ch2,
    freq,
    vPeak: vMax,
    vMin,
    vRms,
    vDc,
    vRipplePp
  };
}
