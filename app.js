// app.js
import { createSpectrumAnalyzer, extractAudioBands } from './avee-spectrum.js';
import { renderAveeWing } from './avee-wing-renderer.js';
import { renderAveeShield } from './avee-shield-renderer.js';

const canvas = document.getElementById('visualizer');
const ctx = canvas.getContext('2d');
const audioEl = document.getElementById('audioEl');
const statusBadge = document.getElementById('statusBadge');
const fileNameEl = document.getElementById('fileName');
const bassMeter = document.getElementById('bassMeter');
const bassText = document.getElementById('bassText');

const primarySlider = document.getElementById('primaryScale');
const secondarySlider = document.getElementById('secondaryScale');
const glowSlider = document.getElementById('glowAmount');
const sensSlider = document.getElementById('sensitivity');
const centerLabelInput = document.getElementById('centerLabel');
const bgColorInput = document.getElementById('bgColor');

let preset = 'wing';
let audioCtxObj = null;
let centerImage = null;
let smoothBass = 0;
let smoothMid = 0;
let smoothTreble = 0;

document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    preset = btn.dataset.preset;
    bgColorInput.value = preset === 'wing' ? '#4c1d95' : '#090612';
  });
});

function syncLabels() {
  document.getElementById('primaryVal').textContent = `${primarySlider.value}%`;
  document.getElementById('secondaryVal').textContent = `${secondarySlider.value}%`;
  document.getElementById('glowVal').textContent = `${glowSlider.value}%`;
  document.getElementById('sensVal').textContent = `${sensSlider.value}%`;
}
[primarySlider, secondarySlider, glowSlider, sensSlider].forEach((el) =>
  el.addEventListener('input', syncLabels)
);
syncLabels();

document.getElementById('audioFile').addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  audioEl.src = URL.createObjectURL(file);
  fileNameEl.textContent = file.name;
  statusBadge.textContent = 'AUDIO READY — TEKAN PLAY';
});

document.getElementById('centerImageFile').addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => { centerImage = img; };
  img.src = URL.createObjectURL(file);
});

async function ensureAudio() {
  if (!audioEl.src) return false;
  if (!audioCtxObj) {
    audioCtxObj = createSpectrumAnalyzer(audioEl, 256);
  }
  if (audioCtxObj.ctx.state === 'suspended') {
    await audioCtxObj.ctx.resume();
  }
  return true;
}

document.getElementById('playBtn').addEventListener('click', async () => {
  const ok = await ensureAudio();
  if (!ok) {
    statusBadge.textContent = 'PILIH FILE MUSIK DULU';
    return;
  }
  await audioEl.play();
  statusBadge.textContent = 'AUDIO SPECTRUM ACTIVE';
});

document.getElementById('pauseBtn').addEventListener('click', () => {
  audioEl.pause();
  statusBadge.textContent = 'PAUSED';
});

document.getElementById('stopBtn').addEventListener('click', () => {
  audioEl.pause();
  audioEl.currentTime = 0;
  statusBadge.textContent = 'STOPPED';
});

function animate(time) {
  let rawBass = 0;
  let rawMid = 0;
  let rawTreble = 0;
  let bins = [];

  if (audioCtxObj && !audioEl.paused) {
    const bands = extractAudioBands(audioCtxObj.analyser, audioCtxObj.freqData);
    rawBass = bands.bass;
    rawMid = bands.mid;
    rawTreble = bands.treble;
    bins = bands.bins;
  } else {
    // Demo pulse halus saat belum play musik
    rawBass = 0.28 + Math.max(0, Math.sin(time * 0.0055)) * 0.35;
    rawMid = 0.22 + Math.max(0, Math.sin(time * 0.003 + 1.2)) * 0.25;
    rawTreble = 0.18 + Math.max(0, Math.cos(time * 0.007)) * 0.2;
  }

  smoothBass = smoothBass * 0.72 + rawBass * 0.28;
  smoothMid = smoothMid * 0.78 + rawMid * 0.22;
  smoothTreble = smoothTreble * 0.8 + rawTreble * 0.2;

  const pct = Math.min(100, Math.round(smoothBass * 100));
  bassMeter.style.width = `${pct}%`;
  bassText.textContent = `${pct}%`;

  const state = {
    bass: smoothBass,
    mid: smoothMid,
    treble: smoothTreble,
    bins,
    glow: Number(glowSlider.value) / 100,
    sensitivity: Number(sensSlider.value) / 100,
    primaryScale: Number(primarySlider.value) / 100,
    secondaryScale: Number(secondarySlider.value) / 100,
    bgColor: bgColorInput.value,
    centerImage,
    centerLabel: centerLabelInput.value.trim(),
    time
  };

  if (preset === 'wing') {
    renderAveeWing(ctx, canvas.width, canvas.height, state);
  } else {
    renderAveeShield(ctx, canvas.width, canvas.height, state);
  }

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
