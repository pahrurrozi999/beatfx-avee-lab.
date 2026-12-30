/*
 * BEATFX DJ — Avee-inspired spectrum core
 * Original JavaScript implementation based on the public architecture/concepts
 * in Avee Open Player 1.0.34 (Apache-2.0). Not a port of Android/GL classes.
 *
 * Input: mono PCM Float32Array, normalized roughly -1..1.
 * Output: 64 smoothed logarithmic spectrum bands + RMS.
 */
export class AveeSpectrumCore {
  constructor({ sampleRate = 44100, fftSize = 512, bars = 64, rise = 0.6, fall = 0.6 } = {}) {
    this.sampleRate = sampleRate;
    this.fftSize = fftSize;
    this.bars = bars;
    this.rise = rise;
    this.fall = fall;
    this.smoothed = new Float32Array(bars);
    this.window = new Float32Array(fftSize);
    for (let i = 0; i < fftSize; i++) this.window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (fftSize - 1));
    this.real = new Float64Array(fftSize);
    this.imag = new Float64Array(fftSize);
    this.raw = new Float32Array(bars);
  }

  process(pcm) {
    const n = this.fftSize;
    let rmsSum = 0;
    for (let i = 0; i < n; i++) {
      const s = Number(pcm?.[i] ?? 0);
      rmsSum += s * s;
      this.real[i] = s * this.window[i];
      this.imag[i] = 0;
    }
    const rms = Math.sqrt(rmsSum / n) * 2;
    // Iterative radix-2 FFT (n must be a power of two).
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        [this.real[i], this.real[j]] = [this.real[j], this.real[i]];
        [this.imag[i], this.imag[j]] = [this.imag[j], this.imag[i]];
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const angle = -2 * Math.PI / len;
      const wr0 = Math.cos(angle), wi0 = Math.sin(angle);
      for (let i = 0; i < n; i += len) {
        let wr = 1, wi = 0;
        for (let j = 0; j < len / 2; j++) {
          const u = i + j, v = u + len / 2;
          const tr = wr * this.real[v] - wi * this.imag[v];
          const ti = wr * this.imag[v] + wi * this.real[v];
          this.real[v] = this.real[u] - tr; this.imag[v] = this.imag[u] - ti;
          this.real[u] += tr; this.imag[u] += ti;
          const nextWr = wr * wr0 - wi * wi0;
          wi = wr * wi0 + wi * wr0; wr = nextWr;
        }
      }
    }
    const nyquist = n / 2;
    const minHz = 35, maxHz = Math.min(16000, this.sampleRate / 2);
    for (let b = 0; b < this.bars; b++) {
      const loHz = minHz * Math.pow(maxHz / minHz, b / this.bars);
      const hiHz = minHz * Math.pow(maxHz / minHz, (b + 1) / this.bars);
      const lo = Math.max(1, Math.floor(loHz * n / this.sampleRate));
      const hi = Math.max(lo + 1, Math.min(nyquist, Math.ceil(hiHz * n / this.sampleRate)));
      let energy = 0, count = 0;
      for (let k = lo; k < hi; k++) {
        const mag = Math.hypot(this.real[k], this.imag[k]) / n;
        energy += mag; count++;
      }
      const value = Math.min(1, Math.sqrt(energy / Math.max(1, count)) * 7.5);
      this.raw[b] = value;
      const factor = value > this.smoothed[b] ? this.rise : this.fall;
      this.smoothed[b] += (value - this.smoothed[b]) * factor;
    }
    return { spectrum: this.smoothed, raw: this.raw, rms };
  }

  bands() {
    const avg = (a, b) => {
      let sum = 0; for (let i = a; i < b; i++) sum += this.smoothed[i];
      return sum / Math.max(1, b - a);
    };
    return { bass: avg(0, 12), mid: avg(12, 40), treble: avg(40, 64) };
  }
}
