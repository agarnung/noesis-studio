"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const BASELINE = path.join(__dirname, "fixtures", "backtest-last-window.json");

function load() {
  return JSON.parse(fs.readFileSync(BASELINE, "utf8"));
}

test("Last Window baseline has eight tracks and four presets", () => {
  const baseline = load();
  assert.equal(baseline.meta.files.length, 8);
  assert.equal(baseline.tracks.length, 8);
  ["balanced", "bass", "treble", "voice"].forEach((preset) => {
    assert.ok(baseline.summary[preset], preset);
  });
});

test("Last Window baseline keeps Graves above balanced bass", () => {
  const { summary } = load();
  const balanced = summary.balanced;
  const bass = summary.bass;
  assert.ok(bass.bass.median > balanced.bass.median * 1.1, `bass ${bass.bass.median} vs ${balanced.bass.median}`);
  assert.ok(bass.high.median < balanced.high.median * 1.2, `high ${bass.high.median} vs ${balanced.high.median}`);
  assert.ok(bass.cqtBass.median > balanced.cqtBass.median * 1.1, `cqt ${bass.cqtBass.median} vs ${balanced.cqtBass.median}`);
  assert.ok(bass.kickRate.median > 1, `kick ${bass.kickRate.median}`);
});

test("Last Window baseline keeps Agudos above balanced high", () => {
  const { summary } = load();
  const balanced = summary.balanced;
  const treble = summary.treble;
  assert.ok(treble.high.median > balanced.high.median * 1.5, `high ${treble.high.median} vs ${balanced.high.median}`);
  assert.ok(treble.bass.median < balanced.bass.median * 0.8, `bass ${treble.bass.median} vs ${balanced.bass.median}`);
  assert.ok(treble.cqtHigh.median > balanced.cqtHigh.median * 1.1, `cqt high ${treble.cqtHigh.median} vs ${balanced.cqtHigh.median}`);
});

test("Last Window baseline keeps Voz in mids", () => {
  const { summary } = load();
  const balanced = summary.balanced;
  const voice = summary.voice;
  assert.ok(voice.lowMid.median > balanced.lowMid.median * 1.1, `lowMid ${voice.lowMid.median} vs ${balanced.lowMid.median}`);
  assert.ok(voice.mid.median > balanced.mid.median * 1.1, `mid ${voice.mid.median} vs ${balanced.mid.median}`);
});
