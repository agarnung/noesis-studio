"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const FEATURES = require("../src/audio/features.js");
const { Chroma } = require("../src/dsp/chroma.js");
const FFT = require("../src/dsp/fft.js");

const SAMPLE_RATE = 44100;
const N = 8192;

function mixNotes(notes, amp) {
  const signal = new Float32Array(N);
  notes.forEach((freq) => {
    for (let i = 0; i < N; i += 1) {
      signal[i] += (amp == null ? 0.2 : amp) * Math.sin((2 * Math.PI * freq * i) / SAMPLE_RATE);
    }
  });
  return signal;
}

test("chroma folds a C major scale into the right pitch classes", () => {
  const notes = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88];
  const { magnitudes, binHz } = FFT.magnitude(mixNotes(notes, 0.2), SAMPLE_RATE);
  const chroma = new Chroma().computeFromSpectrum(magnitudes, binHz);
  const expected = [0, 2, 4, 5, 7, 9, 11];
  expected.forEach((pc) => assert.ok(chroma[pc] > 0.08, `pc ${pc} = ${chroma[pc]}`));
  [1, 3, 6, 8, 10].forEach((pc) => assert.ok(chroma[pc] < 0.02, `pc ${pc} = ${chroma[pc]}`));
});

test("key estimator identifies C major from a C major scale", () => {
  const extractor = new FEATURES.FeatureExtractor({ sampleRate: SAMPLE_RATE, fftSize: N });
  const f = extractor.process(mixNotes([261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88], 0.2), 1);
  assert.ok(f.key, "no key");
  assert.equal(f.key.name, "C major");
  assert.ok(f.key.confidence > 0.4, `confidence ${f.key.confidence}`);
});

test("silence has no key", () => {
  const extractor = new FEATURES.FeatureExtractor({ sampleRate: SAMPLE_RATE, fftSize: N });
  const f = extractor.process(new Float32Array(N), 1);
  assert.equal(f.key, null);
  assert.ok(f.chroma);
  assert.equal(Array.from(f.chroma).reduce((a, b) => a + b, 0), 0);
});
