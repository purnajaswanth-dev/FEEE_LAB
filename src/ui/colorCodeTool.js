/**
 * Interactive Resistor Color Code Calculator (4-Band / 5-Band) & Breadboard Visualizer (Exp 7)
 */

const COLOR_DIGITS = [
  { name: 'Black', hex: '#111827', digit: 0, mult: 1, tol: null },
  { name: 'Brown', hex: '#78350f', digit: 1, mult: 10, tol: '±1%' },
  { name: 'Red', hex: '#dc2626', digit: 2, mult: 100, tol: '±2%' },
  { name: 'Orange', hex: '#ea580c', digit: 3, mult: 1e3, tol: null },
  { name: 'Yellow', hex: '#eab308', digit: 4, mult: 1e4, tol: null },
  { name: 'Green', hex: '#16a34a', digit: 5, mult: 1e5, tol: '±0.5%' },
  { name: 'Blue', hex: '#2563eb', digit: 6, mult: 1e6, tol: '±0.25%' },
  { name: 'Violet', hex: '#7c3aed', digit: 7, mult: 1e7, tol: '±0.1%' },
  { name: 'Grey', hex: '#64748b', digit: 8, mult: 1e8, tol: '±0.05%' },
  { name: 'White', hex: '#f8fafc', digit: 9, mult: 1e9, tol: null },
  { name: 'Gold', hex: '#d4af37', digit: null, mult: 0.1, tol: '±5%' },
  { name: 'Silver', hex: '#cbd5e1', digit: null, mult: 0.01, tol: '±10%' }
];

function formatOhms(ohms) {
  if (ohms >= 1e6) return `${(ohms / 1e6).toFixed(2)} MΩ`;
  if (ohms >= 1e3) return `${(ohms / 1e3).toFixed(2)} kΩ`;
  return `${ohms.toFixed(2)} Ω`;
}

export function renderColorCodeAndBreadboard(container, onSelectResistorValue) {
  let b1 = 1, b2 = 0, b3 = 2, bTol = 10; // Default: Brown-Black-Red-Gold = 1kΩ ±5%

  const wrap = document.createElement('div');
  wrap.className = 'deck-card';
  wrap.innerHTML = `
    <div class="deck-card-header">
      <span class="deck-card-title">RESISTOR COLOR CODE DECODER & BREADBOARD</span>
      <span class="deck-card-tag">CFR / MFR</span>
    </div>
    <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;">
      <div style="display:flex;align-items:center;background:#fef3c7;border:2px solid #d97706;border-radius:16px;padding:8px 18px;gap:10px;">
        <span class="cc-band" data-band="1" style="width:12px;height:28px;border-radius:2px;display:inline-block;"></span>
        <span class="cc-band" data-band="2" style="width:12px;height:28px;border-radius:2px;display:inline-block;"></span>
        <span class="cc-band" data-band="3" style="width:12px;height:28px;border-radius:2px;display:inline-block;"></span>
        <span style="width:10px;"></span>
        <span class="cc-band" data-band="4" style="width:12px;height:28px;border-radius:2px;display:inline-block;"></span>
      </div>
      <div style="font-family:var(--font-mono);font-size:0.95rem;font-weight:700;color:var(--silkscreen);" id="cc-result-text">1.00 kΩ ±5%</div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:0.4rem;">
      <select id="cc-b1" class="exp-select" style="font-size:0.75rem;"></select>
      <select id="cc-b2" class="exp-select" style="font-size:0.75rem;"></select>
      <select id="cc-b3" class="exp-select" style="font-size:0.75rem;"></select>
      <select id="cc-btol" class="exp-select" style="font-size:0.75rem;"></select>
    </div>
    <div class="breadboard-panel">
      <div class="bb-rail bb-rail-pos">+5V / VCC Horizontal Power Bus (Connected Horizontally)</div>
      <div class="bb-holes-strip">${Array.from({ length: 15 }, (_, i) => `<div class="bb-hole ${i < 5 ? 'occupied' : ''}" title="Row ${i + 1} (a-e connected vertically)"></div>`).join('')}</div>
      <div style="text-align:center;font-family:var(--font-mono);font-size:0.65rem;color:var(--text-sub);">── Central IC Ravine (a–e isolated from f–j) ──</div>
      <div class="bb-holes-strip">${Array.from({ length: 15 }, (_, i) => `<div class="bb-hole ${i < 5 ? 'occupied' : ''}" title="Row ${i + 1} (f-j connected vertically)"></div>`).join('')}</div>
      <div class="bb-rail bb-rail-neg">GND (−) Horizontal Return Bus (Connected Horizontally)</div>
    </div>
  `;

  const s1 = wrap.querySelector('#cc-b1');
  const s2 = wrap.querySelector('#cc-b2');
  const s3 = wrap.querySelector('#cc-b3');
  const s4 = wrap.querySelector('#cc-btol');

  COLOR_DIGITS.forEach((c, idx) => {
    if (c.digit !== null) {
      if (idx > 0) s1.add(new Option(`1st: ${c.name} (${c.digit})`, idx, false, idx === b1));
      s2.add(new Option(`2nd: ${c.name} (${c.digit})`, idx, false, idx === b2));
    }
    s3.add(new Option(`Mult: ${c.name} (×${c.mult})`, idx, false, idx === b3));
    if (c.tol) {
      s4.add(new Option(`Tol: ${c.name} (${c.tol})`, idx, false, idx === bTol));
    }
  });

  const update = () => {
    b1 = Number(s1.value);
    b2 = Number(s2.value);
    b3 = Number(s3.value);
    bTol = Number(s4.value);
    wrap.querySelector('[data-band="1"]').style.background = COLOR_DIGITS[b1].hex;
    wrap.querySelector('[data-band="2"]').style.background = COLOR_DIGITS[b2].hex;
    wrap.querySelector('[data-band="3"]').style.background = COLOR_DIGITS[b3].hex;
    wrap.querySelector('[data-band="4"]').style.background = COLOR_DIGITS[bTol].hex;

    const val = (COLOR_DIGITS[b1].digit * 10 + COLOR_DIGITS[b2].digit) * COLOR_DIGITS[b3].mult;
    wrap.querySelector('#cc-result-text').textContent = `${formatOhms(val)} ${COLOR_DIGITS[bTol].tol}`;
    if (onSelectResistorValue) onSelectResistorValue(val);
  };

  [s1, s2, s3, s4].forEach((sel) => sel.addEventListener('change', update));
  update();
  container.appendChild(wrap);
}
