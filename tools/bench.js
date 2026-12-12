#!/usr/bin/env node
/*
 * Benchmarks the unified feature extractor.
 *
 * Usage: node tools/bench.js [frames]
 */
"use strict";

const FEATURES = require("../src/audio/features.js");

const SAMPLE_RATE = 44100;
const N = 8192;
const FRAMES = Number(process.argv[2] || 200);

const signal = new Float32Array(N);
for (let i = 0; i < N; i += 1) {
  const t = i / SAMPLE_RATE;
  signal[i] =
    0.55 * Math.sin(2 * Math.PI * 80 * t) +
    0.25 * Math.sin(2 * Math.PI * 220 * t) +
    0.05 * Math.sin(2 * Math.PI * 3000 * t);
}

const extractor = new FEATURES.FeatureExtractor({
  sampleRate: SAMPLE_RATE,
  fftSize: N,
  cqt: { enabled: true, fmin: 32.7, fmax: 4186, binsPerOctave: 12, cycles: 4, maxKernel: 4096 },
  wavelet: { enabled: true, dwtLevels: 4, cwt: { scales: [2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64], samples: 48 } },
  pitch: { enabled: true, minHz: 55, maxHz: 2500 },
  onset: {}
});

for (let i = 0; i < 10; i += 1) extractor.process(signal, i / 60);

const times = [];
let last;
for (let i = 0; i < FRAMES; i += 1) {
  const start = process.hrtime.bigint();
  last = extractor.process(signal, (10 + i) / 60);
  const end = process.hrtime.bigint();
  times.push(Number(end - start) / 1e6);
}

times.sort((a, b) => a - b);
const avg = times.reduce((a, b) => a + b, 0) / times.length;
const p95 = times[Math.floor(times.length * 0.95)];
const max = times[times.length - 1];

console.log(`frames: ${FRAMES}, N: ${N}, sampleRate: ${SAMPLE_RATE}`);
console.log(`avg: ${avg.toFixed(2)} ms  p95: ${p95.toFixed(2)} ms  max: ${max.toFixed(2)} ms`);
console.log(`cqt bins: ${last.cqt ? last.cqt.freqs.length : 0}, peak: ${last.cqtPeakHz.toFixed(2)} Hz, pitch: ${last.pitchHz.toFixed(2)} Hz`);
console.log(`bands: ${JSON.stringify(last.bands)}`);
