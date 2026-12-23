/**
 * Virtual Cathode Ray Oscilloscope (CRO) & Observation Graph Renderer
 */

export function renderCROCanvas(canvas, transientResult, croParams, powered) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  // Phosphor CRT background
  ctx.fillStyle = '#071912';
  ctx.fillRect(0, 0, w, h);

  const cols = 10;
  const rows = 8;
  const dx = w / cols;
  const dy = h / rows;

  // Graticule grid
  ctx.strokeStyle = 'rgba(110, 231, 183, 0.16)';
  ctx.lineWidth = 1;
  for (let c = 1; c < cols; c++) {
    ctx.beginPath();
    ctx.moveTo(c * dx, 0);
    ctx.lineTo(c * dx, h);
    ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * dy);
    ctx.lineTo(w, r * dy);
    ctx.stroke();
  }

  // Center axes
  ctx.strokeStyle = 'rgba(110, 231, 183, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.stroke();

  if (!powered || !transientResult || !transientResult.timeMs?.length) {
    // Flat zero trace
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    return;
  }

  const vDiv = Number(croParams?.voltsPerDiv ?? 2);
  const tDivMs = Number(croParams?.timePerDivMs ?? 5);
  const totalWindowMs = tDivMs * cols;
  const { timeMs, ch1, ch2 } = transientResult;

  const drawChannel = (samples, color, lineWidth) => {
    if (!samples || samples.length === 0) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < timeMs.length; i++) {
      const t = timeMs[i];
      if (t > totalWindowMs) break;
      const px = (t / totalWindowMs) * w;
      const py = h / 2 - (samples[i] / vDiv) * dy;
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
  };

  // CH2 (Input reference, Cyan) & CH1 (Output, Phosphor Yellow-Green)
  if (ch2 && ch2.some((v) => Math.abs(v) > 0.01)) {
    drawChannel(ch2, '#38bdf8', 1.6);
  }
  drawChannel(ch1, '#fde047', 2.4);
}

/**
 * Renders X-Y Characteristic Graph (Ohm's Law V-I, Diode V-I, BJT Input/Output)
 */
export function renderCharacteristicGraph(canvas, graphConfig, seriesList) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const pad = { left: 46, right: 16, top: 20, bottom: 34 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const allPts = seriesList.flatMap((s) => s.points || []);
  const maxX = Math.max(1, ...allPts.map((p) => p.x)) * 1.1;
  const maxY = Math.max(1, ...allPts.map((p) => p.y)) * 1.15;

  // Grid
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const gx = pad.left + (plotW * i) / 4;
    const gy = pad.top + (plotH * i) / 4;
    ctx.beginPath();
    ctx.moveTo(gx, pad.top);
    ctx.lineTo(gx, pad.top + plotH);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pad.left, gy);
    ctx.lineTo(pad.left + plotW, gy);
    ctx.stroke();
  }

  // Axes
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, pad.top + plotH);
  ctx.lineTo(pad.left + plotW, pad.top + plotH);
  ctx.stroke();

  // Labels
  ctx.fillStyle = '#475569';
  ctx.font = '600 10px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(graphConfig.xLabel, pad.left + plotW / 2, h - 6);
  ctx.save();
  ctx.translate(12, pad.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(graphConfig.yLabel, 0, 0);
  ctx.restore();

  // Tick numbers
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const valY = (maxY * (4 - i)) / 4;
    ctx.fillText(valY >= 10 ? valY.toFixed(0) : valY.toFixed(1), pad.left - 5, pad.top + (plotH * i) / 4 + 3);
  }
  ctx.textAlign = 'center';
  for (let i = 0; i <= 4; i++) {
    const valX = (maxX * i) / 4;
    ctx.fillText(valX >= 10 ? valX.toFixed(0) : valX.toFixed(1), pad.left + (plotW * i) / 4, pad.top + plotH + 14);
  }

  // Plot curves
  for (const series of seriesList) {
    const pts = series.points || [];
    if (pts.length === 0) continue;
    ctx.strokeStyle = series.color || '#3b8e90';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      const px = pad.left + (pt.x / maxX) * plotW;
      const py = pad.top + plotH - (pt.y / maxY) * plotH;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    ctx.fillStyle = series.color || '#3b8e90';
    for (const pt of pts) {
      const px = pad.left + (pt.x / maxX) * plotW;
      const py = pad.top + plotH - (pt.y / maxY) * plotH;
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
