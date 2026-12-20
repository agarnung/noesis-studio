#!/usr/bin/env node
/*
 * Checks which scenes actually react to audio.
 *
 * It starts a headless Chromium with --mute-audio, feeds a synthetic
 * MediaStream (oscillator + LFO, never connected to speakers), freezes Hydra
 * time with speed=0 and compares canvas hashes in silence vs. low/high notes.
 *
 * Usage: node tools/check-reactivity.js [--only=id1,id2]
 */
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");

const root = path.resolve(__dirname, "..");
const scenesDir = path.join(root, "scenes");
const port = Number(process.env.NOESIS_REACT_PORT || 8126);
const cdpPort = Number(process.env.NOESIS_REACT_CDP_PORT || 9334);
const chromeBin = process.env.CHROME_BIN || process.env.CHROME_PATH || "chromium";
const args = process.argv.slice(2);
const onlyArg = args.find((a) => a.startsWith("--only="));
const only = onlyArg ? onlyArg.slice("--only=".length).split(",").filter(Boolean) : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on("error", reject);
  });
}

async function waitForServer(url, timeout) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try {
      const code = await new Promise((resolve, reject) => {
        http.get(url, (res) => { res.resume(); resolve(res.statusCode); }).on("error", reject);
      });
      if (code === 200) return;
    } catch (e) {}
    await sleep(200);
  }
  throw new Error("server timeout");
}

async function connectCdp() {
  const end = Date.now() + 30000;
  let page;
  while (Date.now() < end) {
    try {
      const targets = await getJson(`http://127.0.0.1:${cdpPort}/json`);
      page = targets.find((t) => t.type === "page");
      if (page) break;
    } catch (e) {}
    await sleep(200);
  }
  if (!page) throw new Error("no CDP page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  ws.onmessage = (event) => {
    const m = JSON.parse(event.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params) => new Promise((resolve) => {
    const i = ++id; pending.set(i, resolve);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  await new Promise((r) => (ws.onopen = r));
  await send("Page.enable", {});
  await send("Runtime.enable", {});
  await send("Network.enable", {});
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  const evaluate = async (expression) => {
    const res = await send("Runtime.evaluate", {
      expression, returnByValue: true, awaitPromise: true, userGesture: true
    });
    if (res.result && res.result.exceptionDetails) {
      throw new Error(JSON.stringify(res.result.exceptionDetails));
    }
    return res.result && res.result.result ? res.result.result.value : undefined;
  };
  return { ws, send, evaluate };
}

async function main() {
  const index = JSON.parse(fs.readFileSync(path.join(scenesDir, "index.json"), "utf8"));
  const scenes = index.scenes.map((file) =>
    JSON.parse(fs.readFileSync(path.join(scenesDir, file), "utf8"))
  ).filter((s) => !only || only.includes(s.id));

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "noesis-react-"));
  const server = spawn("python3", ["-m", "http.server", String(port)], { cwd: root, stdio: "ignore" });
  const chrome = spawn(chromeBin, [
    "--headless=new", "--no-sandbox", "--disable-dev-shm-usage", "--mute-audio",
    "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader",
    "--autoplay-policy=no-user-gesture-required",
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${path.join(tempDir, "chrome")}`,
    "--noerrdialogs", "--no-first-run", "--ozone-platform=headless",
    "--window-size=1280,800",
    `http://127.0.0.1:${port}/studio.html`
  ], { stdio: "ignore" });

  let cdp = null;
  try {
    await waitForServer(`http://127.0.0.1:${port}/studio.html`, 15000);
    cdp = await connectCdp();
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1280, height: 800, deviceScaleFactor: 1, mobile: false
    });
    await cdp.send("Page.navigate", { url: `http://127.0.0.1:${port}/studio.html?reactivity=1` });
    await sleep(5000);

    await cdp.evaluate(`(async () => {
      for (let i = 0; i < 40 && !(window.Noesis && Noesis.state && Noesis.state.scenes && Noesis.state.scenes.length); i++) {
        await new Promise((r) => setTimeout(r, 250));
      }
      Noesis.state.autoQuality = false;
      Noesis.state.autoScale = 1;
      Noesis.state.renderScale = 1;
      if (!Noesis.engine.initialized) {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = 110;
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 2;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 0;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        lfo.connect(lfoGain);
        lfoGain.connect(gain.gain);
        osc.connect(gain);
        const dest = ctx.createMediaStreamDestination();
        gain.connect(dest);
        osc.start();
        lfo.start();
        window.__react = {
          ctx, osc, lfo, gain, lfoGain,
          silent() {
            const now = ctx.currentTime;
            gain.gain.cancelScheduledValues(now);
            lfoGain.gain.cancelScheduledValues(now);
            gain.gain.setTargetAtTime(0, now, 0.01);
            lfoGain.gain.setTargetAtTime(0, now, 0.01);
          },
          active(hz) {
            const now = ctx.currentTime;
            osc.frequency.setTargetAtTime(hz || 110, now, 0.01);
            gain.gain.cancelScheduledValues(now);
            lfoGain.gain.cancelScheduledValues(now);
            gain.gain.setTargetAtTime(0.35, now, 0.01);
            lfoGain.gain.setTargetAtTime(0.35, now, 0.01);
          }
        };
        await Noesis.engine.initFromStream(dest.stream);
        await Noesis.engine.resume();
        Noesis.engine.start();
      }
      return 'ready';
    })()`);
    await sleep(600);

    const hashes = async () => {
      const out = [];
      for (let i = 0; i < 2; i++) {
        const hash = await cdp.evaluate(
          "new Promise((resolve) => requestAnimationFrame(() => resolve(Noesis.state.canvas.toDataURL('image/png'))))"
        );
        out.push(String(hash));
        await sleep(250);
      }
      return out;
    };

    const results = [];
    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];
      try {
        await cdp.evaluate(`(async () => {
          const s = Noesis.state.scenes.find((x) => x.id === ${JSON.stringify(scene.id)});
          if (s) await Noesis.loadScene(s);
          window.speed = 0;
          window.rot = 0;
          window.__react.silent();
          return 'loaded';
        })()`);
        await sleep(450);
        const silent = await hashes();
        await cdp.evaluate(`window.__react.active(110); 'low'`);
        await sleep(450);
        const low = await hashes();
        await cdp.evaluate(`window.__react.active(1760); 'high'`);
        await sleep(450);
        const high = await hashes();
        await cdp.evaluate(`window.__react.silent(); 'silent'`);

        const silentSet = new Set(silent);
        const lowMoved = low.some((h) => !silentSet.has(h));
        const highMoved = high.some((h) => !silentSet.has(h));
        const reactive = lowMoved || highMoved;
        results.push({ id: scene.id, reactive, lowMoved, highMoved });
        console.log(`[${i + 1}/${scenes.length}] ${scene.id.padEnd(22)} ${reactive ? "REACTIVE" : "NO RESPONDE"}${lowMoved ? " low" : ""}${highMoved ? " high" : ""}`);
      } catch (err) {
        results.push({ id: scene.id, reactive: false, error: err.message });
        console.log(`[${i + 1}/${scenes.length}] ${scene.id.padEnd(22)} ERROR ${err.message}`);
      }
    }

    const dead = results.filter((r) => !r.reactive);
    console.log(`\n${results.length - dead.length}/${results.length} reactivas`);
    if (dead.length) console.log("Sin respuesta:", dead.map((r) => r.id).join(", "));
  } finally {
    try { if (cdp) { await cdp.send("Browser.close", {}); cdp.ws.close(); } } catch (e) {}
    try { server.kill("SIGTERM"); } catch (e) {}
    try { chrome.kill("SIGTERM"); } catch (e) {}
    try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (err) { /* Chrome may still hold the profile dir. */ }
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
