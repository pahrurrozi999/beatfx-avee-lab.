// avee-shield-renderer.js
export function renderAveeShield(ctx, width, height, state = {}) {
  const {
    bass = 0.45,
    bins = [],
    glow = 0.32,
    sensitivity = 1.2,
    primaryScale = 1.06,
    secondaryScale = 1.12,
    bgColor = '#090612',
    centerImage = null,
    centerLabel = 'RINNZ OFFICIAL',
    time = 0
  } = state;

  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.52;
  const baseR = Math.min(width, height) * 0.18;
  const bassDrive = Math.min(1.5, bass * sensitivity);

  // Outer triangle shield path reactive to FFT
  const sides = 3;
  const outerR = baseR * 1.45 * primaryScale * (1 + bassDrive * 0.18);
  const steps = 60;

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2 - Math.PI / 2;
    const sector = (Math.PI * 2) / sides;
    const local = ((t + Math.PI / 2) % sector) - sector / 2;
    const polyR = outerR / Math.cos(local * 0.92);
    const binIdx = i % Math.max(1, bins.length || 32);
    const specVal = bins.length ? bins[binIdx] / 255 : Math.abs(Math.sin(time * 0.004 + i * 0.3)) * 0.35;
    const r = polyR + specVal * baseR * 0.35 * secondaryScale;
    const x = cx + Math.cos(t) * r;
    const y = cy + Math.sin(t) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 4;
  ctx.shadowColor = '#818cf8';
  ctx.shadowBlur = 12 + glow * 40;
  ctx.stroke();
  ctx.restore();

  // Inner ring
  const discR = baseR * (1 + bassDrive * 0.06);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, discR, 0, Math.PI * 2);
  ctx.fillStyle = '#050507';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();

  if (centerImage) {
    ctx.clip();
    ctx.drawImage(centerImage, cx - discR, cy - discR, discR * 2, discR * 2);
  } else if (centerLabel) {
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${Math.max(12, Math.round(baseR * 0.15))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(centerLabel, cx, cy);
  }
  ctx.restore();

  ctx.restore();
}
