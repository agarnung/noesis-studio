#!/usr/bin/env node
/*
 * Captures promotional stills, a GIF and a short silent MP4 from the real Studio.
 *
 * It starts a static server and a headless Chrome, feeds the engine a synthetic
 * MediaStream (oscillator + LFO, never connected to speakers), loads a few scenes
 * and captures the canvas in requestAnimationFrame. Then ffmpeg builds the GIF and
 * the MP4. Everything is written to docs/promo/.
 *
 * Usage:
 *   node tools/capture-promo.js
 *   node tools/capture-promo.js --scenes=noesis,sinestesia,zozobra
 *   node tools/capture-promo.js --frames=72 --frame-ms=80
 */
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { spawn, spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "docs", "promo");
const PORT = Number(process.env.NOESIS_PROMO_PORT || 8139);
const CDP_PORT = Number(process.env.NOESIS_PROMO_CDP_PORT || 9469);
const CHROME = process.env.CHROME_PATH
  || process.env.CHROME_BIN
  || (fs.existsSync("/usr/bin/google-chrome") ? "/usr/bin/google-chrome" : "chromium");

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const prefix = `--${name}=`;
  const found = args.find((arg) => arg.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
};
const sceneIds = getArg("scenes", "noesis,sinestesia,zozobra")
  .split(",").map((id) => id.trim()).filter(Boolean);
const FRAMES = Math.max(12, Number(getArg("frames", 72)) || 72);
const FRAME_MS = Math.max(33, Number(getArg("frame-ms", 80)) || 80);
const FPS = 1000 / FRAME_MS;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let body = "";
      res.on("data", (chunk) => { body += chunk; });
      res.on("end", () => {
        try { resolve(JSON.parse(body)); } catch (err) { reject(err); }
      });
    }).on("error", reject);
  });
}

function waitForServer(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const tick = () => {
      http.get(url, (res) => {
        res.resume();
        if (res.statusCode === 200) return resolve();
        retry();
      }).on("error", retry);
    };
    const retry = () => {
      if (Date.now() > deadline) return reject(new Error(`server timeout: ${url}`));
      setTimeout(tick, 250);
    };
    tick();
  });
}

async function connect() {
  const deadline = Date.now() + 30000;
  let page = null;
  while (Date.now() < deadline) {
    try {
      const targets = await getJson(`http://127.0.0.1:${CDP_PORT}/json`);
      page = targets.find((target) => target.type === "page");
      if (page) break;
    } catch (err) {
      // Chrome is still starting.
    }
    await sleep(200);
  }
  if (!page) throw new Error("Chrome DevTools endpoint did not start");

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let seq = 0;
  const pending = new Map();
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    }
  };
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  const send = (method, params) => new Promise((resolve) => {
    const id = ++seq;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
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
    return response.result && response.result.result
      ? response.result.result.value
      : undefined;
  };
  await send("Page.enable");
  await send("Runtime.enable");
  return { ws, send, evaluate };
}

async function waitForScenes(evaluate) {
  const deadline = Date.now() + 25000;
  while (Date.now() < deadline) {
    const count = await evaluate(
      "(window.Noesis && Noesis.state && Noesis.state.scenes) ? Noesis.state.scenes.length : 0"
    );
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
      window.__noesisPromoAudio = { ctx, osc, lfo };
      await Noesis.engine.initFromStream(dest.stream);
      await Noesis.engine.resume();
      Noesis.engine.start();
    }
    return 'audio-ready';
  })()`);
}

async function loadScene(evaluate, id) {
  await evaluate(`(async () => {
    const scene = Noesis.state.scenes.find((s) => s.id === ${JSON.stringify(id)});
    if (!scene) throw new Error('scene not found: ${id}');
    await Noesis.loadScene(scene);
    if (Noesis.runtime.lastError) throw Noesis.runtime.lastError;
    return true;
  })()`);
  await sleep(1400);
}

async function captureFrames(evaluate, id, tempDir) {
  for (let frame = 0; frame < FRAMES; frame += 1) {
    const dataUrl = await evaluate(
      "new Promise((resolve) => requestAnimationFrame(() => resolve(Noesis.state.canvas.toDataURL('image/jpeg', 0.86))))"
    );
    const base64 = String(dataUrl).split(",")[1];
    const file = path.join(tempDir, `${id}-${String(frame).padStart(3, "0")}.jpg`);
    fs.writeFileSync(file, Buffer.from(base64, "base64"));
    await sleep(FRAME_MS);
  }
}

function runFfmpeg(argsList, label) {
  const result = spawnSync("ffmpeg", ["-y", ...argsList], { stdio: "ignore" });
  if (result.status !== 0) throw new Error(`ffmpeg failed: ${label}`);
}

function buildGif(tempDir, id, output) {
  const input = path.join(tempDir, `${id}-%03d.jpg`);
  runFfmpeg([
    "-framerate", String(FPS),
    "-i", input,
    "-vf", "scale=720:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=160[p];[s1][p]paletteuse=dither=bayer",
    "-loop", "0",
    "-an",
    output
  ], `gif ${id}`);
}

function buildMp4(tempDir, id, output) {
  const input = path.join(tempDir, `${id}-%03d.jpg`);
  runFfmpeg([
    "-framerate", String(FPS),
    "-i", input,
    "-vf", "scale=1280:-2:flags=lanczos,format=yuv420p",
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", "20",
    "-movflags", "+faststart",
    "-an",
    output
  ], `mp4 ${id}`);
}

async function screenshot(send, file) {
  const response = await send("Page.captureScreenshot", {
    format: "png",
    fromSurface: true,
    captureBeyondViewport: false
  });
  const data = response.result && response.result.data;
  if (!data) throw new Error(`empty screenshot: ${file}`);
  fs.writeFileSync(file, Buffer.from(data, "base64"));
}

async function clickTab(evaluate, tab) {
  await evaluate(`(() => {
    const button = document.querySelector('[data-tab="${tab}"]');
    if (button) button.click();
    return !!button;
  })()`);
  await sleep(500);
}

async function main() {
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "noesis-promo-"));

  const server = spawn("python3", ["-m", "http.server", String(PORT)], {
    cwd: ROOT,
    stdio: "ignore"
  });
  const chrome = spawn(CHROME, [
    "--headless=new",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--mute-audio",
    "--enable-unsafe-swiftshader",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--autoplay-policy=no-user-gesture-required",
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${path.join(tempDir, "chrome")}`,
    "--noerrdialogs",
    "--no-first-run",
    "--ozone-platform=headless",
    "--window-size=1600,1000",
    `http://127.0.0.1:${PORT}/studio.html`
  ], { stdio: "ignore" });

  let cdp = null;
  try {
    await waitForServer(`http://127.0.0.1:${PORT}/studio.html`, 20000);
    cdp = await connect();
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1600,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false
    });
    await cdp.send("Page.navigate", {
      url: `http://127.0.0.1:${PORT}/studio.html?promo=1`
    });
    await sleep(5000);
    await waitForScenes(cdp.evaluate);
    await setupAudio(cdp.evaluate);
    await sleep(800);

    const scene = sceneIds[0] || "noesis";
    await loadScene(cdp.evaluate, scene);
    await screenshot(cdp.send, path.join(OUT, "studio-hero.png"));
    console.log("studio-hero.png");

    await clickTab(cdp.evaluate, "tab-scene");
    await screenshot(cdp.send, path.join(OUT, "studio-scene.png"));
    console.log("studio-scene.png");

    await clickTab(cdp.evaluate, "tab-visual");
    await screenshot(cdp.send, path.join(OUT, "studio-editor.png"));
    console.log("studio-editor.png");

    await clickTab(cdp.evaluate, "tab-hud");
    await screenshot(cdp.send, path.join(OUT, "studio-hud.png"));
    console.log("studio-hud.png");

    await clickTab(cdp.evaluate, "tab-audio");
    await screenshot(cdp.send, path.join(OUT, "studio-audio.png"));
    console.log("studio-audio.png");

    await clickTab(cdp.evaluate, "tab-scene");
    await screenshot(cdp.send, path.join(OUT, "studio-full.png"));
    console.log("studio-full.png");

    for (const id of sceneIds) {
      await loadScene(cdp.evaluate, id);
      await captureFrames(cdp.evaluate, id, tempDir);
      buildGif(tempDir, id, path.join(OUT, `${id}.gif`));
      buildMp4(tempDir, id, path.join(OUT, `${id}.mp4`));
      console.log(`${id}.gif · ${id}.mp4`);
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
    try { server.kill("SIGTERM"); } catch (err) { /* ignore */ }
    try { chrome.kill("SIGTERM"); } catch (err) { /* ignore */ }
    try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (err) { /* ignore */ }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
