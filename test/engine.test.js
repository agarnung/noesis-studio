"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { AudioEngine } = require("../src/audio/engine.js");

test("AudioEngine starts with full feature defaults", () => {
  const engine = new AudioEngine();
  assert.equal(engine.config.features.cqt.fmin, 32.7);
  assert.equal(engine.config.features.cqt.binsPerOctave, 12);
  assert.equal(engine.config.features.onset.sensitivity, 1.6);
  assert.equal(engine.config.features.onset.bassSensitivity, 1.8);
  assert.equal(engine.config.features.pitch.minHz, 55);
  assert.equal(engine.config.features.pitch.maxHz, 2500);
  assert.equal(engine.config.useWorker, true);
  assert.equal(engine.initialized, false);
  engine.dispose();
});

test("AudioEngine merges overrides without losing defaults", () => {
  const engine = new AudioEngine({
    fftSize: 4096,
    features: { cqt: { binsPerOctave: 24 }, onset: { sensitivity: 2.5 } }
  });
  assert.equal(engine.config.fftSize, 4096);
  assert.equal(engine.config.features.cqt.binsPerOctave, 24);
  assert.equal(engine.config.features.cqt.fmin, 32.7);
  assert.equal(engine.config.features.onset.sensitivity, 2.5);
  assert.equal(engine.config.features.onset.bassSensitivity, 1.8);
  engine.dispose();
});

test("manual onset mode ignores the audio onset even without a click", () => {
  const engine = new AudioEngine();
  const audio = { value: 0.4, flux: 0.4, bass: 0.4, kick: 0.4, snare: 0.2, hat: 0.1, voice: 0.2, activity: 0.4 };
  engine.setOnsetSource("manual");
  assert.equal(engine._resolveOnset(audio).value, 0);
  engine.triggerOnset(0);
  const manual = engine._resolveOnset(audio);
  assert.ok(manual.value > 0.9, `value ${manual.value}`);
  assert.ok(manual.kick > 0.9, `kick ${manual.kick}`);
  assert.equal(manual.snare, 0);
  for (let i = 0; i < 60; i += 1) engine._decayManualOnset(1 / 60);
  assert.equal(engine._resolveOnset(audio).value, 0);
  engine.dispose();
});

test("manual onset mode turns the click into every audio feature", () => {
  const engine = new AudioEngine();
  engine.setOnsetSource("manual");
  const silent = engine._manualFeatures(1 / 60);
  assert.equal(silent.bands.bass, 0);
  assert.equal(silent.onset.value, 0);
  engine.triggerOnset(0);
  const features = engine._manualFeatures(1 / 60);
  assert.ok(features.bands.bass > 0.9, `bass ${features.bands.bass}`);
  assert.ok(features.bands.high > 0.4, `high ${features.bands.high}`);
  assert.ok(features.rmsNorm > 0.7, `rms ${features.rmsNorm}`);
  assert.equal(features.tone, 0.5);
  assert.ok(features.onset.value > 0.9, `onset ${features.onset.value}`);
  assert.equal(features.wavelet.transient, features.onset.value);
  assert.equal(features.tempo.beat, features.onset.value);
  engine.dispose();
});

test("audio onset mode ignores manual clicks and keeps the audio onset", () => {
  const engine = new AudioEngine();
  const audio = { value: 0.35, kick: 0.35, snare: 0, hat: 0, voice: 0, activity: 0.35 };
  engine.setOnsetSource("audio");
  engine.triggerOnset(0);
  assert.equal(engine._resolveOnset(audio).value, audio.value);
  assert.equal(engine._resolveOnset(audio).kick, audio.kick);
  engine.dispose();
});

test("setConfig only rebuilds the DSP extractor when DSP config changes", () => {
  const engine = new AudioEngine();
  let calls = 0;
  engine.audioCtx = { sampleRate: 44100 };
  engine.analyser = { fftSize: 4096 };
  engine.timeDomain = new Float32Array(4096);
  engine.extractor = {
    configure() {
      calls += 1;
    }
  };
  engine.setConfig({ inputGain: 4, smoothing: 0.4, bandFocus: "bass" });
  assert.equal(calls, 0, "gain/smoothing/bandFocus must not reset the DSP");
  engine.setConfig({ features: { cqt: { fmin: 40 } } });
  assert.equal(calls, 1, "feature changes must rebuild the DSP");
  engine.setConfig({ fftSize: 2048 });
  assert.equal(calls, 2, "FFT size changes must rebuild the DSP");
  engine.dispose();
});
