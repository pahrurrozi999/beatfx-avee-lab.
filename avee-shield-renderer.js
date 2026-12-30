/* BEATFX DJ — original Canvas renderer using the Avee-style sided path + dual renderers concept. */
export class AveeShieldRenderer {
  constructor({ sides = 3, radius = 0.31, primaryWidth = 0.008, secondaryWidth = 0.003 } = {}) {
    this.sides = Math.max(3, Math.min(18, sides));
    this.radius = radius;
    this.primaryWidth = primaryWidth;
    this.secondaryWidth = secondaryWidth;
    this.phase = 0;
  }

  draw(ctx, width, height, spectrum, rms = 0, options = {}) {
    const cx = width / 2, cy = height / 2;
    const unit = Math.min(width, height);
    const baseR = unit * this.radius;
    const rotation = options.rotation ?? -Math.PI / 2;
    const colorA = options.colorA ?? '#8b5cf6';
    const colorB = options.colorB ?? '#38bdf8';
    const glow = options.glow ?? 18;
    const count = spectrum?.length ?? 64;
    const points = [];
    const pointOnPolygon = (t, scale) => {
      const full = t * this.sides;
      const edge = Math.floor(full);
      const f = full - edge;
      const a1 = rotation + edge * Math.PI * 2 / this.sides;
      const a2 = rotation + (edge + 1) * Math.PI * 2 / this.sides;
      const x1 = Math.cos(a1) * baseR * scale, y1 = Math.sin(a1) * baseR * scale;
      const x2 = Math.cos(a2) * baseR * scale, y2 = Math.sin(a2) * baseR * scale;
      return [cx + x1 + (x2 - x1) * f, cy + y1 + (y2 - y1) * f];
    };
    const samples = Math.max(192, count * 3);
    for (let i = 0; i < samples; i++) {
      const t = i / samples;
      const v = spectrum[Math.min(count - 1, Math.floor(t * count))] || 0;
      const pulse = 1 + v * 0.34 * (options.primaryGain ?? 1);
      points.push(pointOnPolygon(t, pulse));
    }
    const strokeLoop = (offset, lineWidth, color, alpha) => {
      ctx.save(); ctx.globalAlpha = alpha; ctx.lineWidth = lineWidth; ctx.strokeStyle = color;
      ctx.shadowColor = color; ctx.shadowBlur = glow;
      ctx.beginPath(); points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
      ctx.closePath(); ctx.stroke(); ctx.restore();
    };
    strokeLoop(0, unit * this.primaryWidth, colorA, 0.95);
    strokeLoop(0, unit * this.secondaryWidth, colorB, 0.95);

    // Inner mirrored bar renderer: thin radial bars around the polygon perimeter.
    ctx.save(); ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const v = spectrum[i] || 0;
      const [x, y] = pointOnPolygon(t, 0.80);
      const [ox, oy] = pointOnPolygon(t, 0.80 + v * 0.24 * (options.secondaryGain ?? 1));
      ctx.strokeStyle = i % 2 ? colorA : colorB;
      ctx.globalAlpha = 0.28 + v * 0.7;
      ctx.lineWidth = Math.max(1, unit * 0.0018);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ox, oy); ctx.stroke();
    }
    ctx.restore();

    // Centre guide ring is intentionally separate so the app can later place its photo mask above it.
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, baseR * 0.48, 0, Math.PI * 2);
    ctx.strokeStyle = options.innerColor ?? '#f8fafc'; ctx.globalAlpha = 0.85;
    ctx.lineWidth = Math.max(1.5, unit * 0.003); ctx.shadowColor = options.innerColor ?? '#fff';
    ctx.shadowBlur = glow * 0.55; ctx.stroke(); ctx.restore();
  }
}
