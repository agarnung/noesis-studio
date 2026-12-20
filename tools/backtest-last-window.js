#!/usr/bin/env node
/*
 * Backtest del motor con audios reales de Last Window.
 *
 * Decodifica un fragmento con ffmpeg, ejecuta FeatureExtractor y compara los
 * presets Equilibrado / Graves / Agudos / Voz sobre las mismas muestras.
 *
 * Uso:
 *   node tools/backtest-last-window.js
 *   node tools/backtest-last-window.js --start=20 --seconds=25
 *   node tools/backtest-last-window.js --files="15 - One Night.wav,20 - Straight Chaser.wav"
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const FEATURES = require("../src/audio/features.js");

const SAMPLE_RATE = 44100;
const FFT_SIZE = 8192;
const HOP = 4096;
const DEFAULT_DIR = process.env.NOESIS_LAST_WINDOW_DIR || "/home/alejandro/Música/last-window";
const DEFAULT_FILES = [
  "15 - One Night.wav",
  "20 - Straight Chaser.wav",
  "01 - Silent Tears.wav",
  "11 - Blue Lady.wav",
  "14 - Heat Up.wav",
  "16 - Misty Time.wav",
  "17 - Neon Light.wav",
  "38 - Hangover Blues.wav"
];

const BANDS = {
  balanced: { sub: [20, 60], bass: [60, 120], lowMid: [120, 400], mid: [400, 1200], highMid: [1200, 4000], high: [4000, 12000], air: [12000, 20000] },
  bass: { sub: [20, 50], bass: [50, 160], lowMid: [160, 400], mid: [400, 1200], highMid: [1200, 3000], high: [3000, 8000], air: [8000, 16000] },
  treble: { sub: [20, 60], bass: [60, 140], lowMid: [140, 400], mid: [400, 1500], highMid: [1500, 4000], high: [4000, 10000], air: [10000, 20000] },
  voice: { sub: [20, 80], bass: [80, 180], lowMid: [180, 500], mid: [500, 2000], highMid: [2000, 5000], high: [5000, 12000], air: [12000, 20000] }
};

const PRESETS = {
  balanced: {
    bandFocus: "balanced", bandAgc: 0.2,
    bands: BANDS.balanced,
    onset: { sensitivity: 1.6, bassSensitivity: 1.8, hysteresis: 0.55 },
    pitch: { minHz: 55, maxHz: 2500 },
    cqt: { fmin: 32.7, fmax: 4186 }
  },
  bass: {
    bandFocus: "bass", bandAgc: 0.3,
    bands: BANDS.bass,
    onset: { sensitivity: 0.8, bassSensitivity: 2.4, hysteresis: 0.2 },
    pitch: { minHz: 40, maxHz: 500 },
    cqt: { fmin: 30, fmax: 1000 }
  },
  treble: {
    bandFocus: "treble", bandAgc: 0.35,
    bands: BANDS.treble,
    onset: { sensitivity: 2.8, bassSensitivity: 0.6, hysteresis: 0.7 },
    pitch: { minHz: 300, maxHz: 4000 },
    cqt: { fmin: 200, fmax: 6000 }
  },
  voice: {
    bandFocus: "voice", bandAgc: 0.3,
    bands: BANDS.voice,
    onset: { sensitivity: 2.2, bassSensitivity: 0.8, hysteresis: 0.75 },
    pitch: { minHz: 80, maxHz: 1200 },
    cqt: { fmin: 80, fmax: 3000 }
  }
};

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const found = args.find((a) => a.startsWith(`--${name}=`));
  return found ? found.slice(name.length + 3) : fallback;
};
const start = Number(getArg("start", 20));
const seconds = Number(getArg("seconds", 25));
const dir = getArg("dir", DEFAULT_DIR);
const filesArg = getArg("files", "");
const files = filesArg ? filesArg.split(",").map((f) => f.trim()).filter(Boolean) : DEFAULT_FILES;
const useCqt = !args.includes("--no-cqt");
const jsonPath = getArg("json", "");

function decode(file, offset, duration) {
  const result = spawnSync("ffmpeg", [
    "-v", "error",
    "-ss", String(offset),
    "-t", String(duration),
    "-i", file,
    "-f", "f32le",
    "-ac", "1",
    "-ar", String(SAMPLE_RATE),
    "pipe:1"
  ], { maxBuffer: 256 * 1024 * 1024 });
  if (result.status !== 0) {
    throw new Error(`ffmpeg: ${String(result.stderr || "").slice(0, 300)}`);
  }
  const buffer = result.stdout;
  const samples = new Float32Array(buffer.buffer, buffer.byteOffset, Math.floor(buffer.length / 4));
  return samples;
}

function analyze(samples, preset) {
  const config = FEATURES.merge(FEATURES.DEFAULT_CONFIG, {
    sampleRate: SAMPLE_RATE,
    fftSize: FFT_SIZE,
    bandAgc: preset.bandAgc,
    cqt: Object.assign({ enabled: useCqt }, preset.cqt || {}),
    wavelet: { enabled: false },
    chroma: { enabled: false },
    bands: preset.bands,
    onset: preset.onset,
    pitch: preset.pitch
  });
  const extractor = new FEATURES.FeatureExtractor(config);
  const acc = {
    bands: { sub: 0, bass: 0, lowMid: 0, mid: 0, highMid: 0, high: 0, air: 0 },
    cqtBands: { sub: 0, bass: 0, lowMid: 0, mid: 0, highMid: 0, high: 0, air: 0 },
    cqtPeak: 0,
    rms: 0,
    onset: 0,
    kick: 0,
    pitch: 0,
    pitchCount: 0,
    bpm: 0,
    bpmCount: 0,
    count: 0
  };
  for (let i = 0; i + FFT_SIZE <= samples.length; i += HOP) {
    const block = samples.subarray(i, i + FFT_SIZE);
    const features = extractor.process(block, i / SAMPLE_RATE);
    const bands = FEATURES.focusBands(features.bands, preset.bandFocus);
    Object.keys(acc.bands).forEach((name) => {
      acc.bands[name] += bands[name] || 0;
    });
    if (features.cqtBands) {
      const cqtBands = FEATURES.focusBands(features.cqtBands, preset.bandFocus);
      Object.keys(acc.cqtBands).forEach((name) => {
        acc.cqtBands[name] += cqtBands[name] || 0;
      });
    }
    acc.cqtPeak += features.cqtPeakHz || 0;
    acc.rms += features.rmsNorm || 0;
    acc.onset += features.onset.value || 0;
    acc.kick += features.onset.kick || 0;
    if (features.pitchHz > 0) {
      acc.pitch += features.pitchHz;
      acc.pitchCount += 1;
    }
    if (features.tempo && features.tempo.bpm > 0) {
      acc.bpm += features.tempo.bpm;
      acc.bpmCount += 1;
    }
    acc.count += 1;
  }
  const n = Math.max(1, acc.count);
  const duration = n * HOP / SAMPLE_RATE;
  const kickHits = extractor.onset ? extractor.onset.kickHits : 0;
  const onsetHits = extractor.onset ? extractor.onset.onsetHits : 0;
  Object.keys(acc.bands).forEach((name) => {
    acc.bands[name] /= n;
    acc.cqtBands[name] /= n;
  });
  return {
    bass: acc.bands.bass,
    sub: acc.bands.sub,
    lowMid: acc.bands.lowMid,
    mid: acc.bands.mid,
    high: acc.bands.high,
    air: acc.bands.air,
    cqtBass: acc.cqtBands.bass,
    cqtSub: acc.cqtBands.sub,
    cqtLowMid: acc.cqtBands.lowMid,
    cqtMid: acc.cqtBands.mid,
    cqtHigh: acc.cqtBands.high,
    cqtAir: acc.cqtBands.air,
    cqtPeak: acc.cqtPeak / n,
    rms: acc.rms / n,
    onset: acc.onset / n,
    kickValue: acc.kick / n,
    kickHits,
    onsetHits,
    kickRate: kickHits / Math.max(0.001, duration),
    onsetRate: onsetHits / Math.max(0.001, duration),
    duration,
    pitch: acc.pitchCount ? acc.pitch / acc.pitchCount : 0,
    bpm: acc.bpmCount ? acc.bpm / acc.bpmCount : 0,
    frames: acc.count
  };
}

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.round((sorted.length - 1) * p)));
  return sorted[index];
}

function stats(rows, presetName, key) {
  const values = rows.map((row) => row.presets[presetName][key]).filter((v) => Number.isFinite(v));
  const mean = values.reduce((sum, v) => sum + v, 0) / Math.max(1, values.length);
  return {
    mean,
    median: percentile(values, 0.5),
    p95: percentile(values, 0.95)
  };
}

function fmt(value, digits) {
  return Number(value || 0).toFixed(digits == null ? 3 : digits);
}

function main() {
  console.log(`Last Window backtest · ${start}s + ${seconds}s · FFT ${FFT_SIZE} · hop ${HOP} · CQT ${useCqt ? "on" : "off"}`);
  const rows = [];
  files.forEach((name) => {
    const file = path.isAbsolute(name) ? name : path.join(dir, name);
    if (!fs.existsSync(file)) {
      console.error(`Falta: ${file}`);
      return;
    }
    const samples = decode(file, start, seconds);
    const result = { track: name, presets: {} };
    Object.keys(PRESETS).forEach((presetName) => {
      result.presets[presetName] = analyze(samples, PRESETS[presetName]);
    });
    rows.push(result);
    const balanced = result.presets.balanced;
    const bass = result.presets.bass;
    const treble = result.presets.treble;
    console.log(`\n${name}`);
    console.log(`  ${"preset".padEnd(9)} ${"bass".padStart(6)} ${"sub".padStart(6)} ${"lowMid".padStart(7)} ${"mid".padStart(6)} ${"high".padStart(6)} ${"bass/high".padStart(10)} ${"kick/s".padStart(7)} ${"pitch".padStart(7)} ${"bpm".padStart(6)} ${"cBass".padStart(7)} ${"cHigh".padStart(7)} ${"cPeak".padStart(7)}`);
    Object.keys(result.presets).forEach((presetName) => {
      const r = result.presets[presetName];
      const ratio = r.bass / Math.max(1e-6, r.high);
      console.log(`  ${presetName.padEnd(9)} ${fmt(r.bass).padStart(6)} ${fmt(r.sub).padStart(6)} ${fmt(r.lowMid).padStart(7)} ${fmt(r.mid).padStart(6)} ${fmt(r.high).padStart(6)} ${fmt(ratio).padStart(10)} ${fmt(r.kickRate).padStart(7)} ${fmt(r.pitch, 0).padStart(7)} ${fmt(r.bpm, 0).padStart(6)} ${fmt(r.cqtBass).padStart(7)} ${fmt(r.cqtHigh).padStart(7)} ${fmt(r.cqtPeak, 0).padStart(7)}`);
    });
    console.log(`  → Graves vs Equilibrado: bass ×${fmt(bass.bass / Math.max(1e-6, balanced.bass), 2)}, high ×${fmt(bass.high / Math.max(1e-6, balanced.high), 2)}, ratio ${fmt(bass.bass / Math.max(1e-6, bass.high), 2)} vs ${fmt(balanced.bass / Math.max(1e-6, balanced.high), 2)}`);
    console.log(`  → Agudos vs Equilibrado: high ×${fmt(treble.high / Math.max(1e-6, balanced.high), 2)}, bass ×${fmt(treble.bass / Math.max(1e-6, balanced.bass), 2)}`);
  });

  console.log("\nResumen (mediana / p95):");
  console.log(`  ${"preset".padEnd(9)} ${"bass".padStart(6)} ${"bass95".padStart(7)} ${"high".padStart(6)} ${"high95".padStart(7)} ${"kick/s".padStart(7)} ${"kick95".padStart(7)} ${"cBass".padStart(7)} ${"cHigh".padStart(7)} ${"cPeak".padStart(7)}`);
  const summary = {};
  ["balanced", "bass", "treble", "voice"].forEach((presetName) => {
    const bass = stats(rows, presetName, "bass");
    const high = stats(rows, presetName, "high");
    const kick = stats(rows, presetName, "kickRate");
    const cqtBass = stats(rows, presetName, "cqtBass");
    const cqtHigh = stats(rows, presetName, "cqtHigh");
    const cqtPeak = stats(rows, presetName, "cqtPeak");
    const lowMid = stats(rows, presetName, "lowMid");
    const mid = stats(rows, presetName, "mid");
    summary[presetName] = { bass, high, kickRate: kick, cqtBass, cqtHigh, cqtPeak, lowMid, mid };
    console.log(`  ${presetName.padEnd(9)} ${fmt(bass.median).padStart(6)} ${fmt(bass.p95).padStart(7)} ${fmt(high.median).padStart(6)} ${fmt(high.p95).padStart(7)} ${fmt(kick.median).padStart(7)} ${fmt(kick.p95).padStart(7)} ${fmt(cqtBass.median).padStart(7)} ${fmt(cqtHigh.median).padStart(7)} ${fmt(cqtPeak.median, 0).padStart(7)}`);
  });

  if (jsonPath) {
    const report = {
      meta: {
        generatedAt: new Date().toISOString(),
        start,
        seconds,
        sampleRate: SAMPLE_RATE,
        fftSize: FFT_SIZE,
        hop: HOP,
        cqt: useCqt,
        files
      },
      tracks: rows,
      summary
    };
    fs.writeFileSync(path.resolve(jsonPath), `${JSON.stringify(report, null, 2)}\n`);
    console.log(`\nJSON: ${path.resolve(jsonPath)}`);
  }
}

try {
  main();
} catch (err) {
  console.error(err.message || err);
  process.exit(1);
}
