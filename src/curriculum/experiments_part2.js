import { solveDCNetwork, solveTransientNetwork } from '../engine/solver.js';

export const EXPERIMENTS_PART_2 = [
  {
    id: 'exp8_diode_vi',
    number: 8,
    title: 'V-I Characteristics of PN Junction Diode (1N4007)',
    shortTitle: 'Exp 8: PN Diode V-I',
    kitName: 'NI ELVIS II+ & Breadboard',
    mode: 'circuit',
    solverType: 'dc',
    requiredTypes: ['dc_supply', 'resistor', 'diode_1n4007', 'ammeter', 'voltmeter'],
    aim: 'To study the Volt-Ampere characteristics of a Silicon PN Junction Diode (1N4007) in forward and reverse bias conditions.',
    apparatus: [
      { name: 'Resistor', range: '1 kΩ', qty: '01' },
      { name: 'PN Junction Diode', range: '1N4007', qty: '01' },
      { name: 'NI ELVIS II+ Kit & Breadboard', range: '0–30V Virtual Supply & DMM', qty: '01' }
    ],
    theory: 'In Forward Bias (Anode to +, Cathode to −), the diode blocks current until the barrier potential (~0.6–0.7V for Silicon) is overcome, after which current rises exponentially. In Reverse Bias, only a tiny leakage current (µA) flows.',
    formulas: [
      'Shockley Equation: I = Is × (exp(V / (n·VT)) − 1)',
      'Cut-in Voltage (Silicon 1N4007): Vγ ≈ 0.65 – 0.7 V'
    ],
    procedure: [
      'Connect Variable DC Supply (+) → 1kΩ Resistor → Ammeter (+) → Ammeter (−) → Diode Anode → Diode Cathode → Supply (−).',
      'Connect Voltmeter across the Diode (Anode to +, Cathode to −).',
      'Sweep supply in steps (0.3V to 2V in 0.3V steps, then 4V to 12V) and record Vf and If.',
      'For Reverse Bias, reverse the Diode (Cathode to Ammeter −, Anode to GND) and sweep 1V to 12V.'
    ],
    precautions: ['Always use the 1kΩ series current-limiting resistor.', 'Check diode silver band (Cathode) orientation.'],
    components: [
      { instanceId: 'VS1', typeId: 'dc_supply', label: 'ELVIS Variable DC (0-30V)', params: { voltage: 2.0 } },
      { instanceId: 'R1', typeId: 'resistor', label: 'Series Resistor (1kΩ)', params: { resistance: 1000 } },
      { instanceId: 'D1', typeId: 'diode_1n4007', label: 'Diode 1N4007', params: { vKnee: 0.65 } },
      { instanceId: 'AM1', typeId: 'ammeter', label: 'Current Meter (mA)', params: { unitScale: 'mA' } },
      { instanceId: 'VM1', typeId: 'voltmeter', label: 'Diode Voltmeter (Vf)', params: { range: '20V' } }
    ],
    referenceWires: [
      { from: { instanceId: 'VS1', terminalId: 'pos' }, to: { instanceId: 'R1', terminalId: 'a' }, color: '#e53935' },
      { from: { instanceId: 'R1', terminalId: 'b' }, to: { instanceId: 'AM1', terminalId: 'pos' }, color: '#fbc02d' },
      { from: { instanceId: 'AM1', terminalId: 'neg' }, to: { instanceId: 'D1', terminalId: 'anode' }, color: '#43a047' },
      { from: { instanceId: 'D1', terminalId: 'cathode' }, to: { instanceId: 'VS1', terminalId: 'neg' }, color: '#334155' },
      { from: { instanceId: 'D1', terminalId: 'anode' }, to: { instanceId: 'VM1', terminalId: 'pos' }, color: '#e53935' },
      { from: { instanceId: 'D1', terminalId: 'cathode' }, to: { instanceId: 'VM1', terminalId: 'neg' }, color: '#1e88e5' }
    ],
    observationTable: {
      headers: ['Supply (V)', 'Vf (Volts)', 'If Practical (mA)'],
      computeRows: (components, wires, powered) => {
        const vs = components.find((c) => c.instanceId === 'VS1');
        const vm = components.find((c) => c.instanceId === 'VM1');
        const am = components.find((c) => c.instanceId === 'AM1');
        const origV = vs.params.voltage;
        const steps = [0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2, 4, 6, 8, 10, 12];
        const rows = [];
        try {
          for (const v of steps) {
            let vf = '---', ifMa = '---';
            if (powered) {
              vs.params.voltage = v;
              const sim = solveDCNetwork(components, wires, true);
              if (sim.safety.safe) {
                vf = (sim.results.get(vm.instanceId)?.outputs.voltage ?? 0).toFixed(3);
                ifMa = (sim.results.get(am.instanceId)?.outputs.currentMa ?? 0).toFixed(2);
              }
            }
            rows.push([`${v} V`, vf, ifMa]);
          }
        } finally {
          vs.params.voltage = origV;
        }
        return rows;
      }
    },
    graphConfig: {
      title: '1N4007 Diode Forward V–I Curve',
      xLabel: 'Diode Voltage Vf (V)',
      yLabel: 'Forward Current If (mA)',
      computeSeries: (components, wires, powered) => {
        const vs = components.find((c) => c.instanceId === 'VS1');
        const vm = components.find((c) => c.instanceId === 'VM1');
        const am = components.find((c) => c.instanceId === 'AM1');
        const origV = vs.params.voltage;
        const pts = [];
        try {
          for (const v of [0, 0.3, 0.6, 0.9, 1.2, 1.5, 2, 4, 6, 8, 10, 12]) {
            vs.params.voltage = v;
            const sim = solveDCNetwork(components, wires, powered);
            if (powered && sim.safety.safe) {
              pts.push({
                x: sim.results.get(vm.instanceId)?.outputs.voltage ?? 0,
                y: sim.results.get(am.instanceId)?.outputs.currentMa ?? 0
              });
            }
          }
        } finally {
          vs.params.voltage = origV;
        }
        return [{ label: 'If (mA)', color: '#d66565', points: pts }];
      }
    }
  },

  {
    id: 'exp9_half_wave',
    number: 9,
    title: 'Design of Half-Wave Rectifier Using PN Junction Diode',
    shortTitle: 'Exp 9: Half-Wave Rectifier',
    kitName: 'NI ELVIS II+ & Virtual CRO',
    mode: 'circuit',
    solverType: 'transient',
    requiredTypes: ['ac_function_gen', 'diode_1n4007', 'resistor', 'cro'],
    aim: 'To design a Half-Wave Rectifier circuit to convert AC voltage to DC and observe the effect of 4.7 µF and 100 µF smoothing capacitors on ripple voltage.',
    apparatus: [
      { name: 'Resistor (RL)', range: '1 kΩ', qty: '01' },
      { name: 'Diode', range: '1N4007', qty: '01' },
      { name: 'Smoothing Capacitors', range: '4.7 µF, 100 µF', qty: 'Each one' },
      { name: 'Function Generator & Virtual CRO', range: '10 Vpp, 50 Hz', qty: '01' }
    ],
    theory: 'A Half-Wave Rectifier conducts only during the positive half-cycle of the AC input, blocking the negative half-cycle. Adding a shunt capacitor C across RL smooths the pulsating DC, reducing ripple Vr = (Vp − VD) / (f · R · C).',
    formulas: [
      'Ripple Voltage: Vr = (Vp − VD) / (f × R × C)',
      'VDC (without cap) ≈ (Vp − VD) / π',
      'VD ≈ 0.6 V (Silicon 1N4007)'
    ],
    procedure: [
      'Apply 10 Vpp, 50 Hz sine wave from Function Generator → Diode 1N4007 (Anode to AC+, Cathode to RL) → RL (1kΩ) → COM.',
      'Connect CRO CH1 across RL and CH2 across AC input.',
      'Observe pulsating DC without capacitor; then wire C1 (4.7µF) or C2 (100µF) in parallel with RL and compare ripple.'
    ],
    precautions: ['Observe capacitor polarity (+ to cathode side, − to COM).'],
    components: [
      { instanceId: 'FG1', typeId: 'ac_function_gen', label: 'AC Source / FG (10Vpp, 50Hz)', params: { vpp: 10, freq: 50, waveform: 'sine' } },
      { instanceId: 'D1', typeId: 'diode_1n4007', label: 'Diode 1N4007', params: { vKnee: 0.65 } },
      { instanceId: 'RL', typeId: 'resistor', label: 'Load Resistor RL (1kΩ)', params: { resistance: 1000 } },
      { instanceId: 'C1', typeId: 'capacitor', label: 'Filter Capacitor C', params: { capacitanceUf: 4.7 } },
      { instanceId: 'CRO1', typeId: 'cro', label: 'Virtual CRO', params: { voltsPerDiv: 2, timePerDivMs: 5 } }
    ],
    referenceWires: [
      { from: { instanceId: 'FG1', terminalId: 'pos' }, to: { instanceId: 'D1', terminalId: 'anode' }, color: '#e53935' },
      { from: { instanceId: 'D1', terminalId: 'cathode' }, to: { instanceId: 'RL', terminalId: 'a' }, color: '#fbc02d' },
      { from: { instanceId: 'RL', terminalId: 'b' }, to: { instanceId: 'FG1', terminalId: 'neg' }, color: '#334155' },
      { from: { instanceId: 'RL', terminalId: 'a' }, to: { instanceId: 'C1', terminalId: 'pos' }, color: '#43a047' },
      { from: { instanceId: 'RL', terminalId: 'b' }, to: { instanceId: 'C1', terminalId: 'neg' }, color: '#1e88e5' },
      { from: { instanceId: 'RL', terminalId: 'a' }, to: { instanceId: 'CRO1', terminalId: 'ch1_pos' }, color: '#fbc02d' },
      { from: { instanceId: 'RL', terminalId: 'b' }, to: { instanceId: 'CRO1', terminalId: 'ch1_neg' }, color: '#334155' },
      { from: { instanceId: 'FG1', terminalId: 'pos' }, to: { instanceId: 'CRO1', terminalId: 'ch2_pos' }, color: '#0284c7' },
      { from: { instanceId: 'FG1', terminalId: 'neg' }, to: { instanceId: 'CRO1', terminalId: 'ch2_neg' }, color: '#334155' }
    ],
    observationTable: {
      headers: ['Filter Cap C', 'Vr Formula (V)', 'VDC Sim (V)', 'Vr Sim (Vpp)'],
      computeRows: (components, wires, powered) => {
        const fg = components.find((c) => c.instanceId === 'FG1');
        const cap = components.find((c) => c.instanceId === 'C1');
        const rl = Number(components.find((c) => c.instanceId === 'RL')?.params.resistance ?? 1000);
        const vp = Number(fg.params.vpp) / 2;
        const f = Number(fg.params.freq);
        const origC = cap.params.capacitanceUf;
        const rows = [];
        try {
          for (const cVal of [4.7, 100]) {
            const vrTheo = (vp - 0.65) / (f * rl * cVal * 1e-6);
            let vdc = '---', vrSim = '---';
            if (powered) {
              cap.params.capacitanceUf = cVal;
              const sim = solveTransientNetwork(components, wires, true);
              vdc = sim.vDc.toFixed(2);
              vrSim = sim.vRipplePp.toFixed(2);
            }
            rows.push([`${cVal} µF`, Math.min(vrTheo, vp).toFixed(2), vdc, vrSim]);
          }
        } finally {
          cap.params.capacitanceUf = origC;
        }
        return rows;
      }
    }
  },

  {
    id: 'exp10_full_wave',
    number: 10,
    title: 'Design of Full-Wave Rectifier Using PN Junction Diode',
    shortTitle: 'Exp 10: Full-Wave Rectifier',
    kitName: 'NI ELVIS II+ & Center-Tap Transformer',
    mode: 'circuit',
    solverType: 'transient',
    requiredTypes: ['transformer_ct', 'diode_1n4007', 'resistor', 'cro'],
    aim: 'To design a Center-Tapped Full-Wave Rectifier using two 1N4007 diodes and measure DC output and ripple voltage with 4.7 µF and 100 µF filters.',
    apparatus: [
      { name: 'Center-Tapped Transformer', range: '230V / 12-0-12V, 50Hz', qty: '01' },
      { name: 'Diodes', range: '1N4007', qty: '02' },
      { name: 'Load Resistor (RL) & Capacitors', range: '1 kΩ; 4.7 µF, 100 µF', qty: '01 each' },
      { name: 'Virtual CRO', range: 'Dual Trace', qty: '01' }
    ],
    theory: 'In a Center-Tapped Full-Wave Rectifier, D1 conducts on the positive half-cycle and D2 conducts on the negative half-cycle, delivering unidirectional current through RL on both half-cycles at ripple frequency 2f.',
    formulas: [
      'Manual Formula: Vr = (Vp − VD) / (f × R × C)  [Full-wave effective: (Vp − VD) / (2f × R × C)]',
      'VDC (no filter) ≈ 2(Vp − VD) / π'
    ],
    procedure: [
      'Connect Transformer 12V Top → D1 Anode, and 12V Bot → D2 Anode.',
      'Join D1 Cathode and D2 Cathode together and connect to RL (1kΩ) → 0V Center Tap.',
      'Connect CRO CH1 across RL and observe full-wave rectified waveform with 4.7µF and 100µF capacitors.'
    ],
    precautions: ['Connect both diode cathodes to the positive terminal of RL.'],
    components: [
      { instanceId: 'XF1', typeId: 'transformer_ct', label: 'Center-Tap XFMR (12-0-12V)', params: { vSecPeak: 5, freq: 50 } },
      { instanceId: 'D1', typeId: 'diode_1n4007', label: 'Diode D1 (1N4007)', params: { vKnee: 0.65 } },
      { instanceId: 'D2', typeId: 'diode_1n4007', label: 'Diode D2 (1N4007)', params: { vKnee: 0.65 } },
      { instanceId: 'RL', typeId: 'resistor', label: 'Load Resistor RL (1kΩ)', params: { resistance: 1000 } },
      { instanceId: 'C1', typeId: 'capacitor', label: 'Filter Capacitor C', params: { capacitanceUf: 4.7 } },
      { instanceId: 'CRO1', typeId: 'cro', label: 'Virtual CRO', params: { voltsPerDiv: 2, timePerDivMs: 5 } }
    ],
    referenceWires: [
      { from: { instanceId: 'XF1', terminalId: 'sec_top' }, to: { instanceId: 'D1', terminalId: 'anode' }, color: '#e53935' },
      { from: { instanceId: 'XF1', terminalId: 'sec_bot' }, to: { instanceId: 'D2', terminalId: 'anode' }, color: '#0284c7' },
      { from: { instanceId: 'D1', terminalId: 'cathode' }, to: { instanceId: 'RL', terminalId: 'a' }, color: '#fbc02d' },
      { from: { instanceId: 'D2', terminalId: 'cathode' }, to: { instanceId: 'RL', terminalId: 'a' }, color: '#43a047' },
      { from: { instanceId: 'RL', terminalId: 'b' }, to: { instanceId: 'XF1', terminalId: 'sec_ct' }, color: '#334155' },
      { from: { instanceId: 'RL', terminalId: 'a' }, to: { instanceId: 'C1', terminalId: 'pos' }, color: '#8e24aa' },
      { from: { instanceId: 'RL', terminalId: 'b' }, to: { instanceId: 'C1', terminalId: 'neg' }, color: '#334155' },
      { from: { instanceId: 'RL', terminalId: 'a' }, to: { instanceId: 'CRO1', terminalId: 'ch1_pos' }, color: '#fbc02d' },
      { from: { instanceId: 'RL', terminalId: 'b' }, to: { instanceId: 'CRO1', terminalId: 'ch1_neg' }, color: '#334155' },
      { from: { instanceId: 'XF1', terminalId: 'sec_top' }, to: { instanceId: 'CRO1', terminalId: 'ch2_pos' }, color: '#0284c7' },
      { from: { instanceId: 'XF1', terminalId: 'sec_ct' }, to: { instanceId: 'CRO1', terminalId: 'ch2_neg' }, color: '#334155' }
    ],
    observationTable: {
      headers: ['Filter Cap C', 'Vr (2fRC) Theo', 'VDC Sim (V)', 'Vr Sim (Vpp)'],
      computeRows: (components, wires, powered) => {
        const xf = components.find((c) => c.instanceId === 'XF1');
        const cap = components.find((c) => c.instanceId === 'C1');
        const rl = Number(components.find((c) => c.instanceId === 'RL')?.params.resistance ?? 1000);
        const vp = Number(xf.params.vSecPeak);
        const f = Number(xf.params.freq);
        const origC = cap.params.capacitanceUf;
        const rows = [];
        try {
          for (const cVal of [4.7, 100]) {
            const vrTheo = (vp - 0.65) / (2 * f * rl * cVal * 1e-6);
            let vdc = '---', vrSim = '---';
            if (powered) {
              cap.params.capacitanceUf = cVal;
              const sim = solveTransientNetwork(components, wires, true);
              vdc = sim.vDc.toFixed(2);
              vrSim = sim.vRipplePp.toFixed(2);
            }
            rows.push([`${cVal} µF`, Math.min(vrTheo, vp).toFixed(2), vdc, vrSim]);
          }
        } finally {
          cap.params.capacitanceUf = origC;
        }
        return rows;
      }
    }
  },

  {
    id: 'exp11_clipper',
    number: 11,
    title: 'Application of PN Junction Diode (Series Clippers)',
    shortTitle: 'Exp 11: Diode Clippers',
    kitName: 'NI ELVIS II+ & CRO',
    mode: 'circuit',
    solverType: 'transient',
    requiredTypes: ['ac_function_gen', 'diode_1n4007', 'resistor', 'cro'],
    aim: 'To study Positive and Negative Series Clipping circuits using 1N4007 diodes with a 10 Vpp, 1 kHz sine wave.',
    apparatus: [
      { name: 'Resistor', range: '2.2 kΩ', qty: '01' },
      { name: 'Diode', range: '1N4007', qty: '01' },
      { name: 'Function Generator & Virtual CRO', range: '10 Vpp, 1 kHz', qty: '01' }
    ],
    theory: 'A Positive Series Clipper (diode cathode toward AC+) blocks the positive half-cycle and passes the negative half-cycle. A Negative Series Clipper (diode anode toward AC+) blocks the negative half-cycle and passes the positive half-cycle.',
    formulas: [
      'Vi = 10 Vpp (Vp = 5V), f = 1 kHz',
      'Vo(peak) ≈ Vp − 0.65 V ≈ 4.35 V'
    ],
    procedure: [
      'Apply 10 Vpp, 1 kHz Sine wave from Function Generator.',
      'For Negative Series Clipper: connect AC+ → Diode Anode → Diode Cathode → RL (2.2kΩ) → COM.',
      'For Positive Series Clipper: reverse the diode (AC+ → Cathode → Anode → RL).',
      'Compare CH1 (Output Vo across RL) and CH2 (Input Vi) on the CRO.'
    ],
    precautions: ['Verify frequency is set to 1000 Hz (1 kHz) and amplitude to 10 Vpp.'],
    components: [
      { instanceId: 'FG1', typeId: 'ac_function_gen', label: 'Function Generator (10Vpp, 1kHz)', params: { vpp: 10, freq: 1000, waveform: 'sine' } },
      { instanceId: 'D1', typeId: 'diode_1n4007', label: 'Diode 1N4007', params: { vKnee: 0.65 } },
      { instanceId: 'RL', typeId: 'resistor', label: 'Load Resistor R (2.2kΩ)', params: { resistance: 2200 } },
      { instanceId: 'CRO1', typeId: 'cro', label: 'Virtual CRO', params: { voltsPerDiv: 2, timePerDivMs: 0.5 } }
    ],
    referenceWires: [
      { from: { instanceId: 'FG1', terminalId: 'pos' }, to: { instanceId: 'D1', terminalId: 'anode' }, color: '#e53935' },
      { from: { instanceId: 'D1', terminalId: 'cathode' }, to: { instanceId: 'RL', terminalId: 'a' }, color: '#fbc02d' },
      { from: { instanceId: 'RL', terminalId: 'b' }, to: { instanceId: 'FG1', terminalId: 'neg' }, color: '#334155' },
      { from: { instanceId: 'RL', terminalId: 'a' }, to: { instanceId: 'CRO1', terminalId: 'ch1_pos' }, color: '#fbc02d' },
      { from: { instanceId: 'RL', terminalId: 'b' }, to: { instanceId: 'CRO1', terminalId: 'ch1_neg' }, color: '#334155' },
      { from: { instanceId: 'FG1', terminalId: 'pos' }, to: { instanceId: 'CRO1', terminalId: 'ch2_pos' }, color: '#0284c7' },
      { from: { instanceId: 'FG1', terminalId: 'neg' }, to: { instanceId: 'CRO1', terminalId: 'ch2_neg' }, color: '#334155' }
    ],
    observationTable: {
      headers: ['Parameter', 'Input Signal (Vi)', 'Output Signal (Vo)'],
      computeRows: (components, wires, powered) => {
        const fg = components.find((c) => c.instanceId === 'FG1');
        const sim = solveTransientNetwork(components, wires, powered);
        return [
          ['Frequency (Hz)', `${fg.params.freq} Hz`, `${fg.params.freq} Hz`],
          ['Vmax (Volts)', powered ? `${(fg.params.vpp / 2).toFixed(2)} V` : '---', powered ? `${sim.vPeak.toFixed(2)} V` : '---'],
          ['Vmin (Volts)', powered ? `${(-fg.params.vpp / 2).toFixed(2)} V` : '---', powered ? `${sim.vMin.toFixed(2)} V` : '---']
        ];
      }
    }
  },

  {
    id: 'exp12_bjt',
    number: 12,
    title: 'BJT I-V Characteristics (Input & Output) — BC107',
    shortTitle: 'Exp 12: BJT BC107 I-V',
    kitName: 'NI ELVIS II+ & Breadboard',
    mode: 'circuit',
    solverType: 'dc',
    requiredTypes: ['dc_supply', 'resistor', 'bjt_bc107', 'ammeter', 'voltmeter'],
    aim: 'To draw the Input (VBE vs IB) and Output (VCE vs IC) characteristics of a Common-Emitter NPN Bipolar Junction Transistor (BC107).',
    apparatus: [
      { name: 'Resistors', range: '10 kΩ (Base), 1 kΩ (Collector)', qty: 'Each one' },
      { name: 'Transistor', range: 'BC107 (NPN)', qty: '01' },
      { name: 'Dual Variable DC Supply & DMMs', range: '0–30V, µA/mA', qty: '02' }
    ],
    theory: 'In Common-Emitter configuration, the Input Characteristic (IB vs VBE at constant VCE) resembles a forward-biased PN diode. The Output Characteristic (IC vs VCE at constant IB) shows Cutoff, Saturation, and Active regions where IC ≈ β · IB.',
    formulas: [
      'Current Gain: β = IC / IB',
      'KVL Input Loop: VBB = IB × RB + VBE',
      'KVL Output Loop: VCC = IC × RC + VCE'
    ],
    procedure: [
      'Connect VBB (+) → 10kΩ → Ammeter (IB) → Base (B) of BC107; Emitter (E) to common GND.',
      'Connect VCC (+) → 1kΩ → Ammeter (IC) → Collector (C) of BC107.',
      'Connect Voltmeters VBE across B–E and VCE across C–E.',
      'Sweep VBB (0.3V to 12V) at fixed VCE for Input Characteristics, and sweep VCC (1V to 12V) for Output Characteristics.'
    ],
    precautions: ['Verify Emitter, Base, and Collector pins of BC107.', 'Do not exceed 100 mA collector current.'],
    components: [
      { instanceId: 'VBB', typeId: 'dc_supply', label: 'Base Supply VBB (0-30V)', params: { voltage: 2.0 } },
      { instanceId: 'VCC', typeId: 'dc_supply', label: 'Collector Supply VCC (0-30V)', params: { voltage: 6.0 } },
      { instanceId: 'RB', typeId: 'resistor', label: 'Base Resistor RB (10kΩ)', params: { resistance: 10000 } },
      { instanceId: 'RC', typeId: 'resistor', label: 'Collector Resistor RC (1kΩ)', params: { resistance: 1000 } },
      { instanceId: 'Q1', typeId: 'bjt_bc107', label: 'NPN Transistor BC107', params: { beta: 200 } },
      { instanceId: 'AM_B', typeId: 'ammeter', label: 'Base Ammeter IB (µA)', params: { unitScale: 'µA' } },
      { instanceId: 'AM_C', typeId: 'ammeter', label: 'Collector Ammeter IC (mA)', params: { unitScale: 'mA' } },
      { instanceId: 'VM_BE', typeId: 'voltmeter', label: 'Voltmeter VBE', params: { range: '20V' } },
      { instanceId: 'VM_CE', typeId: 'voltmeter', label: 'Voltmeter VCE', params: { range: '20V' } }
    ],
    referenceWires: [
      { from: { instanceId: 'VBB', terminalId: 'neg' }, to: { instanceId: 'Q1', terminalId: 'emitter' }, color: '#334155' },
      { from: { instanceId: 'VCC', terminalId: 'neg' }, to: { instanceId: 'Q1', terminalId: 'emitter' }, color: '#334155' },
      { from: { instanceId: 'VBB', terminalId: 'pos' }, to: { instanceId: 'RB', terminalId: 'a' }, color: '#e53935' },
      { from: { instanceId: 'RB', terminalId: 'b' }, to: { instanceId: 'AM_B', terminalId: 'pos' }, color: '#fbc02d' },
      { from: { instanceId: 'AM_B', terminalId: 'neg' }, to: { instanceId: 'Q1', terminalId: 'base' }, color: '#43a047' },
      { from: { instanceId: 'VCC', terminalId: 'pos' }, to: { instanceId: 'RC', terminalId: 'a' }, color: '#e53935' },
      { from: { instanceId: 'RC', terminalId: 'b' }, to: { instanceId: 'AM_C', terminalId: 'pos' }, color: '#fb8c00' },
      { from: { instanceId: 'AM_C', terminalId: 'neg' }, to: { instanceId: 'Q1', terminalId: 'collector' }, color: '#8e24aa' },
      { from: { instanceId: 'Q1', terminalId: 'base' }, to: { instanceId: 'VM_BE', terminalId: 'pos' }, color: '#00acc1' },
      { from: { instanceId: 'Q1', terminalId: 'emitter' }, to: { instanceId: 'VM_BE', terminalId: 'neg' }, color: '#334155' },
      { from: { instanceId: 'Q1', terminalId: 'collector' }, to: { instanceId: 'VM_CE', terminalId: 'pos' }, color: '#0284c7' },
      { from: { instanceId: 'Q1', terminalId: 'emitter' }, to: { instanceId: 'VM_CE', terminalId: 'neg' }, color: '#334155' }
    ],
    observationTable: {
      headers: ['VBB (V)', 'VBE (V)', 'IB (µA)', 'VCE (V)', 'IC (mA)'],
      computeRows: (components, wires, powered) => {
        const vbb = components.find((c) => c.instanceId === 'VBB');
        const q1 = components.find((c) => c.instanceId === 'Q1');
        const origVbb = vbb.params.voltage;
        const rows = [];
        try {
          for (const v of [0.3, 0.6, 0.9, 1.2, 1.5, 2, 4, 6, 8, 10]) {
            let vbe = '---', ib = '---', vce = '---', ic = '---';
            if (powered) {
              vbb.params.voltage = v;
              const sim = solveDCNetwork(components, wires, true);
              if (sim.safety.safe) {
                const out = sim.results.get(q1.instanceId)?.outputs || {};
                vbe = (out.vbe ?? 0).toFixed(3);
                ib = (out.ibUa ?? 0).toFixed(1);
                vce = (out.vce ?? 0).toFixed(2);
                ic = (out.icMa ?? 0).toFixed(2);
              }
            }
            rows.push([`${v} V`, vbe, ib, vce, ic]);
          }
        } finally {
          vbb.params.voltage = origVbb;
        }
        return rows;
      }
    },
    graphConfig: {
      title: 'CE Input Characteristic (VBE vs IB)',
      xLabel: 'VBE (Volts)',
      yLabel: 'IB (µA)',
      computeSeries: (components, wires, powered) => {
        const vbb = components.find((c) => c.instanceId === 'VBB');
        const q1 = components.find((c) => c.instanceId === 'Q1');
        const origVbb = vbb.params.voltage;
        const pts = [];
        try {
          for (const v of [0.3, 0.6, 0.9, 1.2, 1.5, 2, 4, 6, 8, 10]) {
            vbb.params.voltage = v;
            const sim = solveDCNetwork(components, wires, powered);
            if (powered && sim.safety.safe) {
              const out = sim.results.get(q1.instanceId)?.outputs || {};
              pts.push({ x: out.vbe ?? 0, y: out.ibUa ?? 0 });
            }
          }
        } finally {
          vbb.params.voltage = origVbb;
        }
        return [{ label: 'IB (µA)', color: '#3b8e90', points: pts }];
      }
    }
  },

  {
    id: 'exp13_cro',
    number: 13,
    title: 'Study of Cathode Ray Oscilloscope (CRO)',
    shortTitle: 'Exp 13: Study of CRO',
    kitName: 'Scientific SM410 / NI ELVISmx CRO',
    mode: 'circuit',
    solverType: 'transient',
    requiredTypes: ['ac_function_gen', 'cro'],
    aim: 'To study the controls of a Cathode Ray Oscilloscope (Volts/Div, Time/Div, Coupling, Trigger) and measure amplitude, time period, and frequency of AC waveforms.',
    apparatus: [
      { name: 'Cathode Ray Oscilloscope (CRO)', range: '30 MHz Dual Trace', qty: '01' },
      { name: 'Function Generator', range: '10 Hz – 10 kHz, Sine/Square/Triangle', qty: '01' },
      { name: 'BNC / Patch Probes', range: '1x', qty: '02' }
    ],
    theory: 'An oscilloscope plots instantaneous signal voltage (vertical Y-axis) as a function of time (horizontal X-axis). Peak-to-peak amplitude is Vertical Divisions × Volts/Div, and Time Period T is Horizontal Divisions × Time/Div.',
    formulas: [
      'Amplitude (Vpp) = No. of Vertical Divisions × Volts/Div',
      'Time Period (T) = No. of Horizontal Divisions × Time/Div',
      'Frequency (f) = 1 / T'
    ],
    procedure: [
      'Connect Function Generator (AC+, COM) to CRO CH1 (CH1+, CH1−).',
      'Switch ON power and select Sine, Square, Triangle, or Sawtooth waveforms.',
      'Adjust Volts/Div and Time/Div on the CRO to measure Vpp, Vrms, Period T, and Frequency f.'
    ],
    precautions: ['Connect ground clip (−) to COM before probing.', 'Use appropriate Volts/Div so trace stays on screen.'],
    components: [
      { instanceId: 'FG1', typeId: 'ac_function_gen', label: 'Function Generator', params: { vpp: 8, freq: 100, waveform: 'sine' } },
      { instanceId: 'CRO1', typeId: 'cro', label: 'Virtual CRO (SM410 / ELVISmx)', params: { voltsPerDiv: 2, timePerDivMs: 2.5 } }
    ],
    referenceWires: [
      { from: { instanceId: 'FG1', terminalId: 'pos' }, to: { instanceId: 'CRO1', terminalId: 'ch1_pos' }, color: '#fbc02d' },
      { from: { instanceId: 'FG1', terminalId: 'neg' }, to: { instanceId: 'CRO1', terminalId: 'ch1_neg' }, color: '#334155' }
    ],
    observationTable: {
      headers: ['Waveform', 'Vpp (Set)', 'Vpp (CRO)', 'T (ms)', 'Freq (Hz)'],
      computeRows: (components, wires, powered) => {
        const fg = components.find((c) => c.instanceId === 'FG1');
        const sim = solveTransientNetwork(components, wires, powered);
        const tMs = 1000 / Math.max(1, Number(fg.params.freq));
        return [
          [
            String(fg.params.waveform || 'sine').toUpperCase(),
            `${Number(fg.params.vpp).toFixed(2)} V`,
            powered ? `${sim.vRipplePp.toFixed(2)} V` : '---',
            tMs.toFixed(2),
            `${fg.params.freq} Hz`
          ]
        ];
      }
    }
  }
];
