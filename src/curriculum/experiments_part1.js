import { solveDCNetwork } from '../engine/solver.js';

export const EXPERIMENTS_PART_1 = [
  {
    id: 'exp1_intro_electrical',
    number: 1,
    title: 'Introduction to Electrical Lab to Know Different Components',
    shortTitle: 'Exp 1: Intro to Electrical Lab',
    kitName: 'SINCOM SE-629DM & DMM',
    mode: 'reference_study',
    solverType: 'dc',
    aim: 'To know basic electrical parameters and different components in the electrical laboratory (Trainer Kits, Digital Multimeter, Resistors, Capacitors, Inductors).',
    apparatus: [
      { name: 'Trainer Kit (SINCOM SE-629DM / AL-E033B)', range: '0–12V DC, 0–20V, 0–20mA', qty: '01' },
      { name: 'Digital Multimeter (DMM)', range: '230V, 0–10A, 0–2MΩ', qty: '02' },
      { name: 'Connecting Patch Cords', range: '4mm Banana Plugs', qty: 'As Required' }
    ],
    theory: 'Foundations of Electrical Engineering lab introduces Voltage (V), Current (I), Resistance (R), Capacitance (C), Inductance (L), Power (P = V×I = I²R), and Impedance (Z² = R² + X²). Trainer kits provide dual 0–12V DC variable supplies, built-in digital voltmeter (0–20V), digital ammeter (0–20mA), and discrete resistor banks (R1A–R3B).',
    formulas: [
      'Voltage: V = I × R (Volts)',
      'Resistance: R = V / I (Ohms, Ω)',
      'Power: P = V × I = I² × R (Watts)',
      'Capacitance: C = Q / V (Farads)',
      'Inductance: VL = −L(di/dt) (Henry)'
    ],
    procedure: [
      'Inspect the Trainer Kit front panel: identify the 0–12V DC Variable Power Supplies, Power ON/OFF Rocker Switch, Digital Voltmeter (0–20V), and Digital Ammeter (0–20mA).',
      'Test a resistor on the bench by connecting the Digital Ohmmeter across its terminals with power OFF.',
      'Energize the Variable DC Supply, connect the Voltmeter in parallel across (+) and (−), and vary the voltage knob from 0V to 12V.'
    ],
    precautions: [
      'Keep the voltage control knob at minimum position before switching ON.',
      'Never connect an Ammeter directly across a voltage source.',
      'Switch OFF power before changing or removing patch cords.'
    ],
    components: [
      { instanceId: 'VS1', typeId: 'dc_supply', label: 'DC Supply (0-12V)', params: { voltage: 8 } },
      { instanceId: 'VM1', typeId: 'voltmeter', label: 'Digital Voltmeter', params: { range: '20V' } },
      { instanceId: 'R1A', typeId: 'resistor', label: 'Resistor R1A', params: { resistance: 220 } },
      { instanceId: 'OHM1', typeId: 'ohmmeter', label: 'DMM (Ohmmeter)', params: {} }
    ],
    referenceWires: [
      { from: { instanceId: 'VS1', terminalId: 'pos' }, to: { instanceId: 'VM1', terminalId: 'pos' }, color: '#e53935' },
      { from: { instanceId: 'VS1', terminalId: 'neg' }, to: { instanceId: 'VM1', terminalId: 'neg' }, color: '#334155' },
      { from: { instanceId: 'R1A', terminalId: 'a' }, to: { instanceId: 'OHM1', terminalId: 'pos' }, color: '#fbc02d' },
      { from: { instanceId: 'R1A', terminalId: 'b' }, to: { instanceId: 'OHM1', terminalId: 'neg' }, color: '#1e88e5' }
    ],
    observationTable: {
      headers: ['Parameter', 'Measuring Unit', 'Symbol', 'Formula'],
      computeRows: () => [
        ['Voltage', 'Volt', 'V or E', 'V = I × R'],
        ['Resistance', 'Ohm', 'R or Ω', 'R = V / I'],
        ['Current', 'Ampere', 'I or i', 'I = V / R'],
        ['Capacitance', 'Farad', 'C', 'C = Q / V'],
        ['Conductance', 'Siemens', 'G', 'G = 1 / R'],
        ['Power', 'Watts', 'W', 'P = V × I = I²R'],
        ['Inductance', 'Henry', 'L', 'VL = −L(di/dt)'],
        ['Frequency', 'Hertz', 'Hz', 'f = 1 / T']
      ]
    }
  },

  {
    id: 'exp2_ohms_law',
    number: 2,
    title: "Affirmation of Ohm's Law",
    shortTitle: "Exp 2: Ohm's Law",
    kitName: 'SINCOM SE-629DM',
    mode: 'circuit',
    solverType: 'dc',
    requiredTypes: ['dc_supply', 'ammeter', 'voltmeter', 'resistor'],
    aim: "To verify Ohm's law through theoretical and practical calculations for the given series-parallel resistor network and plot the V–I graph.",
    apparatus: [
      { name: 'Trainer Kit', range: '0–12V DC', qty: '01' },
      { name: 'Digital Multimeter (Voltmeter & Ammeter)', range: '0–20V, 0–200mA', qty: '02' },
      { name: 'Connecting Wires', range: 'Patch Cords', qty: 'As Required' }
    ],
    theory: "Ohm's Law states that the current flowing through a conductor is directly proportional to the potential difference across its ends at constant temperature: V = I × R. For the trainer network, R2A and R3A are in parallel, and this combination is in series with R1A.",
    formulas: [
      'R = (R2A × R3A) / (R2A + R3A) + R1A',
      'I (Theoretical) = (V / R) × 1000 mA'
    ],
    procedure: [
      'Note or adjust resistance values R1A, R2A, R3A on the trainer kit.',
      'Connect (+) of Variable DC Supply to (+) of Ammeter (0–200mA), and (−) of Ammeter to R1A.',
      'Connect the other end of R1A to the parallel junction of R2A and R3A, returning both to (−) of supply.',
      'Connect Voltmeter (0–20V) in parallel across the DC Supply.',
      'Switch ON power and vary voltage to 4V, 6V, 8V, and 10V; record Ammeter readings.'
    ],
    precautions: [
      'Avoid loose connections.',
      'Keep the Voltage control knob at minimum position initially.',
      'Connect Ammeter strictly in series and Voltmeter in parallel.'
    ],
    components: [
      { instanceId: 'VS1', typeId: 'dc_supply', label: 'Variable Supply V1 (0-12V)', params: { voltage: 4 } },
      { instanceId: 'VM1', typeId: 'voltmeter', label: 'Voltmeter (0-20V)', params: { range: '20V' } },
      { instanceId: 'AM1', typeId: 'ammeter', label: 'Ammeter (0-200mA)', params: { unitScale: 'mA' } },
      { instanceId: 'R1A', typeId: 'resistor', label: 'Resistor R1A', params: { resistance: 220 } },
      { instanceId: 'R2A', typeId: 'resistor', label: 'Resistor R2A', params: { resistance: 330 } },
      { instanceId: 'R3A', typeId: 'resistor', label: 'Resistor R3A', params: { resistance: 470 } }
    ],
    referenceWires: [
      { from: { instanceId: 'VS1', terminalId: 'pos' }, to: { instanceId: 'VM1', terminalId: 'pos' }, color: '#e53935' },
      { from: { instanceId: 'VS1', terminalId: 'neg' }, to: { instanceId: 'VM1', terminalId: 'neg' }, color: '#334155' },
      { from: { instanceId: 'VS1', terminalId: 'pos' }, to: { instanceId: 'AM1', terminalId: 'pos' }, color: '#e53935' },
      { from: { instanceId: 'AM1', terminalId: 'neg' }, to: { instanceId: 'R1A', terminalId: 'a' }, color: '#fbc02d' },
      { from: { instanceId: 'R1A', terminalId: 'b' }, to: { instanceId: 'R2A', terminalId: 'a' }, color: '#43a047' },
      { from: { instanceId: 'R1A', terminalId: 'b' }, to: { instanceId: 'R3A', terminalId: 'a' }, color: '#8e24aa' },
      { from: { instanceId: 'R2A', terminalId: 'b' }, to: { instanceId: 'VS1', terminalId: 'neg' }, color: '#1e88e5' },
      { from: { instanceId: 'R3A', terminalId: 'b' }, to: { instanceId: 'VS1', terminalId: 'neg' }, color: '#334155' }
    ],
    observationTable: {
      headers: ['S.No', 'Input V (Volt)', 'Total R (Ω)', 'I Theoretical (mA)', 'I Practical (mA)'],
      computeRows: (components, wires, powered) => {
        const vs = components.find((c) => c.instanceId === 'VS1');
        const am = components.find((c) => c.instanceId === 'AM1');
        const r1 = Number(components.find((c) => c.instanceId === 'R1A')?.params.resistance ?? 220);
        const r2 = Number(components.find((c) => c.instanceId === 'R2A')?.params.resistance ?? 330);
        const r3 = Number(components.find((c) => c.instanceId === 'R3A')?.params.resistance ?? 470);
        const rTotal = (r2 * r3) / (r2 + r3) + r1;
        const origV = vs.params.voltage;
        const rows = [];
        try {
          [4, 6, 8, 10].forEach((v, idx) => {
            const iTheo = (v / rTotal) * 1000;
            let iPrac = '---';
            if (powered) {
              vs.params.voltage = v;
              const sim = solveDCNetwork(components, wires, true);
              if (sim.safety.safe) {
                iPrac = Math.abs(sim.results.get(am.instanceId)?.outputs.currentMa ?? 0).toFixed(2);
              }
            }
            rows.push([String(idx + 1), `${v} V`, rTotal.toFixed(2), iTheo.toFixed(2), iPrac]);
          });
        } finally {
          vs.params.voltage = origV;
        }
        return rows;
      }
    },
    graphConfig: {
      title: 'Ohm’s Law: V vs I Characteristics',
      xLabel: 'Voltage V (Volts)',
      yLabel: 'Current I (mA)',
      computeSeries: (components, wires, powered) => {
        const vs = components.find((c) => c.instanceId === 'VS1');
        const am = components.find((c) => c.instanceId === 'AM1');
        const origV = vs.params.voltage;
        const pts = [];
        try {
          for (const v of [0, 2, 4, 6, 8, 10, 12]) {
            vs.params.voltage = v;
            const sim = solveDCNetwork(components, wires, powered);
            const iMa = powered && sim.safety.safe ? Math.abs(sim.results.get(am.instanceId)?.outputs.currentMa ?? 0) : 0;
            pts.push({ x: v, y: iMa });
          }
        } finally {
          vs.params.voltage = origV;
        }
        return [{ label: 'Practical I (mA)', color: '#3b8e90', points: pts }];
      }
    }
  },

  {
    id: 'exp3_kvl',
    number: 3,
    title: "Affirmation of Kirchhoff's Voltage Law (KVL)",
    shortTitle: 'Exp 3: KVL',
    kitName: 'AL-E033B / SINCOM',
    mode: 'circuit',
    solverType: 'dc',
    requiredTypes: ['dc_supply', 'voltmeter', 'resistor'],
    aim: "To verify Kirchhoff's Voltage Law (ΣIR + Σemf = 0) for a series resistive loop through theoretical and practical measurements.",
    apparatus: [
      { name: 'Trainer Kit', range: '0–12V DC', qty: '01' },
      { name: 'Digital Multimeters (Voltmeters)', range: '0–20V', qty: '02+' },
      { name: 'Connecting Wires', range: 'Patch Cords', qty: 'As Required' }
    ],
    theory: "Kirchhoff's Voltage Law states that the algebraic sum of all voltages around any closed loop in a network is zero: V = V1 + V2 + V3.",
    formulas: [
      'R_total = R1A + R3A + R2A',
      'I = V / R_total',
      'V1 = I × R1A,  V2 = I × R3A,  V3 = I × R2A',
      'V = V1 + V2 + V3'
    ],
    procedure: [
      'Connect R1A, R3A, and R2A in series across the Variable DC Supply (0–12V).',
      'Connect Voltmeters V1 across R1A, V2 across R3A, and V3 across R2A.',
      'Switch ON power, apply 8V and 10V, and verify V = V1 + V2 + V3.'
    ],
    precautions: ['Avoid loose connections.', 'Keep voltage knob at minimum initially.'],
    components: [
      { instanceId: 'VS1', typeId: 'dc_supply', label: 'Variable Supply (0-12V)', params: { voltage: 8 } },
      { instanceId: 'V_SRC', typeId: 'voltmeter', label: 'Supply Voltmeter V', params: { range: '20V' } },
      { instanceId: 'V1', typeId: 'voltmeter', label: 'Voltmeter V1 (across R1A)', params: { range: '20V' } },
      { instanceId: 'V2', typeId: 'voltmeter', label: 'Voltmeter V2 (across R3A)', params: { range: '20V' } },
      { instanceId: 'V3', typeId: 'voltmeter', label: 'Voltmeter V3 (across R2A)', params: { range: '20V' } },
      { instanceId: 'R1A', typeId: 'resistor', label: 'Resistor R1A', params: { resistance: 220 } },
      { instanceId: 'R3A', typeId: 'resistor', label: 'Resistor R3A', params: { resistance: 330 } },
      { instanceId: 'R2A', typeId: 'resistor', label: 'Resistor R2A', params: { resistance: 470 } }
    ],
    referenceWires: [
      { from: { instanceId: 'VS1', terminalId: 'pos' }, to: { instanceId: 'V_SRC', terminalId: 'pos' }, color: '#e53935' },
      { from: { instanceId: 'VS1', terminalId: 'neg' }, to: { instanceId: 'V_SRC', terminalId: 'neg' }, color: '#334155' },
      { from: { instanceId: 'VS1', terminalId: 'pos' }, to: { instanceId: 'R1A', terminalId: 'a' }, color: '#e53935' },
      { from: { instanceId: 'R1A', terminalId: 'b' }, to: { instanceId: 'R3A', terminalId: 'a' }, color: '#fbc02d' },
      { from: { instanceId: 'R3A', terminalId: 'b' }, to: { instanceId: 'R2A', terminalId: 'a' }, color: '#43a047' },
      { from: { instanceId: 'R2A', terminalId: 'b' }, to: { instanceId: 'VS1', terminalId: 'neg' }, color: '#1e88e5' },
      { from: { instanceId: 'R1A', terminalId: 'a' }, to: { instanceId: 'V1', terminalId: 'pos' }, color: '#fb8c00' },
      { from: { instanceId: 'R1A', terminalId: 'b' }, to: { instanceId: 'V1', terminalId: 'neg' }, color: '#37474f' },
      { from: { instanceId: 'R3A', terminalId: 'a' }, to: { instanceId: 'V2', terminalId: 'pos' }, color: '#8e24aa' },
      { from: { instanceId: 'R3A', terminalId: 'b' }, to: { instanceId: 'V2', terminalId: 'neg' }, color: '#37474f' },
      { from: { instanceId: 'R2A', terminalId: 'a' }, to: { instanceId: 'V3', terminalId: 'pos' }, color: '#00acc1' },
      { from: { instanceId: 'R2A', terminalId: 'b' }, to: { instanceId: 'V3', terminalId: 'neg' }, color: '#37474f' }
    ],
    observationTable: {
      headers: ['I/P V', 'V1 (T)', 'V1 (P)', 'V2 (T)', 'V2 (P)', 'V3 (T)', 'V3 (P)', 'ΣV (P)'],
      computeRows: (components, wires, powered) => {
        const vs = components.find((c) => c.instanceId === 'VS1');
        const r1 = Number(components.find((c) => c.instanceId === 'R1A')?.params.resistance ?? 220);
        const r3 = Number(components.find((c) => c.instanceId === 'R3A')?.params.resistance ?? 330);
        const r2 = Number(components.find((c) => c.instanceId === 'R2A')?.params.resistance ?? 470);
        const rTot = r1 + r3 + r2;
        const origV = vs.params.voltage;
        const rows = [];
        try {
          for (const v of [8, 10]) {
            const i = v / rTot;
            const v1T = i * r1;
            const v2T = i * r3;
            const v3T = i * r2;
            let p1 = '---', p2 = '---', p3 = '---', pSum = '---';
            if (powered) {
              vs.params.voltage = v;
              const sim = solveDCNetwork(components, wires, true);
              if (sim.safety.safe) {
                const n1 = Math.abs(sim.results.get('V1')?.outputs.voltage ?? 0);
                const n2 = Math.abs(sim.results.get('V2')?.outputs.voltage ?? 0);
                const n3 = Math.abs(sim.results.get('V3')?.outputs.voltage ?? 0);
                p1 = n1.toFixed(2);
                p2 = n2.toFixed(2);
                p3 = n3.toFixed(2);
                pSum = (n1 + n2 + n3).toFixed(2);
              }
            }
            rows.push([`${v}V`, v1T.toFixed(2), p1, v2T.toFixed(2), p2, v3T.toFixed(2), p3, pSum]);
          }
        } finally {
          vs.params.voltage = origV;
        }
        return rows;
      }
    }
  },

  {
    id: 'exp4_kcl',
    number: 4,
    title: "Affirmation of Kirchhoff's Current Law (KCL)",
    shortTitle: 'Exp 4: KCL',
    kitName: 'AL-E033B / SINCOM',
    mode: 'circuit',
    solverType: 'dc',
    requiredTypes: ['dc_supply', 'ammeter', 'resistor'],
    aim: "To verify Kirchhoff's Current Law (ΣI = 0 at any junction: I1 = I2 + I3) through theoretical and practical measurements.",
    apparatus: [
      { name: 'Trainer Kit', range: '0–12V DC', qty: '01' },
      { name: 'Digital Multimeters (Ammeters)', range: '0–200mA', qty: '03' },
      { name: 'Connecting Wires', range: 'Patch Cords', qty: 'As Required' }
    ],
    theory: "Kirchhoff's Current Law states that in any electrical network, the algebraic sum of currents meeting at a junction is zero: I1 = I2 + I3.",
    formulas: [
      'R = (R2A × R3A) / (R2A + R3A) + R1A',
      'I1 = (V / R) mA',
      'I2 = I1 × R3A / (R2A + R3A) mA',
      'I3 = I1 × R2A / (R2A + R3A) mA'
    ],
    procedure: [
      'Connect (+) of Variable Supply through Ammeter A1 (I1) and R1A to the parallel junction.',
      'From the junction, connect branch 1 through Ammeter A2 (I2) and R2A to (−), and branch 2 through R3A and Ammeter A3 (I3) to (−).',
      'Apply 8V and 10V and verify I1 = I2 + I3.'
    ],
    precautions: ['Connect Ammeters in series in each branch.', 'Avoid loose connections.'],
    components: [
      { instanceId: 'VS1', typeId: 'dc_supply', label: 'Variable Supply (0-12V)', params: { voltage: 8 } },
      { instanceId: 'VM1', typeId: 'voltmeter', label: 'Supply Voltmeter V', params: { range: '20V' } },
      { instanceId: 'A1', typeId: 'ammeter', label: 'Ammeter A1 (I1)', params: { unitScale: 'mA' } },
      { instanceId: 'A2', typeId: 'ammeter', label: 'Ammeter A2 (I2)', params: { unitScale: 'mA' } },
      { instanceId: 'A3', typeId: 'ammeter', label: 'Ammeter A3 (I3)', params: { unitScale: 'mA' } },
      { instanceId: 'R1A', typeId: 'resistor', label: 'Resistor R1A', params: { resistance: 220 } },
      { instanceId: 'R2A', typeId: 'resistor', label: 'Resistor R2A', params: { resistance: 330 } },
      { instanceId: 'R3A', typeId: 'resistor', label: 'Resistor R3A', params: { resistance: 470 } }
    ],
    referenceWires: [
      { from: { instanceId: 'VS1', terminalId: 'pos' }, to: { instanceId: 'VM1', terminalId: 'pos' }, color: '#e53935' },
      { from: { instanceId: 'VS1', terminalId: 'neg' }, to: { instanceId: 'VM1', terminalId: 'neg' }, color: '#334155' },
      { from: { instanceId: 'VS1', terminalId: 'pos' }, to: { instanceId: 'A1', terminalId: 'pos' }, color: '#e53935' },
      { from: { instanceId: 'A1', terminalId: 'neg' }, to: { instanceId: 'R1A', terminalId: 'a' }, color: '#fbc02d' },
      { from: { instanceId: 'R1A', terminalId: 'b' }, to: { instanceId: 'A2', terminalId: 'pos' }, color: '#43a047' },
      { from: { instanceId: 'A2', terminalId: 'neg' }, to: { instanceId: 'R2A', terminalId: 'a' }, color: '#00acc1' },
      { from: { instanceId: 'R2A', terminalId: 'b' }, to: { instanceId: 'VS1', terminalId: 'neg' }, color: '#1e88e5' },
      { from: { instanceId: 'R1A', terminalId: 'b' }, to: { instanceId: 'R3A', terminalId: 'a' }, color: '#8e24aa' },
      { from: { instanceId: 'R3A', terminalId: 'b' }, to: { instanceId: 'A3', terminalId: 'pos' }, color: '#fb8c00' },
      { from: { instanceId: 'A3', terminalId: 'neg' }, to: { instanceId: 'VS1', terminalId: 'neg' }, color: '#334155' }
    ],
    observationTable: {
      headers: ['V (Volts)', 'I1 (T)', 'I1 (P)', 'I2 (T)', 'I2 (P)', 'I3 (T)', 'I3 (P)', 'I2+I3 (P)'],
      computeRows: (components, wires, powered) => {
        const vs = components.find((c) => c.instanceId === 'VS1');
        const r1 = Number(components.find((c) => c.instanceId === 'R1A')?.params.resistance ?? 220);
        const r2 = Number(components.find((c) => c.instanceId === 'R2A')?.params.resistance ?? 330);
        const r3 = Number(components.find((c) => c.instanceId === 'R3A')?.params.resistance ?? 470);
        const rEq = (r2 * r3) / (r2 + r3) + r1;
        const origV = vs.params.voltage;
        const rows = [];
        try {
          for (const v of [8, 10]) {
            const i1T = (v / rEq) * 1000;
            const i2T = i1T * (r3 / (r2 + r3));
            const i3T = i1T * (r2 / (r2 + r3));
            let p1 = '---', p2 = '---', p3 = '---', pSum = '---';
            if (powered) {
              vs.params.voltage = v;
              const sim = solveDCNetwork(components, wires, true);
              if (sim.safety.safe) {
                const n1 = Math.abs(sim.results.get('A1')?.outputs.currentMa ?? 0);
                const n2 = Math.abs(sim.results.get('A2')?.outputs.currentMa ?? 0);
                const n3 = Math.abs(sim.results.get('A3')?.outputs.currentMa ?? 0);
                p1 = n1.toFixed(2);
                p2 = n2.toFixed(2);
                p3 = n3.toFixed(2);
                pSum = (n2 + n3).toFixed(2);
              }
            }
            rows.push([`${v}V`, i1T.toFixed(2), p1, i2T.toFixed(2), p2, i3T.toFixed(2), p3, pSum]);
          }
        } finally {
          vs.params.voltage = origV;
        }
        return rows;
      }
    }
  },

  {
    id: 'exp5_superposition',
    number: 5,
    title: 'Affirmation of Superposition Theorem',
    shortTitle: 'Exp 5: Superposition Theorem',
    kitName: 'SINCOM SE-629DM / AL-E033B',
    mode: 'circuit',
    solverType: 'dc',
    requiredTypes: ['dc_supply', 'ammeter', 'resistor'],
    aim: 'To verify the Superposition Theorem (I = I′ + I″) in a linear bilateral network with two independent DC voltage sources V1 and V2.',
    apparatus: [
      { name: 'Trainer Kit (Dual 0–12V Sources)', range: '0–12V DC', qty: '01' },
      { name: 'Digital Ammeter', range: '0–20mA', qty: '01' },
      { name: 'Connecting Wires', range: 'Patch Cords', qty: 'As Required' }
    ],
    theory: 'In any linear network containing more than one source of emf, the resultant current in any branch is the algebraic sum of the currents produced by each emf acting alone, with all other sources replaced by their internal resistances (short circuit for ideal voltage sources).',
    formulas: [
      'Case 1 (V1 alone, V2=0V): R = (R2A×R3A)/(R2A+R3A) + R1A,  I′ = (V1/R) × R3A/(R2A+R3A)',
      'Case 2 (V2 alone, V1=0V): R = (R1A×R2A)/(R1A+R2A) + R3A,  I″ = (V2/R) × R1A/(R1A+R2A)',
      'Resultant Current: I = I′ + I″'
    ],
    procedure: [
      'Connect V1 through R1A to the center junction, and V2 through R3A to the same junction.',
      'Connect Ammeter (0–20mA) in series with R2A from the junction to common ground (−).',
      'Set V1 = 8V, V2 = 8V and note total current I.',
      'Set V2 = 0V (shorted) with V1 = 8V and note I′; then set V1 = 0V with V2 = 8V and note I″.',
      'Repeat for 10V and verify I = I′ + I″.'
    ],
    precautions: ['Avoid loose connections.', 'Set unused source to 0V (shorted) when measuring individual responses.'],
    components: [
      { instanceId: 'V1', typeId: 'dc_supply', label: 'Source V1 (0-12V)', params: { voltage: 8 } },
      { instanceId: 'V2', typeId: 'dc_supply', label: 'Source V2 (0-12V)', params: { voltage: 8 } },
      { instanceId: 'AM1', typeId: 'ammeter', label: 'Center Branch Ammeter (I2)', params: { unitScale: 'mA' } },
      { instanceId: 'R1A', typeId: 'resistor', label: 'Resistor R1A', params: { resistance: 470 } },
      { instanceId: 'R2A', typeId: 'resistor', label: 'Resistor R2A', params: { resistance: 1000 } },
      { instanceId: 'R3A', typeId: 'resistor', label: 'Resistor R3A', params: { resistance: 470 } }
    ],
    referenceWires: [
      { from: { instanceId: 'V1', terminalId: 'neg' }, to: { instanceId: 'V2', terminalId: 'neg' }, color: '#334155' },
      { from: { instanceId: 'V1', terminalId: 'pos' }, to: { instanceId: 'R1A', terminalId: 'a' }, color: '#e53935' },
      { from: { instanceId: 'V2', terminalId: 'pos' }, to: { instanceId: 'R3A', terminalId: 'a' }, color: '#fb8c00' },
      { from: { instanceId: 'R1A', terminalId: 'b' }, to: { instanceId: 'R3A', terminalId: 'b' }, color: '#fbc02d' },
      { from: { instanceId: 'R1A', terminalId: 'b' }, to: { instanceId: 'AM1', terminalId: 'pos' }, color: '#43a047' },
      { from: { instanceId: 'AM1', terminalId: 'neg' }, to: { instanceId: 'R2A', terminalId: 'a' }, color: '#00acc1' },
      { from: { instanceId: 'R2A', terminalId: 'b' }, to: { instanceId: 'V1', terminalId: 'neg' }, color: '#1e88e5' }
    ],
    observationTable: {
      headers: ['V1, V2', "I' (T)", "I' (P)", 'I" (T)', 'I" (P)', 'I=I\'+I" (T)', 'I Both (P)'],
      computeRows: (components, wires, powered) => {
        const v1 = components.find((c) => c.instanceId === 'V1');
        const v2 = components.find((c) => c.instanceId === 'V2');
        const am = components.find((c) => c.instanceId === 'AM1');
        const r1 = Number(components.find((c) => c.instanceId === 'R1A')?.params.resistance ?? 470);
        const r2 = Number(components.find((c) => c.instanceId === 'R2A')?.params.resistance ?? 1000);
        const r3 = Number(components.find((c) => c.instanceId === 'R3A')?.params.resistance ?? 470);

        const orig1 = v1.params.voltage;
        const orig2 = v2.params.voltage;
        const rows = [];
        try {
          for (const v of [8, 10]) {
            const req1 = (r2 * r3) / (r2 + r3) + r1;
            const i1T = ((v / req1) * (r3 / (r2 + r3))) * 1000;
            const req2 = (r1 * r2) / (r1 + r2) + r3;
            const i2T = ((v / req2) * (r1 / (r1 + r2))) * 1000;
            const iTotT = i1T + i2T;

            let p1 = '---', p2 = '---', pBoth = '---';
            if (powered) {
              v1.params.voltage = v; v2.params.voltage = 0;
              const s1 = solveDCNetwork(components, wires, true);
              v1.params.voltage = 0; v2.params.voltage = v;
              const s2 = solveDCNetwork(components, wires, true);
              v1.params.voltage = v; v2.params.voltage = v;
              const sB = solveDCNetwork(components, wires, true);
              if (s1.safety.safe && s2.safety.safe && sB.safety.safe) {
                p1 = Math.abs(s1.results.get(am.instanceId)?.outputs.currentMa ?? 0).toFixed(2);
                p2 = Math.abs(s2.results.get(am.instanceId)?.outputs.currentMa ?? 0).toFixed(2);
                pBoth = Math.abs(sB.results.get(am.instanceId)?.outputs.currentMa ?? 0).toFixed(2);
              }
            }
            rows.push([`${v}V, ${v}V`, i1T.toFixed(2), p1, i2T.toFixed(2), p2, iTotT.toFixed(2), pBoth]);
          }
        } finally {
          v1.params.voltage = orig1;
          v2.params.voltage = orig2;
        }
        return rows;
      }
    }
  },

  {
    id: 'exp6_thevenin',
    number: 6,
    title: "Affirmation of Thevenin's Theorem",
    shortTitle: "Exp 6: Thevenin's Theorem",
    kitName: 'SINCOM SE-629ADM',
    mode: 'circuit',
    solverType: 'dc',
    requiredTypes: ['dc_supply', 'ammeter', 'voltmeter', 'resistor'],
    aim: "To verify Thevenin's Theorem by finding VTH, RTH, Load Current IL, and Load Voltage VL both theoretically and practically.",
    apparatus: [
      { name: 'Trainer Kit', range: '0–12V DC', qty: '01' },
      { name: 'Digital Multimeter', range: '0–20V, 0–200mA, Ω', qty: '02' },
      { name: 'Connecting Wires', range: 'Patch Cords', qty: 'As Required' }
    ],
    theory: "Any linear bilateral network can be replaced by a single voltage source VTH (open-circuit voltage across load terminals) in series with an equivalent resistance RTH (effective resistance with all independent sources replaced by internal resistance).",
    formulas: [
      'VTH = Vs × R2B / (R1B + R2B)',
      'RTH = (R1B × R2B) / (R1B + R2B) + R3B',
      'IL = VTH / (RTH + RL) mA',
      'VL = IL × RL Volts'
    ],
    procedure: [
      'Connect the T-network: Vs → R1B → junction (R2B to ground) → R3B → Ammeter (IL) → RL (with Voltmeter VL across RL).',
      'Record IL and VL for Vs = 8V and 10V.',
      'Compare with Thevenin theoretical VTH, RTH, IL, and VL.'
    ],
    precautions: ['Avoid loose connections.', 'Keep voltage knob at minimum initially.'],
    components: [
      { instanceId: 'VS1', typeId: 'dc_supply', label: 'Source Vs (0-12V)', params: { voltage: 8 } },
      { instanceId: 'R1B', typeId: 'resistor', label: 'Resistor R1B', params: { resistance: 220 } },
      { instanceId: 'R2B', typeId: 'resistor', label: 'Resistor R2B', params: { resistance: 330 } },
      { instanceId: 'R3B', typeId: 'resistor', label: 'Resistor R3B', params: { resistance: 470 } },
      { instanceId: 'RL', typeId: 'resistor', label: 'Load Resistor RL', params: { resistance: 1000 } },
      { instanceId: 'AM1', typeId: 'ammeter', label: 'Load Ammeter (IL)', params: { unitScale: 'mA' } },
      { instanceId: 'VM1', typeId: 'voltmeter', label: 'Load Voltmeter (VL)', params: { range: '20V' } }
    ],
    referenceWires: [
      { from: { instanceId: 'VS1', terminalId: 'pos' }, to: { instanceId: 'R1B', terminalId: 'a' }, color: '#e53935' },
      { from: { instanceId: 'R1B', terminalId: 'b' }, to: { instanceId: 'R2B', terminalId: 'a' }, color: '#fbc02d' },
      { from: { instanceId: 'R2B', terminalId: 'b' }, to: { instanceId: 'VS1', terminalId: 'neg' }, color: '#334155' },
      { from: { instanceId: 'R1B', terminalId: 'b' }, to: { instanceId: 'R3B', terminalId: 'a' }, color: '#43a047' },
      { from: { instanceId: 'R3B', terminalId: 'b' }, to: { instanceId: 'AM1', terminalId: 'pos' }, color: '#8e24aa' },
      { from: { instanceId: 'AM1', terminalId: 'neg' }, to: { instanceId: 'RL', terminalId: 'a' }, color: '#fb8c00' },
      { from: { instanceId: 'RL', terminalId: 'b' }, to: { instanceId: 'VS1', terminalId: 'neg' }, color: '#1e88e5' },
      { from: { instanceId: 'RL', terminalId: 'a' }, to: { instanceId: 'VM1', terminalId: 'pos' }, color: '#e53935' },
      { from: { instanceId: 'RL', terminalId: 'b' }, to: { instanceId: 'VM1', terminalId: 'neg' }, color: '#334155' }
    ],
    observationTable: {
      headers: ['Vs', 'VTH (T)', 'RTH (T)', 'IL (T) mA', 'IL (P) mA', 'VL (T) V', 'VL (P) V'],
      computeRows: (components, wires, powered) => {
        const vs = components.find((c) => c.instanceId === 'VS1');
        const am = components.find((c) => c.instanceId === 'AM1');
        const vm = components.find((c) => c.instanceId === 'VM1');
        const r1 = Number(components.find((c) => c.instanceId === 'R1B')?.params.resistance ?? 220);
        const r2 = Number(components.find((c) => c.instanceId === 'R2B')?.params.resistance ?? 330);
        const r3 = Number(components.find((c) => c.instanceId === 'R3B')?.params.resistance ?? 470);
        const rl = Number(components.find((c) => c.instanceId === 'RL')?.params.resistance ?? 1000);
        const rTh = (r1 * r2) / (r1 + r2) + r3;
        const origV = vs.params.voltage;
        const rows = [];
        try {
          for (const v of [8, 10]) {
            const vTh = v * (r2 / (r1 + r2));
            const iLT = (vTh / (rTh + rl)) * 1000;
            const vLT = (iLT / 1000) * rl;
            let iLP = '---', vLP = '---';
            if (powered) {
              vs.params.voltage = v;
              const sim = solveDCNetwork(components, wires, true);
              if (sim.safety.safe) {
                iLP = Math.abs(sim.results.get(am.instanceId)?.outputs.currentMa ?? 0).toFixed(2);
                vLP = Math.abs(sim.results.get(vm.instanceId)?.outputs.voltage ?? 0).toFixed(2);
              }
            }
            rows.push([`${v}V`, vTh.toFixed(2), rTh.toFixed(1), iLT.toFixed(2), iLP, vLT.toFixed(2), vLP]);
          }
        } finally {
          vs.params.voltage = origV;
        }
        return rows;
      }
    }
  },

  {
    id: 'exp7_intro_electronics',
    number: 7,
    title: 'Introduction to Electronics Lab & Resistor Color Code',
    shortTitle: 'Exp 7: Electronics & Color Code',
    kitName: 'NI ELVIS II+ & Breadboard',
    mode: 'reference_study',
    solverType: 'dc',
    aim: 'To identify passive & active components (Resistors, Capacitors, Inductors, Diodes, BJTs, LEDs), decode resistor color bands (CFR & MFR), and understand the solderless breadboard.',
    apparatus: [
      { name: 'Resistors, Inductors, Capacitors', range: 'Various', qty: 'Each two' },
      { name: 'Diode (1N4007), BJT (BC107), LED', range: 'Standard', qty: 'Each one' },
      { name: 'Solderless Breadboard & NI ELVIS II+', range: '30-row protoboard', qty: '01' }
    ],
    theory: 'A breadboard has top/bottom horizontal power rails (+ / −) and middle 5-hole vertical terminal strips (a–e, f–j) separated by a central IC ravine. Resistor values are encoded using 4-band (2 digits + multiplier + tolerance) or 5-band (3 digits + multiplier + tolerance) color codes.',
    formulas: [
      '4-Band R = (10 × D1 + D2) × 10^M ± Tol%',
      '5-Band R = (100 × D1 + 10 × D2 + D3) × 10^M ± Tol%'
    ],
    procedure: [
      'Use the interactive Resistor Color Code Decoder on the bench to test 4-band and 5-band resistors.',
      'Inspect the Breadboard internal connection map (horizontal power buses vs vertical 5-hole strips).',
      'Test Diode polarity (Anode/Cathode) and BJT pins (Collector, Base, Emitter).'
    ],
    precautions: ['Never insert components with power ON.', 'Verify diode silver band (Cathode) and BJT tab (Emitter).'],
    components: [
      { instanceId: 'R_TEST', typeId: 'resistor', label: 'Test Resistor', params: { resistance: 1000 } },
      { instanceId: 'OHM1', typeId: 'ohmmeter', label: 'NI ELVIS DMM (Ω)', params: {} }
    ],
    referenceWires: [
      { from: { instanceId: 'R_TEST', terminalId: 'a' }, to: { instanceId: 'OHM1', terminalId: 'pos' }, color: '#e53935' },
      { from: { instanceId: 'R_TEST', terminalId: 'b' }, to: { instanceId: 'OHM1', terminalId: 'neg' }, color: '#334155' }
    ],
    observationTable: {
      headers: ['Color', 'Digit', 'Multiplier', 'Tolerance'],
      computeRows: () => [
        ['Black', '0', '×10⁰ (1 Ω)', '—'],
        ['Brown', '1', '×10¹ (10 Ω)', '±1%'],
        ['Red', '2', '×10² (100 Ω)', '±2%'],
        ['Orange', '3', '×10³ (1 kΩ)', '—'],
        ['Yellow', '4', '×10⁴ (10 kΩ)', '—'],
        ['Green', '5', '×10⁵ (100 kΩ)', '±0.5%'],
        ['Blue', '6', '×10⁶ (1 MΩ)', '±0.25%'],
        ['Violet', '7', '×10⁷ (10 MΩ)', '±0.1%'],
        ['Gold', '—', '×10⁻¹ (0.1 Ω)', '±5%'],
        ['Silver', '—', '×10⁻² (0.01 Ω)', '±10%']
      ]
    }
  }
];
