#!/usr/bin/env node
/*
 * Generates animated WebP previews for every scene in scenes/index.json.
 *
 * It starts a static server and a headless Chromium with --mute-audio, feeds the
 * engine a synthetic MediaStream (no speakers), loads each scene, captures a few
 * canvas frames and asks ffmpeg to build docs/previews/<id>.webp.
 *
 * Usage: node tools/generate-previews.js [--only=id1,id2] [--frames=12]
 */
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { spawn, spawnSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const scenesDir = path.join(root, "scenes");
const previewDir = path.join(root, "docs", "previews");
const port = Number(process.env.NOESIS_PREVIEW_PORT || 8125);
const cdpPort = Number(process.env.NOESIS_PREVIEW_CDP_PORT || 9333);
const chromeBin = process.env.CHROME_BIN || process.env.CHROME_PATH || "chromium";

const args = process.argv.slice(2);
const onlyArg = args.find((a) => a.startsWith("--only="));
const only = onlyArg ? onlyArg.slice("--only=".length).split(",").filter(Boolean) : null;
const framesArg = args.find((a) => a.startsWith("--frames="));
const FRAMES = framesArg ? Math.max(4, Number(framesArg.slice("--frames=".length)) || 8) : 8;
const FRAME_MS = 140;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          resolve(JSON.parse(data));
        } catch (err) {
          reject(err);
        }
      });
    }).on("error", reject);
  });
}

async function waitForServer(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const status = await new Promise((resolve, reject) => {
        http.get(url, (res) => {
          res.resume();
          resolve(res.statusCode);
        }).on("error", reject);
      });
      if (status === 200) return;
    } catch (err) {
      // not ready yet
    }
    await sleep(250);
  }
  throw new Error(`server did not start: ${url}`);
}

async function connectCdp() {
  const deadline = Date.now() + 30000;
  let page = null;
  while (Date.now() < deadline) {
    try {
      const targets = await getJson(`http://127.0.0.1:${cdpPort}/json`);
      page = targets.find((t) => t.type === "page");
      if (page) break;
    } catch (err) {
      // not ready yet
    }
    await sleep(250);
  }
  if (!page) throw new Error("Chromium CDP did not expose a page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    }
  };
  const send = (method, params) =>
    new Promise((resolve) => {
      const messageId = ++id;
      pending.set(messageId, resolve);
      ws.send(JSON.stringify({ id: messageId, method, params }));
    });
  await new Promise((resolve) => (ws.onopen = resolve));
  await send("Page.enable", {});
  await send("Runtime.enable", {});
  await send("Network.enable", {});
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  const evaluate = async (expression) => {
    const response = await send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
      userGesture: true
    });
    if (response.result && response.result.exceptionDetails) {
      throw new Error(JSON.stringify(response.result.exceptionDetails));
    }
    return response.result && response.result.result ? response.result.result.value : undefined;
  };
  return { ws, send, evaluate };
}

async function waitForScenes(evaluate) {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    const count = await evaluate("(window.Noesis && Noesis.state && Noesis.state.scenes) ? Noesis.state.scenes.length : 0");
    if (count > 0) return count;
    await sleep(250);
  }
  throw new Error("scenes did not load");
}

async function setupAudio(evaluate) {
  await evaluate(`(async () => {
    if (window.Noesis && Noesis.state) {
      Noesis.state.autoQuality = false;
      Noesis.state.autoScale = 1;
      Noesis.state.renderScale = 1;
    }
    if (!Noesis.engine.initialized) {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 80;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 2;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.35;
      const gain = ctx.createGain();
      gain.gain.value = 0.5;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      osc.connect(gain);
      const dest = ctx.createMediaStreamDestination();
      gain.connect(dest);
      osc.start();
      lfo.start();
      window.__noesisPreviewAudio = { ctx, osc, lfo };
      await Noesis.engine.initFromStream(dest.stream);
      await Noesis.engine.resume();
      Noesis.engine.start();
    }
    return 'audio-ready';
  })()`);
}

async function captureFrames(evaluate, id, tempDir) {
  for (let frame = 0; frame < FRAMES; frame += 1) {
    const dataUrl = await evaluate(
      "new Promise((resolve) => requestAnimationFrame(() => resolve(Noesis.state.canvas.toDataURL('image/jpeg', 0.82))))"
    );
    const base64 = String(dataUrl).split(",")[1];
    fs.writeFileSync(path.join(tempDir, `${id}-${String(frame).padStart(3, "0")}.jpg`), Buffer.from(base64, "base64"));
    await sleep(FRAME_MS);
  }
}

function buildPreview(tempDir, id, output) {
  const input = path.join(tempDir, `${id}-%03d.jpg`);
  const result = spawnSync("ffmpeg", [
    "-y",
    "-framerate", String(Math.round(1000 / FRAME_MS)),
    "-i", input,
    "-vf", "scale=360:-1:flags=lanczos",
    "-c:v", "libwebp_anim",
    "-lossless", "0",
    "-q:v", "72",
    "-compression_level", "6",
    "-loop", "0",
    "-an",
    output
  ], { stdio: "ignore" });
  if (result.status !== 0) throw new Error(`ffmpeg failed for ${id}`);
}

async function main() {
  if (!fs.existsSync(previewDir)) fs.mkdirSync(previewDir, { recursive: true });
  const index = JSON.parse(fs.readFileSync(path.join(scenesDir, "index.json"), "utf8"));
  const scenes = index.scenes.map((file) => {
    const scene = JSON.parse(fs.readFileSync(path.join(scenesDir, file), "utf8"));
    return scene;
  }).filter((scene) => !only || only.includes(scene.id));

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "noesis-previews-"));
  const server = spawn("python3", ["-m", "http.server", String(port)], {
    cwd: root,
    stdio: "ignore"
  });
  const chrome = spawn(chromeBin, [
    "--headless=new",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--mute-audio",
    "--enable-unsafe-swiftshader",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--autoplay-policy=no-user-gesture-required",
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${path.join(tempDir, "chrome")}`,
    "--noerrdialogs",
    "--no-first-run",
    "--ozone-platform=headless",
    "--window-size=1280,800",
    `http://127.0.0.1:${port}/studio.html`
  ], { stdio: "ignore" });

  let cdp = null;
  try {
    await waitForServer(`http://127.0.0.1:${port}/studio.html`, 15000);
    cdp = await connectCdp();
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });
    await cdp.send("Page.navigate", { url: `http://127.0.0.1:${port}/studio.html?preview=1` });
    await sleep(5000);
    const count = await waitForScenes(cdp.evaluate);
    console.log(`scenes: ${count}, previews: ${scenes.length}`);
    await setupAudio(cdp.evaluate);
    await sleep(800);

    for (let i = 0; i < scenes.length; i += 1) {
      const scene = scenes[i];
      const output = path.join(previewDir, `${scene.id}.webp`);
      try {
        await cdp.evaluate(`(async () => {
          const scene = Noesis.state.scenes.find((s) => s.id === ${JSON.stringify(scene.id)});
          if (scene) await Noesis.loadScene(scene);
          return 'loaded';
        })()`);
        await sleep(1400);
        await captureFrames(cdp.evaluate, scene.id, tempDir);
        buildPreview(tempDir, scene.id, output);
        console.log(`[${i + 1}/${scenes.length}] ${scene.id} -> ${path.relative(root, output)}`);
      } catch (err) {
        console.error(`[${i + 1}/${scenes.length}] ${scene.id} failed: ${err.message}`);
      }
    }
  } finally {
    try {
      if (cdp) {
        await cdp.send("Browser.close", {});
        cdp.ws.close();
      }
    } catch (err) {
      // ignore
    }
    try {
      server.kill("SIGTERM");
    } catch (err) {
      // ignore
    }
    try {
      chrome.kill("SIGTERM");
    } catch (err) {
      // ignore
    }
    try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (err) { /* Chrome may still hold the profile dir. */ }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
