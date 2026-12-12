"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { TempoTracker } = require("../src/dsp/tempo.js");

function runClickTrack(bpm, seconds, fps) {
  const tracker = new TempoTracker({ minBpm: 60, maxBpm: 180 });
  const frames = Math.round(seconds * fps);
  const interval = Math.round((60 / bpm) * fps);
  let result = null;
  let beats = 0;
  for (let frame = 0; frame < frames; frame += 1) {
    const onset = frame % interval === 0 ? 1 : 0;
    result = tracker.update(onset, frame / fps);
    if (result.beat > 0.5) beats += 1;
  }
  return { result, beats };
}

test("tempo tracker estimates a 120 BPM click track", () => {
  const { result, beats } = runClickTrack(120, 10, 60);
  assert.ok(Math.abs(result.bpm - 120) < 3, `bpm ${result.bpm}`);
  assert.ok(result.confidence > 0.5, `confidence ${result.confidence}`);
  assert.ok(beats >= 10, `beats ${beats}`);
});

test("tempo tracker estimates a 90 BPM click track", () => {
  const { result } = runClickTrack(90, 10, 60);
  assert.ok(Math.abs(result.bpm - 90) < 3, `bpm ${result.bpm}`);
  assert.ok(result.confidence > 0.4, `confidence ${result.confidence}`);
});

test("tempo tracker recovers after an audio loop", () => {
  const tracker = new TempoTracker();
  for (let frame = 0; frame < 600; frame += 1) {
    tracker.update(frame % 30 === 0 ? 1 : 0, frame / 60);
  }
  assert.ok(Math.abs(tracker.bpm - 120) < 3);
  // Loop back to 0: the tracker must reset instead of freezing.
  for (let frame = 0; frame < 600; frame += 1) {
    tracker.update(frame % 30 === 0 ? 1 : 0, frame / 60);
  }
  assert.ok(Math.abs(tracker.bpm - 120) < 3, `bpm ${tracker.bpm}`);
  assert.ok(tracker.confidence > 0.5);
});

test("tempo tracker decays in silence", () => {
  const tracker = new TempoTracker();
  for (let frame = 0; frame < 600; frame += 1) {
    tracker.update(frame % 30 === 0 ? 1 : 0, frame / 60);
  }
  for (let frame = 600; frame < 1200; frame += 1) {
    tracker.update(0, frame / 60);
  }
  assert.ok(tracker.bpm < 20, `bpm ${tracker.bpm}`);
  assert.ok(tracker.confidence < 0.1, `confidence ${tracker.confidence}`);
});
