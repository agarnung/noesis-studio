#!/usr/bin/env node
/*
 * Scene ↔ audio sync benchmark (Demucs stems).
 *
 * Plays real audio in headless Chrome (muted) while capturing, for every scene
 * and engine preset, the canvas motion and the ENGINE features in the same
 * animation frame. Compares them with a ground truth extracted from the Demucs
 * bass/drums stems and writes JSON + CSV + a Markdown report.
 *
 * Usage:
 *   npm run benchmark:scenes -- --tracks=one-night --seconds=6 \
 *     --presets=balanced,bass,treble --json=docs/scene-benchmark/results.json
 *
 * Flags:
 *   --tracks=id,id        manifest track ids (default one-night,silent-tears)
 *   --seconds=6           seconds per scene/preset capture
 *   --presets=balanced,bass,treble   preset ids (balanced|punch|sub|bass|treble|brillo)
 *   --scenes=id,id        restrict scenes
 *   --start=20            offset in the source track (seconds)
 *   --no-demucs           never run Demucs; skip tracks whose stems are missing
 *   --json=path --csv=path --md=path
 */
"use strict";

const fs = require("fs");
const path = require("path");
const http = require("http");
const os = require("os");
const { spawn, spawnSync } = require("child_process");

const FFT = require("../src/dsp/fft.js");

const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "docs", "scene-benchmark");
const TEST_ASSETS = path.join(ROOT, "test-assets");
const DEMUCS = process.env.NOESIS_DEMUCS_BIN
  || "/opt/proyectos_personales/productos/basscribe/backend/.venv/bin/demucs";
const MANIFEST = process.env.NOESIS_DEMUCS_MANIFEST
  || "/opt/proyectos_personales/productos/basscribe/assets/benchmark/last-window-demucs/manifest.json";
const SR = 44100;
const FPS = 60;
const HOP = Math.round(SR / FPS);
const FFT_SIZE = 2048;
const PORT = Number(process.env.NOESIS_BENCH_PORT || 8124);
const CDP_PORT = Number(process.env.NOESIS_BENCH_CDP_PORT || 9445);
const PRESET_LABELS = {
  balanced: "Equilibrado",
  punch: "Punch",
  bass: "Graves",
  treble: "Agudos",
  sub: "Subgraves",
  brillo: "Brillo"
};

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const prefix = `--${name}=`;
  const found = args.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
};
const hasFlag = (name) => args.includes(`--${name}`);

const start = Number(getArg("start", 20));
const seconds = Number(getArg("seconds", 6));
const capWidth = Number(getArg("width", 480));
const capHeight = Number(getArg("height", 300));
const capSize = Number(getArg("capture-size", 32));
const trackIds = getArg("tracks", "one-night,silent-tears").split(",").map((s) => s.trim()).filter(Boolean);
const presetIds = getArg("presets", getArg("preset", "balanced,bass,treble")).split(",").map((s) => s.trim()).filter(Boolean);
const sceneIds = getArg("scenes", "").split(",").map((s) => s.trim()).filter(Boolean);
const jsonPath = path.resolve(getArg("json", path.join(OUT_DIR, "results.json")));
const csvPath = path.resolve(getArg("csv", path.join(OUT_DIR, "results.csv")));
const mdPath = path.resolve(getArg("md", path.join(ROOT, "docs", "SCENE-BENCHMARK.md")));
const noDemucs = hasFlag("no-demucs");
const mode = getArg("mode", "both");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function mean(values) { return values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0; }
function median(values) {
  if (!values.length) return 0;
  const s = values.slice().sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) * 0.5;
}
function stddev(values) {
  if (values.length < 2) return 0;
  const m = mean(values);
  return Math.sqrt(values.reduce((s, v) => s + (v - m) ** 2, 0) / values.length);
}
function pearson(a, b) {
  const n = Math.min(a.length, b.length);
  if (n < 4) return 0;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < n; i += 1) { ma += a[i]; mb += b[i]; }
  ma /= n; mb /= n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i += 1) {
    const x = a[i] - ma;
    const y = b[i] - mb;
    num += x * y;
    da += x * x;
    db += y * y;
  }
  return da > 1e-12 && db > 1e-12 ? num / Math.sqrt(da * db) : 0;
}

function dbNorm(db) { return clamp((db + 70) / 60, 0, 1); }
function magToDb(mag) { return 20 * Math.log10(Math.max(1e-8, mag)); }

function bandRms(magnitudes, binHz, lo, hi) {
  const i0 = Math.max(1, Math.floor(lo / binHz));
  const i1 = Math.min(magnitudes.length - 1, Math.ceil(hi / binHz));
  if (i1 < i0) return 0;
  let sum = 0;
  for (let i = i0; i <= i1; i += 1) sum += magnitudes[i] * magnitudes[i];
  return dbNorm(magToDb(Math.sqrt(sum / (i1 - i0 + 1))));
}

function analyzeStem(samples) {
  const frames = [];
  const count = Math.max(0, Math.floor((samples.length - FFT_SIZE) / HOP) + 1);
  const smooth = { bass: 0, low: 0, mid: 0, high: 0, rms: 0 };
  for (let f = 0; f < count; f += 1) {
    const block = samples.subarray(f * HOP, f * HOP + FFT_SIZE);
    const { magnitudes, binHz } = FFT.magnitude(block, SR);
    let sumSq = 0;
    for (let i = 0; i < block.length; i += 1) sumSq += block[i] * block[i];
    const rms = dbNorm(magToDb(Math.sqrt(sumSq / block.length)));
    const raw = {
      bass: bandRms(magnitudes, binHz, 40, 160),
      low: bandRms(magnitudes, binHz, 30, 120),
      mid: bandRms(magnitudes, binHz, 200, 1200),
      high: bandRms(magnitudes, binHz, 2000, 8000),
      rms
    };
    // 3-frame causal smoothing keeps the envelope comparable to the engine.
    Object.keys(smooth).forEach((k) => { smooth[k] = smooth[k] * 0.5 + raw[k] * 0.5; });
    frames.push({ t: f / FPS, bass: smooth.bass, low: smooth.low, mid: smooth.mid, high: smooth.high, rms: smooth.rms });
  }
  return frames;
}

function detectOnsets(frames, key, opts) {
  const o = Object.assign({ minGap: 0.12, floor: 0.02, factor: 1.7 }, opts || {});
  const values = frames.map((f) => f[key]);
  const rises = values.map((v, i) => (i ? Math.max(0, v - values[i - 1]) : 0));
  const onsets = [];
  let last = -Infinity;
  for (let i = 1; i < frames.length; i += 1) {
    const hist = rises.slice(Math.max(0, i - 24), i);
    const med = median(hist);
    const mad = median(hist.map((v) => Math.abs(v - med)));
    const threshold = Math.max(o.floor, med + Math.max(mad, med) * (o.factor - 1));
    if (rises[i] > threshold && frames[i].t - last >= o.minGap) {
      onsets.push(frames[i].t);
      last = frames[i].t;
    }
  }
  return onsets;
}

function decodeF32(file, offset, duration) {
  const result = spawnSync("ffmpeg", [
    "-v", "error", "-ss", String(offset), "-t", String(duration), "-i", file,
    "-f", "f32le", "-ac", "1", "-ar", String(SR), "pipe:1"
  ], { maxBuffer: 512 * 1024 * 1024 });
  if (result.status !== 0) throw new Error(`ffmpeg ${file}: ${String(result.stderr).slice(0, 300)}`);
  const buf = result.stdout;
  return new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4));
}

function copyMix(file, output, offset, duration) {
  const result = spawnSync("ffmpeg", [
    "-y", "-v", "error", "-ss", String(offset), "-t", String(duration),
    "-i", file, "-ac", "1", "-ar", String(SR), output
  ], { stdio: "ignore" });
  if (result.status !== 0) throw new Error(`ffmpeg copy failed: ${file}`);
}

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
    }).on("error", reject);
  });
}

async function serverAlive() {
  try {
    const res = await new Promise((resolve, reject) => {
      const req = http.get(`http://127.0.0.1:${PORT}/studio.html`, (r) => { r.resume(); resolve(r.statusCode); });
      req.on("error", reject);
      req.setTimeout(1500, () => req.destroy(new Error("timeout")));
    });
    return res === 200;
  } catch (err) {
    return false;
  }
}

async function ensureServer() {
  if (await serverAlive()) return null;
  const proc = spawn("python3", ["scripts/static_server.py", String(PORT)], {
    cwd: ROOT, stdio: "ignore", detached: true
  });
  proc.unref();
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    if (await serverAlive()) return proc;
    await sleep(150);
  }
  throw new Error(`No static server on :${PORT}`);
}

function demucsStems(track, dir) {
  fs.mkdirSync(dir, { recursive: true });
  const bass = path.join(dir, "bass.wav");
  const drums = path.join(dir, "drums.wav");
  if (fs.existsSync(bass) && fs.existsSync(drums)) return { bass, drums };
  if (noDemucs) return null;
  const out = path.join(dir, "out");
  console.log(`  demucs ${track.id}…`);
  const result = spawnSync(DEMUCS, [
    "-n", "htdemucs", "-o", out, track.audio
  ], { stdio: "inherit", maxBuffer: 64 * 1024 * 1024 });
  if (result.status !== 0) return null;
  const base = path.basename(track.audio).replace(/\.[^.]+$/, "");
  const stemDir = path.join(out, "htdemucs", base);
  if (!fs.existsSync(path.join(stemDir, "bass.wav"))) return null;
  return { bass: path.join(stemDir, "bass.wav"), drums: path.join(stemDir, "drums.wav") };
}

function resolveStems(track) {
  const manifestDir = path.dirname(MANIFEST);
  const bass = path.resolve(manifestDir, track.bass);
  const drums = path.join(path.dirname(bass), "drums.wav");
  if (fs.existsSync(bass) && fs.existsSync(drums)) return { bass, drums };
  return demucsStems(track, path.join(TEST_ASSETS, "demucs", track.id));
}

async function connectCdp() {
  const deadline = Date.now() + 30000;
  let page = null;
  while (Date.now() < deadline) {
    try {
      const targets = await getJson(`http://127.0.0.1:${CDP_PORT}/json`);
      page = targets.find((t) => t.type === "page" && t.url.includes("studio.html"));
      if (page) break;
    } catch (err) { /* retry */ }
    await sleep(200);
  }
  if (!page) throw new Error("CDP page timeout");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  };
  const send = (method, params) => new Promise((resolve) => {
    const mid = ++id;
    pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  await new Promise((resolve) => (ws.onopen = resolve));
  await send("Page.enable", {});
  await send("Runtime.enable", {});
  await send("Network.enable", {});
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  const evaluate = async (expression) => {
    const res = await send("Runtime.evaluate", {
      expression, returnByValue: true, awaitPromise: true, userGesture: true
    });
    const r = res.result || {};
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500));
    return r.result ? r.result.value : undefined;
  };
  return { ws, send, evaluate };
}

function resample(frames, key, duration) {
  const n = Math.max(1, Math.round(duration * FPS));
  const out = new Float32Array(n);
  if (!frames.length) return out;
  let cursor = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / FPS;
    while (cursor < frames.length - 2 && frames[cursor + 1].t < t) cursor += 1;
    const a = frames[cursor];
    const b = frames[Math.min(frames.length - 1, cursor + 1)];
    const span = Math.max(1e-6, b.t - a.t);
    const k = clamp((t - a.t) / span, 0, 1);
    out[i] = (a[key] || 0) * (1 - k) + (b[key] || 0) * k;
  }
  return out;
}

function onsetActivitySignal(frames, onsets) {
  const out = new Float32Array(frames.length);
  onsets.forEach((t) => {
    let value = 1;
    for (let i = Math.round(t * FPS); i < out.length; i += 1) {
      out[i] += value;
      value *= 0.86;
    }
  });
  let peak = 0;
  for (let i = 0; i < out.length; i += 1) if (out[i] > peak) peak = out[i];
  if (peak > 1e-9) for (let i = 0; i < out.length; i += 1) out[i] /= peak;
  return out;
}

function bassActivitySignal(frames, onsets) {
  const env = frames.map((f) => f.bass);
  const imp = onsetActivitySignal(frames, onsets);
  const out = new Float32Array(env.length);
  for (let i = 0; i < env.length; i += 1) out[i] = env[i] * 0.65 + imp[i] * 0.35;
  return out;
}

function bestLag(motion, truth, maxLagSamples) {
  const n = Math.min(motion.length, truth.length);
  let best = { corr: -1, lagMs: 0, samples: 0 };
  for (let lag = 0; lag <= maxLagSamples; lag += 1) {
    const corr = pearson(motion.slice(lag, n), truth.slice(0, n - lag));
    if (corr > best.corr) best = { corr, lagMs: (lag / FPS) * 1000, samples: lag };
  }
  return best;
}

function coverage(motion, onsets) {
  if (!onsets.length) return { coverage: 0, onsets: 0 };
  const m = mean(motion);
  const s = stddev(motion);
  const threshold = m + s * 0.35;
  let hits = 0;
  onsets.forEach((t) => {
    const i0 = Math.max(0, Math.round(t * FPS));
    const i1 = Math.min(motion.length - 1, Math.round((t + 0.35) * FPS));
    for (let i = i0; i <= i1; i += 1) {
      if (motion[i] > threshold) { hits += 1; break; }
    }
  });
  return { coverage: hits / onsets.length, onsets: onsets.length, threshold };
}

function jitterStats(motion) {
  let sum = 0;
  for (let i = 2; i < motion.length; i += 1) sum += Math.abs(motion[i] - 2 * motion[i - 1] + motion[i - 2]);
  const absolute = sum / Math.max(1, motion.length - 2);
  const m = mean(motion);
  return { absolute, normalized: absolute / (m + 0.02) };
}

function luminanceStats(lum) {
  const black = lum.filter((v) => v < 4).length / Math.max(1, lum.length);
  const white = lum.filter((v) => v > 251).length / Math.max(1, lum.length);
  const tailLen = Math.min(Math.round(FPS * 1.2), lum.length);
  const tail = lum.slice(-tailLen);
  const tailMean = mean(tail);
  const earlier = lum.slice(0, Math.max(1, lum.length - tailLen));
  const earlierMax = earlier.reduce((s, v) => Math.max(s, v), 0);
  return {
    black,
    white,
    fadeToBlack: tailMean < 4 && earlierMax > 18,
    tailMean,
    earlierMax
  };
}

function fmt(v, digits) { return Number(v).toFixed(digits == null ? 2 : digits); }

function writeCsv(file, rows) {
  const cols = [
    "track", "scene", "title", "folder", "preset",
    "bassCorr", "bassLagMs", "bassCoverage", "bassOnsets",
    "highCorr", "highCoverage", "midCorr", "drumCoverage",
    "jitter", "jitterNorm", "blackFrac", "whiteFrac", "fadeToBlack",
    "meanLum", "meanMotion", "engineBassCorr", "engineBassLagMs",
    "engineHighCorr", "engineMeanBass", "bassStep", "onsetStep", "highStep", "staticJitter",
    "staticLum", "staticTail", "staticFade", "controlledBassCorr", "frames", "duration"
  ];
  const lines = [cols.join(",")];
  rows.forEach((r) => {
    lines.push(cols.map((c) => {
      const v = r[c];
      if (typeof v === "number") return Number.isFinite(v) ? String(Number(v.toFixed(5))) : "0";
      if (typeof v === "boolean") return v ? "1" : "0";
      const s = String(v == null ? "" : v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(","));
  });
  fs.writeFileSync(file, `${lines.join("\n")}\n`);
}

function summarise(rows, presetIds2, scenes) {
  const byPreset = {};
  presetIds2.forEach((preset) => {
    const list = rows.filter((r) => r.preset === preset);
    const positive = list.filter((r) => r.controlledBassCorr >= 0.01).length;
    const realPositive = list.filter((r) => r.bassCorr >= 0.15).length;
    byPreset[preset] = {
      scenes: list.length,
      bassCorrMean: mean(list.map((r) => r.bassCorr)),
      bassCorrMedian: median(list.map((r) => r.bassCorr)),
      positiveFrac: list.length ? positive / list.length : 0,
      realPositiveFrac: list.length ? realPositive / list.length : 0,
      bassCoverageMean: mean(list.map((r) => r.bassCoverage)),
      highCorrMean: mean(list.map((r) => r.highCorr)),
      highCoverageMean: mean(list.map((r) => r.highCoverage)),
      midCorrMean: mean(list.map((r) => r.midCorr)),
      jitterMean: mean(list.map((r) => r.jitter)),
      jitterNormMean: mean(list.map((r) => r.jitterNorm)),
      blackFracMean: mean(list.map((r) => r.blackFrac)),
      fadeCount: list.filter((r) => r.fadeToBlack).length,
      lagMean: mean(list.filter((r) => r.bassCorr > 0.1).map((r) => r.bassLagMs)),
      engineBassCorrMean: mean(list.map((r) => r.engineBassCorr)),
      engineBassEnvCorrMean: mean(list.map((r) => r.engineBassEnvCorr)),
      bassStepMean: mean(list.map((r) => r.bassStep)),
      onsetStepMean: mean(list.map((r) => r.onsetStep)),
      highStepMean: mean(list.map((r) => r.highStep)),
      staticJitterMean: mean(list.map((r) => r.staticJitter)),
      staticFadeCount: list.filter((r) => r.staticFade).length,
      controlledPositiveFrac: list.length ? positive / list.length : 0
    };
  });
  const sceneScores = scenes.map((scene) => {
    const list = rows.filter((r) => r.scene === scene.id);
    return {
      id: scene.id,
      title: scene.title,
      folder: scene.folder || "",
      bassCorr: mean(list.map((r) => r.bassCorr)),
      controlled: mean(list.map((r) => r.controlledBassCorr)),
      jitter: mean(list.map((r) => r.staticJitter)),
      fade: list.some((r) => r.staticFade),
      black: mean(list.map((r) => r.blackFrac)),
      coverage: mean(list.map((r) => r.bassCoverage))
    };
  });
  const worst = sceneScores.slice().sort((a, b) => a.controlled - b.controlled).slice(0, 8);
  const best = sceneScores.slice().sort((a, b) => b.controlled - a.controlled).slice(0, 8);
  return { byPreset, worst, best, sceneScores };
}

function buildMarkdown(report) {
  const s = report.summary;
  const lines = [];
  lines.push("# Scene ↔ audio sync benchmark");
  lines.push("");
  lines.push(`Generated: ${report.meta.generatedAt}`);
  lines.push("");
  lines.push(`Tracks: ${report.meta.tracks.join(", ")} · ${report.meta.seconds}s each · offset ${report.meta.start}s · presets: ${report.meta.presets.join(", ")} · scenes: ${report.meta.scenes}.`);
  lines.push("");
  lines.push("## How it works");
  lines.push("");
  lines.push("1. Demucs (htdemucs) separates `bass.wav` / `drums.wav` (or reuses the Last Window manifest).");
  lines.push("2. `ffmpeg` decodes the same window of mix, bass and drums to mono f32 @ 44.1 kHz.");
  lines.push("3. Ground truth is computed at 60 Hz: RMS and 40–160 Hz bass envelope, 30–120 Hz kick onsets, 200–1200 Hz snare/mid, 2–8 kHz high envelope and bass/drum onsets.");
  lines.push("4. Headless Chrome (`--mute-audio`) plays the real mix while every scene is loaded; each `requestAnimationFrame` records the 48×48 canvas luminance/motion and the live `ENGINE` features in the same instant.");
  lines.push("5. Motion and engine envelopes are resampled at 60 Hz and cross-correlated with the stem ground truth for lags 0–500 ms; coverage, jitter and fade-to-black are measured per scene and preset.");
  lines.push("");
  lines.push("## Summary by preset");
  lines.push("");
  lines.push("| Preset | Controlled bass | Real bass corr | Bass coverage | High corr | High coverage | Static jitter | Static fades | Latency |");
  lines.push("| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
  report.meta.presets.forEach((preset) => {
    const p = s.byPreset[preset];
    lines.push(`| ${PRESET_LABELS[preset] || preset} | ${(p.controlledPositiveFrac * 100).toFixed(1)}% | ${fmt(p.bassCorrMean)} | ${(p.bassCoverageMean * 100).toFixed(1)}% | ${fmt(p.highCorrMean)} | ${(p.highCoverageMean * 100).toFixed(1)}% | ${fmt(p.staticJitterMean, 4)} | ${p.staticFadeCount} | ${fmt(p.lagMean, 0)} ms |`);
  });
  lines.push("");
  lines.push("## Worst scenes (mean bass correlation across presets)");
  lines.push("");
  lines.push("| Scene | Folder | Controlled | Real corr | Coverage | Static jitter | Black | Fade |");
  lines.push("| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |");
  s.worst.forEach((r) => {
    lines.push(`| ${r.title} (${r.id}) | ${r.folder} | ${(r.controlled * 100).toFixed(1)}% | ${fmt(r.bassCorr)} | ${(r.coverage * 100).toFixed(0)}% | ${fmt(r.jitter, 4)} | ${(r.black * 100).toFixed(0)}% | ${r.fade ? "yes" : "no"} |`);
  });
  lines.push("");
  lines.push("## Best scenes");
  lines.push("");
  lines.push("| Scene | Folder | Controlled | Real corr | Coverage |");
  lines.push("| --- | --- | ---: | ---: | ---: |");
  s.best.forEach((r) => {
    lines.push(`| ${r.title} (${r.id}) | ${r.folder} | ${(r.controlled * 100).toFixed(1)}% | ${fmt(r.bassCorr)} | ${(r.coverage * 100).toFixed(0)}% |`);
  });
  lines.push("");
  lines.push("## Per-scene detail");
  lines.push("");
  report.meta.presets.forEach((preset) => {
    lines.push(`### ${PRESET_LABELS[preset] || preset}`);
    lines.push("");
    lines.push("| Scene | Track | Controlled | Real corr | Lag | Coverage | High corr | Static jitter | Black | Fade |");
    lines.push("| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |");
    report.rows.filter((r) => r.preset === preset).forEach((r) => {
      lines.push(`| ${r.scene} | ${r.track} | ${(r.controlledBassCorr * 100).toFixed(1)}% | ${fmt(r.bassCorr)} | ${fmt(r.bassLagMs, 0)} ms | ${(r.bassCoverage * 100).toFixed(0)}% | ${fmt(r.highCorr)} | ${fmt(r.staticJitter, 4)} | ${(r.blackFrac * 100).toFixed(0)}% | ${r.fadeToBlack ? "yes" : "no"} |`);
    });
    lines.push("");
  });
  lines.push("## Limitations");
  lines.push("");
  lines.push("- Correlation is measured on frame-to-frame motion, not on human perception; slow scenes can score lower even when they are intentionally calm.");
  lines.push("- The mix is analysed by the engine while stems are used only as ground truth; Demucs bleed and mastering differences can lower the ceiling.");
  lines.push("- Headless SwiftShader rendering can differ from a GPU browser, and canvas readback is sampled at the animation rate.");
  lines.push("- The benchmark is deterministic for a fixed Chrome/audio build, but absolute correlations are not portable across machines.");
  lines.push("");
  return `${lines.join("\n")}\n`;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(TEST_ASSETS, { recursive: true });
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  const tracks = manifest.tracks.filter((t) => trackIds.includes(t.id));
  if (!tracks.length) throw new Error(`No tracks matched: ${trackIds.join(",")}`);

  const allScenes = JSON.parse(fs.readFileSync(path.join(ROOT, "scenes", "index.json"), "utf8")).scenes
    .map((file) => JSON.parse(fs.readFileSync(path.join(ROOT, "scenes", file), "utf8")));
  const scenes = allScenes.filter((s) => !sceneIds.length || sceneIds.includes(s.id));
  if (!scenes.length) throw new Error(`No scenes matched: ${sceneIds.join(",")}`);

  const server = await ensureServer();
  const chromeBin = process.env.CHROME_BIN
    || process.env.CHROME_PATH
    || (spawnSync("which", ["google-chrome"]).status === 0 ? "google-chrome" : "chromium");
  const chrome = spawn(chromeBin, [
    "--headless=new", "--no-sandbox", "--disable-dev-shm-usage", "--mute-audio",
    "--autoplay-policy=no-user-gesture-required", "--enable-unsafe-swiftshader",
    "--use-gl=angle", "--use-angle=swiftshader",
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${path.join(os.tmpdir(), `noesis-scene-bench-${process.pid}`)}`,
    "--window-size=1280,800",
    `http://127.0.0.1:${PORT}/studio.html`
  ], { stdio: "ignore" });

  let cdp = null;
  const report = {
    meta: {
      generatedAt: new Date().toISOString(),
      start,
      seconds,
      tracks: tracks.map((t) => t.id),
      presets: presetIds,
      scenes: scenes.length,
      chrome: chromeBin,
      demucs: noDemucs ? "disabled" : DEMUCS
    },
    rows: []
  };

  try {
    cdp = await connectCdp();
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1280, height: 800, deviceScaleFactor: 1, mobile: false
    });
    const deadline = Date.now() + 30000;
    let ready = false;
    while (Date.now() < deadline) {
      ready = await cdp.evaluate("!!(window.Noesis && Noesis.scenes && Noesis.scenes.length && Noesis.state && Noesis.state.canvas)");
      if (ready) break;
      await sleep(250);
    }
    if (!ready) throw new Error("Noesis did not boot");
    await cdp.evaluate(`(()=>{
      Noesis.state.benchmark = true;
      Noesis.state.autoQuality = false;
      Noesis.state.autoScale = 1;
      Noesis.state.renderScale = 1;
      Noesis.state.userAudio = true;
      Noesis.state.audioError = false;
      if(Noesis.state.hydra && Noesis.state.hydra.setResolution) Noesis.state.hydra.setResolution(${capWidth}, ${capHeight});
      return true;
    })()`);

    for (const track of tracks) {
      const stems = resolveStems(track);
      if (!stems) {
        console.warn(`[skip] no stems for ${track.id} (use without --no-demucs to separate)`);
        continue;
      }
      console.log(`track ${track.id}`);
      const bassSamples = decodeF32(stems.bass, start, seconds);
      const drumSamples = decodeF32(stems.drums, start, seconds);
      const mixSamples = decodeF32(track.audio, start, seconds);
      const truth = {
        bass: analyzeStem(bassSamples),
        drums: analyzeStem(drumSamples),
        mix: analyzeStem(mixSamples)
      };
      const duration = Math.min(seconds, mixSamples.length / SR);
      const bassOnsets = detectOnsets(truth.bass, "bass");
      const kickOnsets = detectOnsets(truth.drums, "low");
      const snareOnsets = detectOnsets(truth.drums, "mid");
      const mixPath = path.join(TEST_ASSETS, `scene-bench-${track.id}.wav`);
      copyMix(track.audio, mixPath, start, duration);
      const audioUrl = `./test-assets/${path.basename(mixPath)}`;

      await cdp.evaluate(`(async()=>{
        const a=Noesis.state.audioEl;
        const e=Noesis.state.engine;
        a.src=${JSON.stringify(audioUrl)};
        Noesis.state.audioSrc=${JSON.stringify(audioUrl)};
        Noesis.state.userAudio=true;
        await new Promise((resolve)=>{ if(a.readyState>=1) resolve(); else a.addEventListener('loadedmetadata',resolve,{once:true}); });
        if(!e.initialized || e.mode!=='file') await e.initFromElement(a);
        await e.resume();
        e.start();
        Noesis.state.mode='file';
        return true;
      })()`);

      for (const scene of scenes) {
        const sceneError = await cdp.evaluate(`(async()=>{
          const scene=Noesis.scenes.find((s)=>s.id===${JSON.stringify(scene.id)});
          await Noesis.loadScene(scene);
          return Noesis.runtime.lastError ? String(Noesis.runtime.lastError.message || Noesis.runtime.lastError) : "";
        })()`);
        if (sceneError) console.warn(`  scene error ${scene.id}: ${sceneError}`);
        for (const preset of presetIds) {
          const label = PRESET_LABELS[preset];
          const applied = await cdp.evaluate(`(()=>{
            const button=[...document.querySelectorAll('.preset-btn')].find((b)=>b.dataset.preset===${JSON.stringify(preset)});
            if(!button) return false;
            button.click();
            return true;
          })()`);
          if (!applied) throw new Error(`Unknown preset ${preset}`);
          await cdp.evaluate(`(()=>{
            Noesis.state.engine.resetAnalysis();
            return true;
          })()`);
          const data = await cdp.evaluate(`(async()=>{
            const audio=Noesis.state.audioEl;
            const engine=Noesis.state.engine;
            const frames=[];
            audio.currentTime=0;
            await audio.play();
            await engine.resume();
            engine.start();
            const t0=performance.now();
            const canvas=Noesis.state.canvas;
            const small=document.createElement('canvas');
            small.width=${capSize}; small.height=${capSize};
            const ctx=small.getContext('2d',{willReadFrequently:true});
            let prev=null;
            while(performance.now()-t0 < ${duration * 1000}) {
              await new Promise((r)=>requestAnimationFrame(r));
              Noesis.state.hydra.tick(1000/60);
              await new Promise((r)=>requestAnimationFrame(r));
              ctx.drawImage(canvas,0,0,${capSize},${capSize});
              const d=ctx.getImageData(0,0,${capSize},${capSize}).data;
              let lumSum=0; let diffSum=0;
              const cur=new Float32Array(${capSize}*${capSize});
              for(let i=0;i<d.length;i+=4){
                const l=(d[i]+d[i+1]+d[i+2])/3;
                cur[i/4]=l; lumSum+=l;
                if(prev) diffSum+=Math.abs(l-prev[i/4]);
              }
              const E=window.ENGINE||{};
              const b=E.bands||{};
              const rb=E.rawBands||{};
              const o=E.onset||{};
              frames.push({
                t:audio.currentTime,
                lum:lumSum/(${capSize}*${capSize}),
                motion:prev?diffSum/(${capSize}*${capSize}):0,
                bass:b.bass||0, sub:b.sub||0, mid:b.mid||0, high:b.high||0,
                rawBass:rb.bass||0, rawHigh:rb.high||0,
                rms:E.rmsNorm||0, tone:E.tone||0, beat:E.beat||0,
                kick:o.kick||0, onset:o.value||0, voice:o.voice||0
              });
              prev=cur;
            }
            return frames;
          })()`);
          if (!Array.isArray(data) || data.length < 8) {
            throw new Error(`No frames for ${track.id}/${scene.id}/${preset}`);
          }
          const motion = resample(data, "motion", duration);
          const engineBass = resample(data, "bass", duration);
          const engineHigh = resample(data, "high", duration);
          const truthBass = truth.bass.slice(0, motion.length).map((f) => f.bass);
          const truthHigh = truth.mix.slice(0, motion.length).map((f) => f.high);
          const truthMid = truth.mix.slice(0, motion.length).map((f) => f.mid);
          const bassActivity = bassActivitySignal(truth.bass, bassOnsets);
          const highActivity = onsetActivitySignal(truth.mix, detectOnsets(truth.mix, "high"));
          const maxLag = Math.round(0.5 * FPS);
          const bassEnvLag = bestLag(motion, truthBass, maxLag);
          const bassOnsetLag = bestLag(motion, bassActivity, maxLag);
          const bassLag = bassOnsetLag.corr > bassEnvLag.corr ? bassOnsetLag : bassEnvLag;
          const highLag = bestLag(motion, highActivity, maxLag);
          const midLag = bestLag(motion, truthMid, maxLag);
          const engineBassLag = bestLag(engineBass, bassActivity, maxLag);
          const engineBassEnvLag = bestLag(engineBass, truthBass, maxLag);
          const engineHighLag = bestLag(engineHigh, highActivity, maxLag);
          const covBass = coverage(motion, bassOnsets);
          const covDrums = coverage(motion, kickOnsets);
          const covHigh = coverage(motion, detectOnsets(truth.mix, "high"));
          const jit = jitterStats(motion);
          const lumStats = luminanceStats(data.map((f) => f.lum));
          const row = {
            track: track.id,
            scene: scene.id,
            title: scene.title || scene.id,
            folder: scene.folder || "",
            preset,
            sceneError: sceneError || "",
            bassCorr: bassLag.corr,
            bassEnvCorr: bassEnvLag.corr,
            bassOnsetCorr: bassOnsetLag.corr,
            bassLagMs: bassLag.lagMs,
            bassCoverage: covBass.coverage,
            bassOnsets: bassOnsets.length,
            highCorr: highLag.corr,
            highCoverage: covHigh.coverage,
            midCorr: midLag.corr,
            drumCoverage: covDrums.coverage,
            jitter: jit.absolute,
            jitterNorm: jit.normalized,
            blackFrac: lumStats.black,
            whiteFrac: lumStats.white,
            fadeToBlack: lumStats.fadeToBlack,
            meanLum: mean(data.map((f) => f.lum)),
            meanMotion: mean(Array.from(motion)),
            motionStd: stddev(Array.from(motion)),
            bassStd: stddev(truthBass),
            engineBassStd: stddev(Array.from(engineBass)),
            engineBassMin: Math.min(...engineBass),
            engineBassMax: Math.max(...engineBass),
            engineBassCorr: engineBassLag.corr,
            engineBassEnvCorr: engineBassEnvLag.corr,
            engineBassLagMs: engineBassLag.lagMs,
            engineHighCorr: engineHighLag.corr,
            engineMeanBass: mean(Array.from(engineBass)),
            frames: data.length,
            duration
          };
          if (mode !== "real") {
            const controlled = await cdp.evaluate(`(async()=>{
              const h=Noesis.state.hydra;
              const code=Noesis.runtime.code;
              const a=Noesis.state.audioEl;
              a.currentTime=0; if(a.paused) a.play();
              const canvas=Noesis.state.canvas;
              const small=document.createElement('canvas'); small.width=32; small.height=32;
              const ctx=small.getContext('2d',{willReadFrequently:true});
              const grab=async()=>{
                h.tick(1000/60);
                await new Promise(r=>requestAnimationFrame(r));
                ctx.drawImage(canvas,0,0,32,32);
                const d=ctx.getImageData(0,0,32,32).data;
                const a=new Float32Array(1024);
                for(let i=0;i<d.length;i+=4) a[i/4]=(d[i]+d[i+1]+d[i+2])/3;
                return a;
              };
              const reset=()=>{ hush(); Noesis.runtime.apply(code); h.synth.speed=0; Noesis.state.engine.stop(); };
              const set=(bass,sub,mid,high,kick)=>{
                const bands={sub,bass,lowMid:mid,mid,highMid:high,high,air:high};
                ENGINE.bands=bands; ENGINE.rawBands=bands; ENGINE.rmsNorm=bass;
                ENGINE.onset={value:kick,kick,flux:kick,snare:0,hat:0,voice:0,activity:kick};
                ENGINE.smoothOnset=kick; ENGINE.smoothKick=kick;
                ENGINE.smooth={bands,level:bass,tone:0.5,onset:kick,kick};
                ENGINE.val=bass; ENGINE.tone=0.5;
                const imp=window.impulse||(window.impulse={});
                imp.value=kick; imp.kick={value:kick}; imp.infra={value:kick}; imp.bajo={value:bass}; imp.sub={value:sub};
                imp.cuerpo={value:mid}; imp.medio={value:mid}; imp.agudo={value:high};
                const bs=window.BASS_STATE||(window.BASS_STATE={}); bs.amp=bass; bs.rawAmp=bass;
              };
              const diff=(a,b)=>{let sum=0;for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i]);return sum/a.length;};
              const lum=(a)=>{let sum=0;for(let i=0;i<a.length;i++)sum+=a[i];return sum/a.length;};
              reset(); set(0.3,0.3,0.3,0.2,0); const base=await grab();
              reset(); set(0.9,0.9,0.3,0.2,0); const bass=await grab();
              reset(); set(0.3,0.3,0.3,0.2,1); const onset=await grab();
              reset(); set(0.3,0.3,0.3,0.9,0); const high=await grab();
              reset(); set(0.3,0.3,0.3,0.2,0);
              const frames=[];
              await grab();
              for(let i=0;i<30;i++){ frames.push(await grab()); }
              let jitter=0; for(let i=1;i<frames.length;i++) jitter+=diff(frames[i-1],frames[i]);
              const tail=frames.slice(-12);
              return {
                bassStep: diff(base,bass)/255,
                onsetStep: diff(base,onset)/255,
                highStep: diff(base,high)/255,
                staticJitter: jitter/Math.max(1,frames.length-1)/255,
                staticLum: lum(base),
                staticTail: lum(tail.reduce((a,b)=>a.map((v,i)=>v+b[i]),new Float32Array(1024)).map(v=>v/tail.length)),
                staticMax: frames.reduce((m,f)=>{let x=0;for(const v of f)if(v>x)x=v;return Math.max(m,x);},0)
              };
            })()`);
            row.bassStep = controlled.bassStep;
            row.onsetStep = controlled.onsetStep;
            row.highStep = controlled.highStep;
            row.staticJitter = controlled.staticJitter;
            row.staticLum = controlled.staticLum;
            row.staticTail = controlled.staticTail;
            row.staticFade = controlled.staticTail < 4 && controlled.staticLum > 18;
            row.controlledBassCorr = Math.max(controlled.bassStep, controlled.onsetStep);
          } else {
            row.bassStep = 0;
            row.onsetStep = 0;
            row.highStep = 0;
            row.staticJitter = row.jitter;
            row.staticLum = row.meanLum;
            row.staticTail = row.meanLum;
            row.staticFade = row.fadeToBlack;
            row.controlledBassCorr = row.bassCorr;
          }
          report.rows.push(row);
          console.log(
            `${track.id} ${preset} ${scene.id} ` +
            `bass=${fmt(row.bassCorr)}@${fmt(row.bassLagMs, 0)}ms ` +
            `cov=${(row.bassCoverage * 100).toFixed(0)}% ` +
            `high=${fmt(row.highCorr)} jit=${fmt(row.jitterNorm, 3)} ` +
            `black=${(row.blackFrac * 100).toFixed(0)}% fade=${row.fadeToBlack} ` +
            `engine=${fmt(row.engineBassCorr)} ` +
            `step=${fmt(row.bassStep, 3)} onsetStep=${fmt(row.onsetStep, 3)} ` +
            `sJit=${fmt(row.staticJitter, 3)}`
          );
        }
      }
    }

    report.summary = summarise(report.rows, presetIds, scenes);
    report.meta.durationMs = Date.now() - Date.parse(report.meta.generatedAt);
    fs.writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`);
    writeCsv(csvPath, report.rows);
    fs.writeFileSync(mdPath, buildMarkdown(report));
    console.log(`JSON: ${jsonPath}`);
    console.log(`CSV:  ${csvPath}`);
    console.log(`MD:   ${mdPath}`);

    await cdp.send("Browser.close", {});
    cdp.ws.close();
  } finally {
    try { chrome.kill("SIGTERM"); } catch (err) { /* already gone */ }
    if (server) { try { process.kill(-server.pid, "SIGTERM"); } catch (err) { /* ignore */ } }
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
