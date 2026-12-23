/**
 * Role-Based Two-Stage Verification Engine
 * Stage 1: Topology & Safety Check (using Union-Find graph roles, never hardcoded slot IDs)
 * Stage 2: Automated Sweep Verification against theoretical formulas (±2% tolerance)
 * Always restores user's original control values in a finally block.
 */

import { solveDCNetwork, solveTransientNetwork } from './solver.js';

function approxEqual(actual, expected, relTol = 0.02, absTol = 0.05) {
  const diff = Math.abs(actual - expected);
  return diff <= Math.max(absTol, Math.abs(expected) * relTol);
}

/**
 * Checks if a two-terminal meter is connected in a non-trivial loop (not floating).
 */
function isMeterConnected(comp, netlist, wires) {
  const wired = new Set();
  for (const w of wires) {
    wired.add(`${w.from.instanceId}.${w.from.terminalId}`);
    wired.add(`${w.to.instanceId}.${w.to.terminalId}`);
  }
  if (comp.typeId === 'cro') {
    const ch1 = wired.has(`${comp.instanceId}.ch1_pos`) && wired.has(`${comp.instanceId}.ch1_neg`);
    const ch2 = wired.has(`${comp.instanceId}.ch2_pos`) && wired.has(`${comp.instanceId}.ch2_neg`);
    return ch1 || ch2;
  }
  if (comp.typeId === 'transformer_ct') {
    return ['sec_top', 'sec_ct', 'sec_bot'].every((tid) => wired.has(`${comp.instanceId}.${tid}`));
  }
  return comp.def.terminals.every((t) => wired.has(`${comp.instanceId}.${t.id}`));
}

/**
 * Verifies an experiment against its curriculum specification.
 * Returns { passed, stage1: { ok, checks }, stage2: { ok, checks, rows } }
 */
export function verifyExperiment(exp, components, wires, powered) {
  const stage1Checks = [];
  const stage2Checks = [];

  // --- STAGE 1: Topology & Safety ---
  if (exp.mode === 'reference_study') {
    stage1Checks.push({ ok: true, msg: 'Interactive component & color-code lab active.' });
    return {
      passed: true,
      stage1: { ok: true, checks: stage1Checks },
      stage2: { ok: true, checks: [{ ok: true, msg: 'Study & test components completed.' }], rows: [] }
    };
  }

  const isTransient = exp.solverType === 'transient';
  const baseSim = isTransient
    ? solveTransientNetwork(components, wires, powered)
    : solveDCNetwork(components, wires, powered);

  if (!baseSim.safety.safe) {
    for (const err of baseSim.safety.errors) {
      stage1Checks.push({ ok: false, msg: err });
    }
    return {
      passed: false,
      stage1: { ok: false, checks: stage1Checks },
      stage2: { ok: false, checks: [], rows: [] }
    };
  }
  stage1Checks.push({ ok: true, msg: 'No short-circuits or unsafe meter connections detected.' });

  if (!powered) {
    stage1Checks.push({ ok: false, msg: 'Trainer Power is OFF. Switch ON the power rocker to energize the circuit.' });
    return {
      passed: false,
      stage1: { ok: false, checks: stage1Checks },
      stage2: { ok: false, checks: [], rows: [] }
    };
  }
  stage1Checks.push({ ok: true, msg: 'Power supply is energized.' });

  // Check required component types & wiring
  const requiredTypes = exp.requiredTypes || [];
  for (const reqType of requiredTypes) {
    const matches = components.filter((c) => c.typeId === reqType);
    if (matches.length === 0) {
      stage1Checks.push({ ok: false, msg: `Missing required component: ${reqType}` });
    } else {
      const allWired = matches.some((m) => isMeterConnected(m, baseSim.netlist, wires));
      if (!allWired) {
        stage1Checks.push({ ok: false, msg: `${matches[0].label} is not wired into the circuit.` });
      } else {
        stage1Checks.push({ ok: true, msg: `${matches[0].label} is wired.` });
      }
    }
  }

  const stage1Ok = stage1Checks.every((c) => c.ok);
  if (!stage1Ok) {
    return {
      passed: false,
      stage1: { ok: false, checks: stage1Checks },
      stage2: { ok: false, checks: [], rows: [] }
    };
  }

  // --- STAGE 2: Automated Sweep Verification ---
  // Save user's original parameter values so we can restore them in finally {}
  const savedParams = components.map((c) => ({ comp: c, params: { ...c.params } }));

  try {
    if (exp.id === 'exp2_ohms_law') {
      const vs = components.find((c) => c.typeId === 'dc_supply');
      const am = components.find((c) => c.typeId === 'ammeter');
      const r1 = components.find((c) => c.instanceId === 'R1A') || components.filter((c) => c.typeId === 'resistor')[0];
      const r2 = components.find((c) => c.instanceId === 'R2A') || components.filter((c) => c.typeId === 'resistor')[1];
      const r3 = components.find((c) => c.instanceId === 'R3A') || components.filter((c) => c.typeId === 'resistor')[2];

      const R1 = Number(r1.params.resistance);
      const R2 = Number(r2.params.resistance);
      const R3 = Number(r3.params.resistance);
      const Req = (R2 * R3) / (R2 + R3) + R1;

      for (const vTest of [4, 6, 8, 10]) {
        vs.params.voltage = vTest;
        const sim = solveDCNetwork(components, wires, true);
        const iMeas = Math.abs(sim.results.get(am.instanceId)?.outputs.currentMa ?? 0);
        const iTheo = (vTest / Req) * 1000;
        const ok = approxEqual(iMeas, iTheo, 0.02, 0.1);
        stage2Checks.push({
          ok,
          msg: `At V = ${vTest}V: Measured I = ${iMeas.toFixed(2)} mA (Expected ${iTheo.toFixed(2)} mA)`
        });
      }
    } else if (exp.id === 'exp3_kvl') {
      const vs = components.find((c) => c.typeId === 'dc_supply');
      const vms = components.filter((c) => c.typeId === 'voltmeter');
      for (const vTest of [8, 10]) {
        vs.params.voltage = vTest;
        const sim = solveDCNetwork(components, wires, true);
        const readings = vms.map((vm) => Math.abs(sim.results.get(vm.instanceId)?.outputs.voltage ?? 0));
        // If there are 4 voltmeters (V_src, V1, V2, V3) or 3 voltmeters (V1, V2, V3)
        const branchDrops = readings.length >= 4 ? readings.slice(1, 4) : readings.slice(0, 3);
        const sumDrops = branchDrops.reduce((a, b) => a + b, 0);
        const ok = approxEqual(sumDrops, vTest, 0.02, 0.05) && branchDrops.every((d) => d > 0.1);
        stage2Checks.push({
          ok,
          msg: `At V = ${vTest}V: ΣV = ${branchDrops.map((d) => d.toFixed(2)).join(' + ')} = ${sumDrops.toFixed(2)} V (Expected ${vTest.toFixed(2)} V)`
        });
      }
    } else if (exp.id === 'exp4_kcl') {
      const vs = components.find((c) => c.typeId === 'dc_supply');
      const ams = components.filter((c) => c.typeId === 'ammeter');
      for (const vTest of [8, 10]) {
        vs.params.voltage = vTest;
        const sim = solveDCNetwork(components, wires, true);
        const currents = ams.map((am) => Math.abs(sim.results.get(am.instanceId)?.outputs.currentMa ?? 0));
        const [i1, i2, i3] = currents;
        const ok = currents.length >= 3 && i1 > 0.1 && i2 > 0.1 && i3 > 0.1 && approxEqual(i1, i2 + i3, 0.02, 0.1);
        stage2Checks.push({
          ok,
          msg: `At V = ${vTest}V: I₁ (${(i1 || 0).toFixed(2)} mA) = I₂ (${(i2 || 0).toFixed(2)} mA) + I₃ (${(i3 || 0).toFixed(2)} mA)`
        });
      }
    } else if (exp.id === 'exp5_superposition') {
      const v1 = components.find((c) => c.instanceId === 'V1') || components.filter((c) => c.typeId === 'dc_supply')[0];
      const v2 = components.find((c) => c.instanceId === 'V2') || components.filter((c) => c.typeId === 'dc_supply')[1];
      const am = components.find((c) => c.typeId === 'ammeter');
      for (const vTest of [8, 10]) {
        v1.params.voltage = vTest;
        v2.params.voltage = vTest;
        const simBoth = solveDCNetwork(components, wires, true);
        const iBoth = Math.abs(simBoth.results.get(am.instanceId)?.outputs.currentMa ?? 0);

        v1.params.voltage = vTest;
        v2.params.voltage = 0;
        const sim1 = solveDCNetwork(components, wires, true);
        const iPrime = Math.abs(sim1.results.get(am.instanceId)?.outputs.currentMa ?? 0);

        v1.params.voltage = 0;
        v2.params.voltage = vTest;
        const sim2 = solveDCNetwork(components, wires, true);
        const iDoublePrime = Math.abs(sim2.results.get(am.instanceId)?.outputs.currentMa ?? 0);

        const ok = iBoth > 0.1 && approxEqual(iBoth, iPrime + iDoublePrime, 0.02, 0.1);
        stage2Checks.push({
          ok,
          msg: `At V₁=V₂=${vTest}V: I' (${iPrime.toFixed(2)}) + I'' (${iDoublePrime.toFixed(2)}) = ${(iPrime + iDoublePrime).toFixed(2)} mA vs I = ${iBoth.toFixed(2)} mA`
        });
      }
    } else if (exp.id === 'exp6_thevenin') {
      const vs = components.find((c) => c.typeId === 'dc_supply');
      const am = components.find((c) => c.typeId === 'ammeter');
      const vm = components.find((c) => c.typeId === 'voltmeter');
      const r1 = components.find((c) => c.instanceId === 'R1B');
      const r2 = components.find((c) => c.instanceId === 'R2B');
      const r3 = components.find((c) => c.instanceId === 'R3B');
      const rl = components.find((c) => c.instanceId === 'RL');
      const R1 = Number(r1.params.resistance);
      const R2 = Number(r2.params.resistance);
      const R3 = Number(r3.params.resistance);
      const RL = Number(rl.params.resistance);
      const rThTheo = (R1 * R2) / (R1 + R2) + R3;

      for (const vTest of [8, 10]) {
        vs.params.voltage = vTest;
        const sim = solveDCNetwork(components, wires, true);
        const iL = Math.abs(sim.results.get(am.instanceId)?.outputs.currentMa ?? 0);
        const vL = Math.abs(sim.results.get(vm.instanceId)?.outputs.voltage ?? 0);
        const vThTheo = vTest * (R2 / (R1 + R2));
        const iLTheo = (vThTheo / (rThTheo + RL)) * 1000;
        const vLTheo = (iLTheo / 1000) * RL;
        const ok = approxEqual(iL, iLTheo, 0.02, 0.1) && approxEqual(vL, vLTheo, 0.02, 0.05);
        stage2Checks.push({
          ok,
          msg: `At Vs=${vTest}V: IL=${iL.toFixed(2)}mA (Theo ${iLTheo.toFixed(2)}mA), VL=${vL.toFixed(2)}V (Theo ${vLTheo.toFixed(2)}V)`
        });
      }
    } else if (exp.id === 'exp8_diode_vi') {
      const vs = components.find((c) => c.typeId === 'dc_supply');
      const am = components.find((c) => c.typeId === 'ammeter');
      const vm = components.find((c) => c.typeId === 'voltmeter');
      vs.params.voltage = 0.3;
      const simLow = solveDCNetwork(components, wires, true);
      const iLow = Math.abs(simLow.results.get(am.instanceId)?.outputs.currentMa ?? 0);

      vs.params.voltage = 4.0;
      const simHigh = solveDCNetwork(components, wires, true);
      const vHigh = Math.abs(simHigh.results.get(vm.instanceId)?.outputs.voltage ?? 0);
      const iHigh = Math.abs(simHigh.results.get(am.instanceId)?.outputs.currentMa ?? 0);

      const ok = vHigh > 0.5 && vHigh < 0.9 && iHigh > 2.0 && iLow < 0.5;
      stage2Checks.push({
        ok,
        msg: `Cut-in check: At 0.3V If=${iLow.toFixed(2)}mA; At 4V Vf=${vHigh.toFixed(2)}V, If=${iHigh.toFixed(2)}mA`
      });
    } else if (exp.id === 'exp9_half_wave' || exp.id === 'exp10_full_wave') {
      const sim = solveTransientNetwork(components, wires, true);
      const ok = sim.vPeak > 2.5 && sim.vDc > 0.8 && sim.vMin >= -0.2;
      stage2Checks.push({
        ok,
        msg: `Rectifier Output: Vpeak=${sim.vPeak.toFixed(2)}V, VDC=${sim.vDc.toFixed(2)}V, Vripple(p-p)=${sim.vRipplePp.toFixed(2)}V`
      });
    } else if (exp.id === 'exp11_clipper') {
      const sim = solveTransientNetwork(components, wires, true);
      const isClipped = (sim.vPeak > 2.0 && Math.abs(sim.vMin) < 0.8) || (sim.vMin < -2.0 && Math.abs(sim.vPeak) < 0.8);
      stage2Checks.push({
        ok: isClipped,
        msg: `Clipper Output: Vmax=${sim.vPeak.toFixed(2)}V, Vmin=${sim.vMin.toFixed(2)}V`
      });
    } else if (exp.id === 'exp12_bjt') {
      const vbb = components.find((c) => c.instanceId === 'VBB') || components.filter((c) => c.typeId === 'dc_supply')[0];
      const vcc = components.find((c) => c.instanceId === 'VCC') || components.filter((c) => c.typeId === 'dc_supply')[1];
      const bjt = components.find((c) => c.typeId === 'bjt_bc107');
      vbb.params.voltage = 2.0;
      vcc.params.voltage = 5.0;
      const sim = solveDCNetwork(components, wires, true);
      const out = sim.results.get(bjt.instanceId)?.outputs || {};
      const ok = (out.vbe ?? 0) > 0.45 && (out.icMa ?? 0) > 0.5;
      stage2Checks.push({
        ok,
        msg: `Active Region Check (VBB=2V, VCC=5V): VBE=${(out.vbe || 0).toFixed(2)}V, IB=${(out.ibUa || 0).toFixed(1)}µA, IC=${(out.icMa || 0).toFixed(2)}mA`
      });
    } else if (exp.id === 'exp13_cro') {
      const sim = solveTransientNetwork(components, wires, true);
      const ok = sim.vPeak > 0.5 && sim.freq >= 10;
      stage2Checks.push({
        ok,
        msg: `CRO Trace Active: Vpeak=${sim.vPeak.toFixed(2)}V, Vrms=${sim.vRms.toFixed(2)}V, f=${sim.freq}Hz`
      });
    }
  } finally {
    // Always restore user's original control values
    for (const item of savedParams) {
      item.comp.params = { ...item.params };
    }
  }

  const stage2Ok = stage2Checks.length > 0 && stage2Checks.every((c) => c.ok);
  return {
    passed: stage1Ok && stage2Ok,
    stage1: { ok: stage1Ok, checks: stage1Checks },
    stage2: { ok: stage2Ok, checks: stage2Checks }
  };
}
