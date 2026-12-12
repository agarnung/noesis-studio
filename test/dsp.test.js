"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const FFT = require("../src/dsp/fft.js");
const CQT = require("../src/dsp/cqt.js");
const WAVELET = require("../src/dsp/wavelet.js");
const Pitch = require("../src/dsp/pitch.js");
const Onset = require("../src/dsp/onset.js");
const FEATURES = require("../src/audio/features.js");
const COMPAT = require("../src/compat/legacy.js");

const SAMPLE_RATE = 44100;

function sine(freq, n, amp) {
  const a = amp == null ? 1 : amp;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    out[i] = a * Math.sin((2 * Math.PI * freq * i) / SAMPLE_RATE);
  }
  return out;
}

function impulse(n) {
  const out = new Float32Array(n);
  out[Math.floor(n / 2)] = 1;
  return out;
}

function peakFrequency(magnitudes, binHz) {
  let best = 0;
  let bestValue = -Infinity;
  for (let i = 1; i < magnitudes.length; i += 1) {
    if (magnitudes[i] > bestValue) {
      bestValue = magnitudes[i];
      best = i;
    }
  }
  return best * binHz;
}

test("FFT finds a 440 Hz sine", () => {
  const signal = sine(440, 8192);
  const { magnitudes, binHz } = FFT.magnitude(signal, SAMPLE_RATE);
  assert.ok(magnitudes.length > 0);
  const peak = peakFrequency(magnitudes, binHz);
  assert.ok(Math.abs(peak - 440) < 12, `peak ${peak} Hz`);
});

test("CQT resolves low and high notes with musical bins", () => {
  const cqt = new CQT({ sampleRate: SAMPLE_RATE, fmin: 32.7, fmax: 4186, binsPerOctave: 12, cycles: 4, maxKernel: 4096 });
  assert.ok(cqt.freqs.length > 60);

  const low = sine(110, 8192, 0.7);
  const lowMag = cqt.compute(low);
  const lowPeak = cqt.freqs[cqt.peakIndex(lowMag, 60, 200)];
  assert.ok(Math.abs(lowPeak - 110) / 110 < 0.08, `low peak ${lowPeak} Hz`);

  const high = sine(880, 8192, 0.7);
  const highMag = cqt.compute(high);
  const highPeak = cqt.freqs[cqt.peakIndex(highMag, 400, 1600)];
  assert.ok(Math.abs(highPeak - 880) / 880 < 0.08, `high peak ${highPeak} Hz`);
});

test("CQT and pitch accept low upper bounds", () => {
  const cqt = new CQT({ sampleRate: SAMPLE_RATE, fmin: 32.7, fmax: 100, binsPerOctave: 12 });
  assert.ok(cqt.freqs.length > 0);
  assert.ok(cqt.freqs[cqt.freqs.length - 1] <= 100.01);
  const pitch = new Pitch({ minHz: 200, maxHz: 100 });
  assert.ok(pitch.maxHz > pitch.minHz, `max ${pitch.maxHz}`);
});

test("CQT reports no peak for silence", () => {
  const cqt = new CQT({ sampleRate: SAMPLE_RATE, fmin: 32.7, fmax: 4186 });
  const mag = cqt.compute(new Float32Array(8192));
  assert.equal(cqt.peakIndex(mag, 40, 4000), -1);
  assert.equal(cqt.bandEnergy(mag, 40, 120), 0);
});

test("CQT band energy separates bass from treble", () => {
  const cqt = new CQT({ sampleRate: SAMPLE_RATE, fmin: 32.7, fmax: 4186, binsPerOctave: 12 });
  const bassMag = cqt.compute(sine(60, 8192, 0.8));
  const trebleMag = cqt.compute(sine(3000, 8192, 0.8));
  const bass = cqt.bandEnergy(bassMag, 40, 120);
  const treble = cqt.bandEnergy(bassMag, 2000, 4000);
  assert.ok(bass > treble * 3, `bass ${bass} vs treble ${treble}`);
  assert.ok(cqt.bandEnergy(trebleMag, 2000, 4000) > cqt.bandEnergy(trebleMag, 40, 120));
});

test("DWT localises an impulse in time", () => {
  const imp = impulse(8192);
  const sin = sine(60, 8192);
  const impDwt = WAVELET.dwt(imp, 4);
  const sinDwt = WAVELET.dwt(sin, 4);
  assert.equal(impDwt.details.length, 4);
  assert.ok(impDwt.details[0].energy > sinDwt.details[0].energy * 1.5);
  assert.ok(WAVELET.transientScore(imp, 4) > WAVELET.transientScore(sin, 4));
  const detail = impDwt.details[0].detail;
  let maxIndex = 0;
  let maxValue = 0;
  for (let i = 0; i < detail.length; i += 1) {
    if (Math.abs(detail[i]) > maxValue) {
      maxValue = Math.abs(detail[i]);
      maxIndex = i;
    }
  }
  assert.ok(Math.abs(maxIndex - detail.length / 2) < 4, `peak at ${maxIndex}`);
});

test("CWT returns a scalogram and per-scale energy", () => {
  const cwt = new WAVELET.CWT({ sampleRate: SAMPLE_RATE, scales: [2, 4, 8, 16, 32], samples: 32 });
  const result = cwt.compute(sine(220, 2048, 0.8));
  assert.equal(result.energies.length, 5);
  assert.equal(result.scalogram.length, 5);
  assert.equal(result.scalogram[0].length, 32);
  assert.ok(result.energies.some((v) => v > 0));
});

test("FeatureExtractor reports silence without a false pitch", () => {
  const extractor = new FEATURES.FeatureExtractor({ sampleRate: SAMPLE_RATE, fftSize: 8192 });
  const f = extractor.process(new Float32Array(8192), 0);
  assert.equal(f.pitchHz, 0);
  assert.equal(f.cqtPeakHz, 0);
  assert.equal(f.onset.value, 0);
  assert.equal(f.rms, 0);
});

test("YIN estimates 220 Hz and rejects silence", () => {
  const yin = new Pitch({ minHz: 55, maxHz: 2000 });
  const hz = yin.estimate(sine(220, 8192, 0.8), SAMPLE_RATE);
  assert.ok(Math.abs(hz - 220) / 220 < 0.03, `pitch ${hz} Hz`);
  const silent = yin.estimate(new Float32Array(8192), SAMPLE_RATE);
  assert.equal(silent, 0);
});

test("onset hysteresis avoids double kick without a release", () => {
  const detector = new Onset.OnsetDetector({ bassSensitivity: 2, bassCooldown: 0, bassDecay: 0.5, hysteresis: 0.7 });
  const mag = new Float32Array(64).fill(0.5);
  const loud = { sub: 0.9, bass: 0.9, mid: 0.2, high: 0.1 };
  const quiet = { sub: 0.01, bass: 0.01, mid: 0.2, high: 0.1 };
  detector.update({ magnitudes: mag, bands: loud, rmsNorm: 0.8, zcr: 0.05, flatness: 0.2, now: 1 });
  assert.equal(detector.kickHits, 1);
  detector.update({ magnitudes: mag, bands: loud, rmsNorm: 0.8, zcr: 0.05, flatness: 0.2, now: 1.1 });
  assert.equal(detector.kickHits, 1, "no retrigger while loud");
  detector.update({ magnitudes: mag, bands: quiet, rmsNorm: 0.1, zcr: 0.05, flatness: 0.2, now: 1.2 });
  detector.update({ magnitudes: mag, bands: loud, rmsNorm: 0.8, zcr: 0.05, flatness: 0.2, now: 1.3 });
  assert.equal(detector.kickHits, 2, "retrigger after release");
});

test("onset detector fires on a burst after silence", () => {
  const detector = new Onset.OnsetDetector({ sensitivity: 1.2, bassSensitivity: 1.2, cooldown: 0.05, bassCooldown: 0.05 });
  const silence = new Float32Array(128);
  const bandsSilence = { sub: 0, bass: 0, mid: 0, high: 0 };
  for (let i = 0; i < 20; i += 1) {
    detector.update({ magnitudes: silence, bands: bandsSilence, rmsNorm: 0, zcr: 0, flatness: 0, now: i * 0.1 });
  }
  const burst = new Float32Array(128).fill(0.8);
  const bandsBurst = { sub: 0.9, bass: 0.9, mid: 0.6, high: 0.3 };
  const out = detector.update({ magnitudes: burst, bands: bandsBurst, rmsNorm: 0.8, zcr: 0.05, flatness: 0.2, now: 2.1 });
  assert.ok(out.value > 0.2, `onset ${out.value}`);
  assert.ok(out.bass > 0.2, `bass ${out.bass}`);
  assert.ok(out.kick > 0.2, `kick ${out.kick}`);
});

test("band AGC lifts quiet bands without losing bass dominance", () => {
  const raw = { sub: 0.2, bass: 0.6, lowMid: 0.3, mid: 0.2, highMid: 0.05, high: 0.016, air: 0.01 };
  const agc = new FEATURES.FeatureExtractor({ bandAgc: 1 });
  const lifted = agc._agcBands(raw);
  assert.ok(lifted.high > 0.1, `high ${lifted.high}`);
  assert.ok(lifted.bass > lifted.high, `bass ${lifted.bass} high ${lifted.high}`);
  const off = new FEATURES.FeatureExtractor({ bandAgc: 0 });
  assert.equal(off._agcBands(raw).high, raw.high);
});

test("band focus weights bass and treble bands", () => {
  const bands = { sub: 0.2, bass: 0.5, lowMid: 0.4, mid: 0.3, highMid: 0.2, high: 0.3, air: 0.1 };
  const bass = FEATURES.focusBands(bands, "bass");
  const treble = FEATURES.focusBands(bands, "treble");
  const voice = FEATURES.focusBands(bands, "voice");
  assert.ok(bass.bass > bands.bass, `bass focus ${bass.bass}`);
  assert.ok(bass.high < bands.high, `bass high ${bass.high}`);
  assert.ok(treble.high > bands.high, `treble high ${treble.high}`);
  assert.ok(treble.bass < bands.bass, `treble bass ${treble.bass}`);
  assert.ok(voice.mid > bands.mid, `voice mid ${voice.mid}`);
});

test("band focus includes sub and brillo", () => {
  const bands = { sub: 0.8, bass: 0.8, lowMid: 0.5, mid: 0.5, highMid: 0.5, high: 0.5, air: 0.5 };
  const sub = FEATURES.focusBands(bands, "sub");
  const brillo = FEATURES.focusBands(bands, "brillo");
  assert.ok(sub.sub > sub.high, "sub focus should boost sub over high");
  assert.ok(brillo.air > brillo.sub, "brillo focus should boost air over sub");
});

test("FeatureExtractor combines FFT, CQT, wavelet and onset", () => {
  const extractor = new FEATURES.FeatureExtractor({
    sampleRate: SAMPLE_RATE,
    fftSize: 8192,
    cqt: { enabled: true, fmin: 32.7, fmax: 4186, binsPerOctave: 12, maxKernel: 4096 },
    wavelet: { enabled: true, dwtLevels: 4, cwt: { scales: [2, 4, 8, 16], samples: 16 } },
    pitch: { enabled: true, minHz: 55, maxHz: 2000 },
    onset: {}
  });
  const mix = new Float32Array(8192);
  const bass = sine(80, 8192, 0.6);
  const high = sine(3000, 8192, 0.08);
  for (let i = 0; i < mix.length; i += 1) mix[i] = bass[i] + high[i];
  const f = extractor.process(mix, 1.0);
  assert.ok(f.spectrum.length > 0);
  assert.ok(f.bands.bass > f.bands.high, `bass ${f.bands.bass} high ${f.bands.high}`);
  assert.ok(f.cqt && f.cqt.magnitudes.length > 0);
  assert.ok(f.cqtPeakHz > 40 && f.cqtPeakHz < 200, `cqt peak ${f.cqtPeakHz}`);
  assert.ok(f.wavelet.dwt && f.wavelet.dwt.details.length === 4);
  assert.ok(f.wavelet.cwt && f.wavelet.cwt.scalogram.length === 4);
  assert.ok(f.onset && typeof f.onset.value === "number");
  assert.ok(f.pitchHz > 0);
});

test("FeatureExtractor can disable and re-enable CQT/wavelet/pitch", () => {
  const extractor = new FEATURES.FeatureExtractor({
    sampleRate: SAMPLE_RATE,
    fftSize: 8192,
    cqt: { enabled: true },
    wavelet: { enabled: true, dwtLevels: 3, cwt: { scales: [2, 4, 8], samples: 8 } },
    pitch: { enabled: true, minHz: 55, maxHz: 2000 },
    onset: {}
  });
  const mix = new Float32Array(8192);
  const bass = sine(80, 8192, 0.6);
  const high = sine(3000, 8192, 0.08);
  for (let i = 0; i < mix.length; i += 1) mix[i] = bass[i] + high[i];

  extractor.configure({ cqt: { enabled: false }, wavelet: { enabled: false }, pitch: { enabled: false } });
  assert.equal(extractor.cqt, null);
  assert.equal(extractor.cwt, null);
  assert.equal(extractor.pitch, null);
  const off = extractor.process(mix, 1);
  assert.equal(off.cqt, null);
  assert.equal(off.wavelet.dwt, null);
  assert.equal(off.pitchHz, 0);

  extractor.configure({ cqt: { enabled: true }, wavelet: { enabled: true }, pitch: { enabled: true } });
  assert.ok(extractor.cqt);
  assert.ok(extractor.cwt);
  assert.ok(extractor.pitch);
  const on = extractor.process(mix, 2);
  assert.ok(on.cqt && on.cqt.magnitudes.length > 0);
  assert.ok(on.wavelet.dwt && on.wavelet.dwt.details.length === 3);
  assert.ok(on.pitchHz > 0);
});

test("legacy compatibility exposes all old globals", () => {
  const engine = {
    features: {
      bands: { sub: 0.4, bass: 0.6, lowMid: 0.3, mid: 0.2, high: 0.1, air: 0.05 },
      onset: { value: 0.5, kick: 0.7, bass: 0.6, snare: 0.2, hat: 0.1, voice: 0.3, activity: 0.4 },
      wavelet: { transient: 0.25 },
      pitchHz: 110,
      cqtPeakHz: 110,
      tone: 0.3
    },
    mode: "file",
    audioEl: { paused: false, currentTime: 12.5 },
    initialized: true,
    running: true,
    setConfig() {},
    start() {}
  };
  const installed = COMPAT.install(engine);
  assert.equal(typeof globalThis.f_infra, "function");
  assert.equal(typeof globalThis.f_sub, "function");
  assert.equal(typeof globalThis.f_bajo, "function");
  assert.equal(typeof globalThis.f_medio, "function");
  assert.equal(typeof globalThis.f_superagudo, "function");
  assert.equal(typeof globalThis.boomBajo, "function");
  assert.equal(typeof globalThis.processingLoop, "function");
  assert.ok(globalThis.impulse.value > 0);
  assert.ok(globalThis.impulse.infra.value > 0);
  assert.ok(globalThis.impulse.sub.value > 0);
  assert.ok(globalThis.ENGINE.val > 0);
  assert.ok(globalThis.f_bajo().pow(2) > 0);
  assert.equal(globalThis.audio.paused, false);
  assert.equal(globalThis.audio.currentTime, 12.5);
  assert.ok(installed.ENGINE);
  engine.features.bands.bass = 0.91;
  assert.equal(globalThis.impulse.band("bass"), 0.91);

  let started = 0;
  const engine2 = Object.assign({}, engine, {
    features: {
      bands: { bass: 0.2 },
      onset: { value: 0.3, kick: 0.1 },
      wavelet: { transient: 0.1 },
      pitchHz: 0,
      cqtPeakHz: 0,
      tone: 0
    },
    start() {
      started += 1;
    }
  });
  COMPAT.install(engine2);
  globalThis.HydraShared.startProcessingLoop();
  assert.equal(started, 1);
});

test("every generated scene points at a valid patch, folder and preview", () => {
  const scenesDir = path.join(__dirname, "..", "scenes");
  const index = JSON.parse(fs.readFileSync(path.join(scenesDir, "index.json"), "utf8"));
  assert.ok(Array.isArray(index.scenes));
  assert.ok(index.scenes.length >= 40);
  assert.ok(index.folders && Object.keys(index.folders).length >= 4);
  index.scenes.forEach((file) => {
    const scene = JSON.parse(fs.readFileSync(path.join(scenesDir, file), "utf8"));
    assert.ok(scene.id, file);
    assert.ok(scene.title, file);
    assert.ok(scene.folder && index.folders[scene.folder], `${file} folder`);
    assert.ok(scene.folderTitle, `${file} folderTitle`);
    assert.ok(scene.visual && scene.visual.file, file);
    const patchPath = path.join(__dirname, "..", scene.visual.file);
    assert.ok(fs.existsSync(patchPath), `${file} -> ${scene.visual.file}`);
    assert.ok(scene.preview && scene.preview.endsWith(".webp"), `${file} preview`);
    const previewPath = path.join(__dirname, "..", scene.preview);
    assert.ok(fs.existsSync(previewPath), `${file} -> ${scene.preview}`);
    const code = fs.readFileSync(patchPath, "utf8");
    assert.doesNotThrow(() => new Function(code), `${file} syntax`);
  });
});
