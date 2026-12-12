"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const RESULTS = path.join(ROOT, "docs", "scene-benchmark", "results.json");
const BASELINE = path.join(ROOT, "test", "fixtures", "scene-benchmark-baseline.json");

function load(file) {
  assert.ok(fs.existsSync(file), `missing ${path.relative(ROOT, file)}; run npm run benchmark:scenes`);
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
const key = (r) => `${r.track}/${r.scene}/${r.preset}`;

const results = load(RESULTS);
const baseline = load(BASELINE);

test("benchmark covers every scene for the default presets", () => {
  const presets = new Set(results.rows.map((r) => r.preset));
  for (const preset of ["balanced", "bass", "treble"]) {
    assert.ok(presets.has(preset), `missing preset ${preset}`);
  }
  assert.ok(results.meta.scenes >= 40, "expected the full scene library");
});

test("engine follows the isolated bass envelope", () => {
  const reference = results.rows.filter((r) => r.track === "one-night");
  const corr = mean(reference.map((r) => r.engineBassEnvCorr));
  assert.ok(corr >= 0.75, `engine/bass envelope correlation ${corr.toFixed(3)} < 0.75`);
});

test("benchmark covers at least three tracks", () => {
  const tracks = new Set(results.rows.map((r) => r.track));
  assert.ok(tracks.size >= 3, `only ${tracks.size} tracks in benchmark`);
});

test("at least 80% of scenes respond clearly to the bass", () => {
  const balanced = results.rows.filter((r) => r.preset === "balanced");
  const positive = balanced.filter((r) => r.controlledBassCorr >= 0.01);
  const frac = positive.length / balanced.length;
  assert.ok(frac >= 0.8, `only ${(frac * 100).toFixed(1)}% of balanced scenes respond to bass`);
});

test("no permanent fade to black under constant input", () => {
  const fades = results.rows.filter((r) => r.staticFade);
  assert.equal(fades.length, 0, `fades: ${fades.map((r) => r.scene).join(", ")}`);
});

test("no scene is mostly black under real audio", () => {
  const black = results.rows.filter((r) => r.blackFrac > 0.5);
  assert.equal(black.length, 0, `black scenes: ${black.map((r) => `${r.scene} (${(r.blackFrac * 100).toFixed(0)}%)`).join(", ")}`);
});

test("static jitter stays low", () => {
  const jitter = mean(results.rows.map((r) => r.staticJitter));
  assert.ok(jitter < 0.02, `static jitter ${jitter.toFixed(4)} >= 0.02`);
});

test("Graves keeps the bass response of Equilibrado", () => {
  const balanced = results.rows.filter((r) => r.preset === "balanced");
  const bass = results.rows.filter((r) => r.preset === "bass");
  const balancedPositive = balanced.filter((r) => r.controlledBassCorr >= 0.01).length / balanced.length;
  const bassPositive = bass.filter((r) => r.controlledBassCorr >= 0.01).length / bass.length;
  const balancedStep = mean(balanced.map((r) => r.bassStep));
  const bassStep = mean(bass.map((r) => r.bassStep));
  assert.ok(bassPositive >= balancedPositive - 0.05, `Graves positive ${bassPositive.toFixed(2)} < ${balancedPositive.toFixed(2)} - 0.05`);
  assert.ok(bassStep > balancedStep, `Graves bass step ${bassStep.toFixed(4)} <= Equilibrado ${balancedStep.toFixed(4)}`);
  assert.ok(bassStep >= balancedStep * 0.9, `Graves bass step ${bassStep.toFixed(4)} < 90% of Equilibrado ${balancedStep.toFixed(4)}`);
});

test("Agudos improves the high-frequency response", () => {
  const balanced = results.rows.filter((r) => r.preset === "balanced");
  const treble = results.rows.filter((r) => r.preset === "treble");
  assert.ok(mean(treble.map((r) => r.highCorr)) >= mean(balanced.map((r) => r.highCorr)));
});

test("no scene regresses against the committed baseline", () => {
  for (const [id, base] of Object.entries(baseline.rows)) {
    const row = results.rows.find((r) => key(r) === id);
    assert.ok(row, `missing benchmark row ${id}`);
    assert.ok(
      row.controlledBassCorr >= base.controlledBassCorr - 0.02,
      `${id} controlled response ${row.controlledBassCorr.toFixed(3)} < baseline ${base.controlledBassCorr.toFixed(3)} - 0.02`
    );
    assert.ok(
      row.staticJitter <= base.staticJitter + 0.01,
      `${id} static jitter ${row.staticJitter.toFixed(4)} > baseline ${base.staticJitter.toFixed(4)} + 0.01`
    );
    assert.equal(row.staticFade, false, `${id} regressed to a permanent fade`);
  }
});
