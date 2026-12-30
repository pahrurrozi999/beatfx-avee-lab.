// avee-wing-renderer.js
export function renderAveeWing(ctx, width, height, state = {}) {
  const {
    bass = 0.45,
    mid = 0.3,
    treble = 0.2,
    glow = 0.32,
    sensitivity = 1.2,
    primaryScale = 1.06,
    secondaryScale = 1.12,
    bgColor = '#4c1d95',
    centerImage = null,
    centerLabel = 'RINNZ OFFICIAL',
    time = 0
  } = state;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // Background
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.52;
  const baseR = Math.min(width, height) * 0.18;

  const bassDrive = Math.min(1.65, Math.max(0, bass * sensitivity));
  const wingSpan = Math.min(width * 0.47, baseR * (1.2 + bassDrive * 1.65) * primaryScale);
  const wingLift = baseR * (0.55 + bassDrive * 0.8) * secondaryScale;
  const wingTail = baseR * (0.5 + mid * 0.55);

  const drawWing = (dir) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(dir, 1);

    // Lapisan belakang: magenta -> cyan glow
    const backGrad = ctx.createLinearGradient(baseR * 0.4, -wingLift, wingSpan, wingTail);
    backGrad.addColorStop(0, '#ec4899');
    backGrad.addColorStop(0.55, '#a855f7');
    backGrad.addColorStop(1, '#22d3ee');

    ctx.beginPath();
    ctx.moveTo(baseR * 0.6, -baseR * 0.45);
    ctx.bezierCurveTo(
      baseR * 1.2, -wingLift * 1.2,
      wingSpan * 0.92, -wingLift * 0.92,
      wingSpan, -wingLift * 0.1
    );
    ctx.bezierCurveTo(
      wingSpan * 0.82, wingTail * 0.85,
      baseR * 1.05, baseR * 0.98,
      baseR * 0.3, baseR * 0.92
    );
    ctx.closePath();

    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 14 + glow * 48 + treble * 18;
    ctx.fillStyle = backGrad;
    ctx.globalAlpha = Math.min(1, 0.42 + bassDrive * 0.55);
    ctx.fill();

    // Lapisan depan: hijau neon -> toska
    const frontGrad = ctx.createLinearGradient(0, -wingLift, wingSpan * 0.85, 0);
    frontGrad.addColorStop(0, '#4ade80');
    frontGrad.addColorStop(0.65, '#2dd4bf');
    frontGrad.addColorStop(1, '#60a5fa');

    ctx.beginPath();
    ctx.moveTo(baseR * 0.4, -baseR * 0.65);
    ctx.bezierCurveTo(
      baseR * 0.95, -wingLift * 1.35,
      wingSpan * 0.78, -wingLift * 1.05,
      wingSpan * 0.85, -wingLift * 0.25 + Math.sin(time * 0.008) * 3
    );
    ctx.bezierCurveTo(
      wingSpan * 0.6, baseR * 0.35,
      baseR * 0.92, baseR * 0.7,
      baseR * 0.2, baseR * 0.9
    );
    ctx.closePath();

    ctx.shadowColor = '#22c55e';
    ctx.shadowBlur = 10 + glow * 35;
    ctx.fillStyle = frontGrad;
    ctx.globalAlpha = 0.95;
    ctx.fill();

    // Cutout gelap di dalam sayap
    ctx.beginPath();
    ctx.moveTo(baseR * 0.52, -baseR * 0.5);
    ctx.quadraticCurveTo(
      wingSpan * 0.62, -wingLift * 0.8,
      wingSpan * 0.66, -wingLift * 0.16
    );
    ctx.quadraticCurveTo(
      baseR * 0.9, baseR * 0.35,
      baseR * 0.42, baseR * 0.65
    );
    ctx.closePath();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#09090b';
    ctx.globalAlpha = 0.88;
    ctx.fill();

    ctx.restore();
  };

  drawWing(-1);
  drawWing(1);

  // Center disc
  const discR = baseR * (1 + Math.min(0.14, bassDrive * 0.08));
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, discR, 0, Math.PI * 2);
  ctx.fillStyle = '#050507';
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 12 + glow * 26;
  ctx.fill();

  if (centerImage) {
    ctx.clip();
    ctx.drawImage(centerImage, cx - discR, cy - discR, discR * 2, discR * 2);
  } else if (centerLabel) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${Math.max(12, Math.round(baseR * 0.15))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(centerLabel, cx, cy);
  }
  ctx.restore();

  ctx.restore();
}
