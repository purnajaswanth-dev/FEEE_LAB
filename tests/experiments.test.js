import { describe, it, expect } from 'vitest';
import { EXPERIMENTS } from '../src/curriculum/experiments.js';
import { createComponentInstance } from '../src/engine/components.js';
import { solveDCNetwork } from '../src/engine/solver.js';
import { verifyExperiment } from '../src/engine/verifier.js';
import { resetSimulationState } from '../src/engine/netlist.js';

describe('FEEE Virtual Lab (FIC 120L) — All 13 Experiments', () => {
  it('contains all 13 experiments from the SRM manual', () => {
    expect(EXPERIMENTS.length).toBe(13);
  });

  for (const exp of EXPERIMENTS) {
    it(`Exp ${exp.number} (${exp.shortTitle}): passes reference verification & 1-to-1 observation table`, () => {
      const components = exp.components.map((c) =>
        createComponentInstance(c.typeId, c.instanceId, c.label, c.params)
      );
      const wires = exp.referenceWires.map((w, i) => ({
        id: `ref_${i}`,
        from: { ...w.from },
        to: { ...w.to },
        color: w.color
      }));

      // Save initial params to verify restoration after sweep
      const initialVoltages = components
        .filter((c) => c.typeId === 'dc_supply')
        .map((c) => ({ id: c.instanceId, v: c.params.voltage }));

      const result = verifyExperiment(exp, components, wires, true);
      expect(result.passed, JSON.stringify(result, null, 2)).toBe(true);

      // Verify user's original control values were restored
      for (const item of initialVoltages) {
        const comp = components.find((c) => c.instanceId === item.id);
        expect(comp.params.voltage).toBe(item.v);
      }

      // Verify strict 1-to-1 observation table column alignment
      const rows = exp.observationTable.computeRows(components, wires, true);
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) {
        expect(row.length).toBe(exp.observationTable.headers.length);
      }
    });
  }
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
