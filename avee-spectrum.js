// avee-spectrum.js
export function createSpectrumAnalyzer(audioEl, fftSize = 256) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioCtx();
  const source = ctx.createMediaElementSource(audioEl);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = fftSize;
  analyser.smoothingTimeConstant = 0.78;

  source.connect(analyser);
  analyser.connect(ctx.destination);

  const freqData = new Uint8Array(analyser.frequencyBinCount);
  return { ctx, analyser, freqData };
}

export function extractAudioBands(analyser, freqData) {
  if (!analyser || !freqData) {
    return { bass: 0, mid: 0, treble: 0, bins: [] };
  }
  analyser.getByteFrequencyData(freqData);

  const avg = (start, end) => {
    const s = Math.max(0, start);
    const e = Math.min(freqData.length, end);
    if (e <= s) return 0;
    let sum = 0;
    for (let i = s; i < e; i++) sum += freqData[i];
    return sum / ((e - s) * 255);
  };

  return {
    bass: avg(1, 12),
    mid: avg(12, 48),
    treble: avg(48, 100),
    bins: freqData
  };
}
