/**
 * Data-Driven Component Registry
 * Declarative schemas for all EEE components in FIC 120L.
 * UI never hardcodes component physics; it renders terminals/controls and reads evaluate() output.
 */

export const COMPONENT_DEFINITIONS = {
  dc_supply: {
    id: 'dc_supply',
    partNumber: 'PS-DC-VAR',
    name: 'Variable DC Power Supply',
    category: 'Sources',
    terminals: [
      { id: 'pos', name: '+', type: 'source', role: 'supply_pos', polarity: '+', color: 'red', maxRating: '30V / 1A' },
      { id: 'neg', name: '−', type: 'ground', role: 'supply_neg', polarity: '-', color: 'black', maxRating: '0V Ref' }
    ],
    parameters: [
      { paramName: 'voltage', label: 'Voltage', unit: 'V', min: 0, max: 30, step: 0.1, defaultVal: 8 }
    ],
    ratings: '0–12V (Trainer) / 0–30V (ELVIS II+), 1A max',
    pinoutDiagram: '(+) Red Terminal → Positive Rail | (−) Black Terminal → Ground/Return',
    safetyNote: 'Keep voltage knob at minimum before switching ON. Never short (+) directly to (−).',
    evaluate(termVals, state) {
      const v = state.powered ? Number(state.params.voltage ?? 0) : 0;
      const iOut = Number(termVals.currentOut ?? 0);
      const isShort = Boolean(termVals.shorted);
      return {
        value: v.toFixed(2),
        unit: 'V',
        status: isShort ? 'short' : (Math.abs(iOut) > 1.0 ? 'overload' : 'ok'),
        outputs: { voltage: v, current: iOut }
      };
    }
  },

  ac_function_gen: {
    id: 'ac_function_gen',
    partNumber: 'FG-ELVIS',
    name: 'Function Generator / AC Supply',
    category: 'Sources',
    terminals: [
      { id: 'pos', name: 'AC+', type: 'source', role: 'ac_pos', polarity: '+', color: 'red', maxRating: '20 Vpp' },
      { id: 'neg', name: 'COM', type: 'ground', role: 'ac_neg', polarity: '-', color: 'black', maxRating: '0V Ref' }
    ],
    parameters: [
      { paramName: 'vpp', label: 'Amplitude (Vpp)', unit: 'Vpp', min: 0, max: 24, step: 0.5, defaultVal: 10 },
      { paramName: 'freq', label: 'Frequency', unit: 'Hz', min: 10, max: 10000, step: 10, defaultVal: 50 },
      { paramName: 'waveform', label: 'Waveform', unit: '', options: ['sine', 'square', 'triangle', 'sawtooth'], defaultVal: 'sine' }
    ],
    ratings: '0–24 Vpp, 10 Hz – 10 kHz',
    pinoutDiagram: '(AC+) Signal Output | (COM) Ground Reference',
    safetyNote: 'Verify amplitude and frequency before connecting to diode or BJT stages.',
    evaluate(termVals, state) {
      const vpp = state.powered ? Number(state.params.vpp ?? 10) : 0;
      const freq = Number(state.params.freq ?? 50);
      return {
        value: `${vpp.toFixed(1)}Vpp`,
        unit: `${freq}Hz`,
        status: termVals.shorted ? 'short' : 'ok',
        outputs: { vpp, vp: vpp / 2, freq, waveform: state.params.waveform || 'sine' }
      };
    }
  },

  transformer_ct: {
    id: 'transformer_ct',
    partNumber: 'XFMR-12-0-12',
    name: 'Center-Tapped Transformer (230V / 12-0-12V)',
    category: 'Passive',
    terminals: [
      { id: 'pri_1', name: '230V A', type: 'input', role: 'xfmr_pri_1', polarity: '', color: 'red', maxRating: '230V AC' },
      { id: 'pri_2', name: '230V B', type: 'input', role: 'xfmr_pri_2', polarity: '', color: 'black', maxRating: '230V AC' },
      { id: 'sec_top', name: '12V Top', type: 'output', role: 'xfmr_sec_top', polarity: '+', color: 'yellow', maxRating: '12V RMS' },
      { id: 'sec_ct', name: '0V CT', type: 'ground', role: 'xfmr_sec_ct', polarity: '0', color: 'black', maxRating: 'Center Tap' },
      { id: 'sec_bot', name: '12V Bot', type: 'output', role: 'xfmr_sec_bot', polarity: '-', color: 'blue', maxRating: '12V RMS' }
    ],
    parameters: [
      { paramName: 'vSecPeak', label: 'Secondary Peak', unit: 'Vp', min: 1, max: 18, step: 0.5, defaultVal: 5 },
      { paramName: 'freq', label: 'Line Freq', unit: 'Hz', min: 50, max: 60, step: 10, defaultVal: 50 }
    ],
    ratings: 'Primary: 230V 50Hz | Secondary: 12V-0-12V',
    pinoutDiagram: 'Primary (230V A, B) -> Isolated Secondary (12V Top, 0V CT, 12V Bot)',
    safetyNote: 'Use 0V CT as ground reference for full-wave center-tap rectification.',
    evaluate(termVals, state) {
      const vp = state.powered ? Number(state.params.vSecPeak ?? 5) : 0;
      return {
        value: vp.toFixed(1),
        unit: 'Vp',
        status: 'ok',
        outputs: { vSecPeak: vp, freq: Number(state.params.freq ?? 50) }
      };
    }
  },

  resistor: {
    id: 'resistor',
    partNumber: 'RES-CFR',
    name: 'Carbon/Metal Film Resistor',
    category: 'Passive',
    terminals: [
      { id: 'a', name: 'T1', type: 'bidirectional', role: 'res_a', polarity: '', color: 'yellow', maxRating: '0.5W' },
      { id: 'b', name: 'T2', type: 'bidirectional', role: 'res_b', polarity: '', color: 'green', maxRating: '0.5W' }
    ],
    parameters: [
      {
        paramName: 'resistance',
        label: 'Resistance',
        unit: 'Ω',
        min: 10,
        max: 100000,
        step: 10,
        defaultVal: 220,
        presets: [100, 220, 330, 470, 500, 1000, 2200, 10000]
      }
    ],
    ratings: '10Ω – 100kΩ, 0.5W (±5% CFR / ±1% MFR)',
    pinoutDiagram: 'Non-polarized two-terminal passive element (T1 ↔ T2)',
    safetyNote: 'Measure resistance with power OFF before energizing the circuit.',
    evaluate(termVals, state) {
      const r = Number(state.params.resistance ?? 220);
      const va = Number(termVals.va ?? 0);
      const vb = Number(termVals.vb ?? 0);
      const vDrop = va - vb;
      const currentMa = (vDrop / r) * 1000;
      const powerW = (vDrop * vDrop) / r;
      return {
        value: r >= 1000 ? (r / 1000).toFixed(2) : String(r),
        unit: r >= 1000 ? 'kΩ' : 'Ω',
        status: powerW > 0.5 ? 'overload' : 'ok',
        outputs: { resistance: r, vDrop, currentMa, powerW }
      };
    }
  },

  capacitor: {
    id: 'capacitor',
    partNumber: 'CAP-ELEC',
    name: 'Smoothing Capacitor',
    category: 'Passive',
    terminals: [
      { id: 'pos', name: '+', type: 'bidirectional', role: 'cap_pos', polarity: '+', color: 'red', maxRating: '50V' },
      { id: 'neg', name: '−', type: 'bidirectional', role: 'cap_neg', polarity: '-', color: 'black', maxRating: '0V' }
    ],
    parameters: [
      {
        paramName: 'capacitanceUf',
        label: 'Capacitance',
        unit: 'µF',
        min: 0.1,
        max: 470,
        step: 0.1,
        defaultVal: 4.7,
        presets: [4.7, 10, 47, 100]
      }
    ],
    ratings: '4.7 µF / 100 µF Electrolytic, 50V DC',
    pinoutDiagram: 'Longer lead (+) Positive | Striped side (−) Negative',
    safetyNote: 'Observe polarity on electrolytic capacitors; connect in parallel across load RL.',
    evaluate(termVals, state) {
      const c = Number(state.params.capacitanceUf ?? 4.7);
      return {
        value: String(c),
        unit: 'µF',
        status: 'ok',
        outputs: { capacitanceUf: c }
      };
    }
  },

  diode_1n4007: {
    id: 'diode_1n4007',
    partNumber: '1N4007',
    name: 'Silicon PN Junction Diode (1N4007)',
    category: 'Semiconductors',
    terminals: [
      { id: 'anode', name: 'A (P)', type: 'bidirectional', role: 'diode_anode', polarity: '+', color: 'red', maxRating: '1A / 1000V' },
      { id: 'cathode', name: 'K (N)', type: 'bidirectional', role: 'diode_cathode', polarity: '-', color: 'black', maxRating: '1A / 1000V' }
    ],
    parameters: [
      { paramName: 'vKnee', label: 'Cut-in Voltage', unit: 'V', min: 0.5, max: 0.8, step: 0.05, defaultVal: 0.65 }
    ],
    ratings: 'Silicon 1N4007: Vf ≈ 0.65–0.7V, If(max) = 1A, PIV = 1000V',
    pinoutDiagram: 'Anode (P) ──▷|── Cathode (N, Silver Band)',
    safetyNote: 'Always use a 1kΩ series current-limiting resistor in forward bias.',
    evaluate(termVals, state) {
      const vd = Number(termVals.vd ?? 0);
      const idMa = Number(termVals.idMa ?? 0);
      return {
        value: vd.toFixed(3),
        unit: 'V',
        status: Math.abs(idMa) > 1000 ? 'overload' : 'ok',
        outputs: { vd, idMa, conducting: vd > 0.45 }
      };
    }
  },

  bjt_bc107: {
    id: 'bjt_bc107',
    partNumber: 'BC107',
    name: 'NPN Bipolar Junction Transistor (BC107)',
    category: 'Semiconductors',
    terminals: [
      { id: 'collector', name: 'C', type: 'bidirectional', role: 'bjt_c', polarity: '', color: 'red', maxRating: '45V / 100mA' },
      { id: 'base', name: 'B', type: 'bidirectional', role: 'bjt_b', polarity: '', color: 'yellow', maxRating: '6V' },
      { id: 'emitter', name: 'E', type: 'bidirectional', role: 'bjt_e', polarity: '', color: 'black', maxRating: '0V' }
    ],
    parameters: [
      { paramName: 'beta', label: 'Current Gain (β)', unit: '', min: 100, max: 350, step: 10, defaultVal: 200 }
    ],
    ratings: 'NPN Silicon BC107: VCEO = 45V, IC(max) = 100mA, hFE ≈ 200',
    pinoutDiagram: 'Tab side = Emitter (E) | Middle = Base (B) | Opposite = Collector (C)',
    safetyNote: 'Use 10kΩ base resistor and 1kΩ collector resistor to protect junctions.',
    evaluate(termVals, state) {
      const vbe = Number(termVals.vbe ?? 0);
      const vce = Number(termVals.vce ?? 0);
      const ibUa = Number(termVals.ibUa ?? 0);
      const icMa = Number(termVals.icMa ?? 0);
      return {
        value: icMa.toFixed(2),
        unit: 'mA',
        status: icMa > 100 ? 'overload' : 'ok',
        outputs: { vbe, vce, ibUa, icMa }
      };
    }
  },

  voltmeter: {
    id: 'voltmeter',
    partNumber: 'DMM-V',
    name: 'Digital Voltmeter (0–20V / 30V)',
    category: 'Meters',
    terminals: [
      { id: 'pos', name: '+', type: 'input', role: 'vm_pos', polarity: '+', color: 'red', maxRating: '30V DC' },
      { id: 'neg', name: '−', type: 'input', role: 'vm_neg', polarity: '-', color: 'black', maxRating: '30V DC' }
    ],
    parameters: [
      { paramName: 'range', label: 'Range', unit: 'V', options: ['20V', '30V', '1V'], defaultVal: '20V' }
    ],
    ratings: 'Input Impedance: 10 MΩ, Range: 0–20V / 0–30V DC',
    pinoutDiagram: '(+) Red Probe → High Potential | (−) Black Probe → Low Potential',
    safetyNote: 'Always connect Voltmeter in PARALLEL across the component.',
    evaluate(termVals, state) {
      if (!state.powered) {
        return { value: '---', unit: 'V', status: 'open', outputs: { voltage: 0 } };
      }
      const v = Number(termVals.voltage ?? 0);
      return {
        value: v.toFixed(2),
        unit: 'V',
        status: termVals.inSeriesWarning ? 'warn' : 'ok',
        outputs: { voltage: v }
      };
    }
  },

  ammeter: {
    id: 'ammeter',
    partNumber: 'DMM-A',
    name: 'Digital Ammeter (mA / µA)',
    category: 'Meters',
    terminals: [
      { id: 'pos', name: '+', type: 'bidirectional', role: 'am_pos', polarity: '+', color: 'red', maxRating: '200mA' },
      { id: 'neg', name: '−', type: 'bidirectional', role: 'am_neg', polarity: '-', color: 'black', maxRating: '200mA' }
    ],
    parameters: [
      { paramName: 'unitScale', label: 'Scale', unit: '', options: ['mA', 'µA'], defaultVal: 'mA' }
    ],
    ratings: 'Shunt Resistance: 0.1 Ω, Range: 0–200 mA or 0–500 µA',
    pinoutDiagram: '(+) Red Probe → Current In | (−) Black Probe → Current Out',
    safetyNote: 'Always connect Ammeter in SERIES with the branch. Never connect directly across a voltage source!',
    evaluate(termVals, state) {
      if (!state.powered) {
        return { value: '---', unit: state.params.unitScale || 'mA', status: 'open', outputs: { currentMa: 0 } };
      }
      const iMa = Number(termVals.currentMa ?? 0);
      const scale = state.params.unitScale || 'mA';
      const displayVal = scale === 'µA' ? (iMa * 1000).toFixed(1) : iMa.toFixed(2);
      return {
        value: displayVal,
        unit: scale,
        status: termVals.parallelShort ? 'short' : 'ok',
        outputs: { currentMa: iMa, currentUa: iMa * 1000 }
      };
    }
  },

  ohmmeter: {
    id: 'ohmmeter',
    partNumber: 'DMM-OHM',
    name: 'Digital Ohmmeter (Ω)',
    category: 'Meters',
    terminals: [
      { id: 'pos', name: '+', type: 'input', role: 'ohm_pos', polarity: '+', color: 'yellow', maxRating: 'Passive Only' },
      { id: 'neg', name: '−', type: 'input', role: 'ohm_neg', polarity: '-', color: 'black', maxRating: 'Passive Only' }
    ],
    parameters: [],
    ratings: '0–2 MΩ (Auto-ranging)',
    pinoutDiagram: 'Connect across de-energized network to measure equivalent resistance (RTH).',
    safetyNote: 'Ensure all power supplies are OFF or disconnected before measuring resistance.',
    evaluate(termVals) {
      const r = termVals.resistance;
      if (r === null || r === undefined || !Number.isFinite(r)) {
        return { value: 'OL', unit: 'Ω', status: 'open', outputs: { resistance: Infinity } };
      }
      return {
        value: r.toFixed(1),
        unit: 'Ω',
        status: 'ok',
        outputs: { resistance: r }
      };
    }
  },

  cro: {
    id: 'cro',
    partNumber: 'CRO-SM410',
    name: 'Cathode Ray Oscilloscope (30MHz Dual Trace)',
    category: 'Instruments',
    terminals: [
      { id: 'ch1_pos', name: 'CH1+', type: 'input', role: 'cro_ch1_pos', polarity: '+', color: 'yellow', maxRating: '400Vpp' },
      { id: 'ch1_neg', name: 'CH1−', type: 'input', role: 'cro_ch1_neg', polarity: '-', color: 'black', maxRating: 'GND' },
      { id: 'ch2_pos', name: 'CH2+', type: 'input', role: 'cro_ch2_pos', polarity: '+', color: 'blue', maxRating: '400Vpp' },
      { id: 'ch2_neg', name: 'CH2−', type: 'input', role: 'cro_ch2_neg', polarity: '-', color: 'black', maxRating: 'GND' }
    ],
    parameters: [
      { paramName: 'voltsPerDiv', label: 'Volts/Div', unit: 'V/div', min: 0.5, max: 10, step: 0.5, defaultVal: 2 },
      { paramName: 'timePerDivMs', label: 'Time/Div', unit: 'ms/div', min: 0.2, max: 20, step: 0.2, defaultVal: 5 },
      { paramName: 'coupling', label: 'Coupling', unit: '', options: ['DC', 'AC', 'GND'], defaultVal: 'DC' }
    ],
    ratings: 'Dual Channel, 30 MHz Bandwidth, 1 MΩ || 25 pF',
    pinoutDiagram: 'CH1 (Yellow) & CH2 (Blue) BNC Inputs with Ground Clips',
    safetyNote: 'Connect (−) ground clip to circuit reference 0V before probing.',
    evaluate(termVals, state) {
      return {
        value: state.powered ? 'ACTIVE' : 'STBY',
        unit: '',
        status: 'ok',
        outputs: termVals
      };
    }
  },

  short_link: {
    id: 'short_link',
    partNumber: 'JUMPER-0Ω',
    name: 'Shorting Link (0Ω)',
    category: 'Controls',
    terminals: [
      { id: 'a', name: 'S1', type: 'bidirectional', role: 'short_a', polarity: '', color: 'blue', maxRating: '5A' },
      { id: 'b', name: 'S2', type: 'bidirectional', role: 'short_b', polarity: '', color: 'blue', maxRating: '5A' }
    ],
    parameters: [],
    ratings: '0.01 Ω Jumper Link (used to replace deactivated voltage sources in Superposition/Thevenin)',
    pinoutDiagram: 'S1 ──── S2',
    safetyNote: 'Only use across terminals where a voltage source has been removed.',
    evaluate() {
      return { value: '0.00', unit: 'Ω', status: 'ok', outputs: { resistance: 0.01 } };
    }
  }
};

export function createComponentInstance(typeId, instanceId, label, paramOverrides = {}) {
  const def = COMPONENT_DEFINITIONS[typeId];
  if (!def) {
    throw new Error(`Unknown component type: ${typeId}`);
  }
  const params = {};
  for (const p of def.parameters) {
    params[p.paramName] = paramOverrides[p.paramName] !== undefined ? paramOverrides[p.paramName] : p.defaultVal;
  }
  return {
    instanceId,
    typeId,
    label: label || def.name,
    def,
    params,
    lastOutput: null
  };
}
