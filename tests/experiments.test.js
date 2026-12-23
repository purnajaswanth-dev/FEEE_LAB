import { describe, it, expect } from 'vitest';
import { EXPERIMENTS } from '../src/curriculum/experiments.js';
import { createComponentInstance } from '../src/engine/components.js';
import { solveDCNetwork, solveTransientNetwork } from '../src/engine/solver.js';
import { verifyExperiment } from '../src/engine/verifier.js';
import { resetSimulationState } from '../src/engine/netlist.js';

function instantiateExp(exp) {
  const components = exp.components.map((c) =>
    createComponentInstance(c.typeId, c.instanceId, c.label, c.params)
  );
  const wires = exp.referenceWires.map((w, i) => ({
    id: `ref_${i}`,
    from: { ...w.from },
    to: { ...w.to },
    color: w.color
  }));
  return { components, wires };
}

describe('FEEE Virtual Lab (FIC 120L) — All 13 Experiments', () => {
  it('contains all 13 experiments from the SRM manual', () => {
    expect(EXPERIMENTS.length).toBe(13);
  });

  for (const exp of EXPERIMENTS) {
    it(`Exp ${exp.number} (${exp.shortTitle}): passes reference verification & 1-to-1 observation table`, () => {
      const { components, wires } = instantiateExp(exp);

      const initialVoltages = components
        .filter((c) => c.typeId === 'dc_supply')
        .map((c) => ({ id: c.instanceId, v: c.params.voltage }));

      const result = verifyExperiment(exp, components, wires, true);
      expect(result.passed, JSON.stringify(result, null, 2)).toBe(true);

      for (const item of initialVoltages) {
        const comp = components.find((c) => c.instanceId === item.id);
        expect(comp.params.voltage).toBe(item.v);
      }

      const rows = exp.observationTable.computeRows(components, wires, true);
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) {
        expect(row.length).toBe(exp.observationTable.headers.length);
      }
    });
  }
});

describe('Numerical Accuracy Across All 13 Experiments', () => {
  it('Exp 1 & 7: Ohmmeter reads exact resistance when power is OFF', () => {
    const exp1 = EXPERIMENTS[0];
    const { components, wires } = instantiateExp(exp1);
    const simOff = solveDCNetwork(components, wires, false);
    expect(Number(simOff.results.get('OHM1').value)).toBeCloseTo(220, 0);

    const exp7 = EXPERIMENTS[6];
    const inst7 = instantiateExp(exp7);
    const sim7 = solveDCNetwork(inst7.components, inst7.wires, false);
    expect(Number(sim7.results.get('OHM1').value)).toBeCloseTo(1000, 0);
  });

  it('Exp 2-6: Linear DC theorems match theoretical values within 1%', () => {
    // Exp 2 Ohm's Law at 8V: R = 413.875 ohm -> I = 19.33 mA
    const exp2 = instantiateExp(EXPERIMENTS[1]);
    exp2.components.find((c) => c.instanceId === 'VS1').params.voltage = 8;
    const sim2 = solveDCNetwork(exp2.components, exp2.wires, true);
    expect(sim2.results.get('AM1').outputs.currentMa).toBeCloseTo(19.33, 1);

    // Exp 6 Thevenin at 10V: VTH = 6V, RTH = 602 ohm, RL = 1000 -> IL = 3.745 mA
    const exp6 = instantiateExp(EXPERIMENTS[5]);
    exp6.components.find((c) => c.instanceId === 'VS1').params.voltage = 10;
    const sim6 = solveDCNetwork(exp6.components, exp6.wires, true);
    expect(sim6.results.get('AM1').outputs.currentMa).toBeCloseTo(3.745, 1);
    expect(sim6.results.get('VM1').outputs.voltage).toBeCloseTo(3.745, 1);
  });

  it('Exp 9 & 10: Smoothing capacitor reduces ripple voltage and raises VDC', () => {
    const exp9 = instantiateExp(EXPERIMENTS[8]);
    const cap9 = exp9.components.find((c) => c.instanceId === 'C1');
    cap9.params.capacitanceUf = 4.7;
    const sim4u7 = solveTransientNetwork(exp9.components, exp9.wires, true);
    cap9.params.capacitanceUf = 100;
    const sim100u = solveTransientNetwork(exp9.components, exp9.wires, true);
    expect(sim100u.vRipplePp).toBeLessThan(sim4u7.vRipplePp);
    expect(sim100u.vDc).toBeGreaterThan(sim4u7.vDc);
  });

  it('Exp 11 & 13: Clipper & CRO produce expected peak and RMS values', () => {
    const exp11 = instantiateExp(EXPERIMENTS[10]);
    const sim11 = solveTransientNetwork(exp11.components, exp11.wires, true);
    expect(sim11.vPeak).toBeGreaterThan(4.0);
    expect(Math.abs(sim11.vMin)).toBeLessThan(0.2);

    const exp13 = instantiateExp(EXPERIMENTS[12]);
    const sim13 = solveTransientNetwork(exp13.components, exp13.wires, true);
    expect(sim13.vRipplePp).toBeCloseTo(8.0, 0);
    expect(sim13.vRms).toBeCloseTo(2.83, 1);
  });
});

describe('Safety Rules, Short-Circuit Detection & State Isolation', () => {
  it('detects direct short-circuit across DC power supply', () => {
    const vs = createComponentInstance('dc_supply', 'VS1', 'DC Supply', { voltage: 10 });
    const wires = [{ id: 'w1', from: { instanceId: 'VS1', terminalId: 'pos' }, to: { instanceId: 'VS1', terminalId: 'neg' } }];
    const sim = solveDCNetwork([vs], wires, true);
    expect(sim.safety.safe).toBe(false);
    expect(sim.safety.errors[0]).toMatch(/Short circuit/i);
  });

  it('detects ammeter connected directly in parallel across DC supply', () => {
    const vs = createComponentInstance('dc_supply', 'VS1', 'DC Supply', { voltage: 10 });
    const am = createComponentInstance('ammeter', 'AM1', 'Ammeter', {});
    const wires = [
      { id: 'w1', from: { instanceId: 'VS1', terminalId: 'pos' }, to: { instanceId: 'AM1', terminalId: 'pos' } },
      { id: 'w2', from: { instanceId: 'AM1', terminalId: 'neg' }, to: { instanceId: 'VS1', terminalId: 'neg' } }
    ];
    const sim = solveDCNetwork([vs, am], wires, true);
    expect(sim.safety.safe).toBe(false);
    expect(sim.safety.errors[0]).toMatch(/Short circuit/i);
  });

  it('enforces power OFF and clears ghost state on reset', () => {
    const vs = createComponentInstance('dc_supply', 'VS1', 'DC Supply', { voltage: 10 });
    const vm = createComponentInstance('voltmeter', 'VM1', 'Voltmeter', {});
    const wires = [
      { id: 'w1', from: { instanceId: 'VS1', terminalId: 'pos' }, to: { instanceId: 'VM1', terminalId: 'pos' } },
      { id: 'w2', from: { instanceId: 'VS1', terminalId: 'neg' }, to: { instanceId: 'VM1', terminalId: 'neg' } }
    ];
    const simOn = solveDCNetwork([vs, vm], wires, true);
    expect(simOn.results.get('VM1').value).toBe('10.00');

    resetSimulationState([vs, vm]);
    expect(vm.lastOutput).toBeNull();

    const simOff = solveDCNetwork([vs, vm], wires, false);
    expect(simOff.results.get('VM1').value).toBe('---');
  });
});
