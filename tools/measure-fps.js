#!/usr/bin/env node
/*
 * Measures real rAF FPS for the heaviest scenes in headless Chrome.
 *
 * Usage:
 *   npm run fps -- --scenes=noesis,zozobra,t10-ghost --seconds=3
 */
"use strict";

const { spawn } = require("child_process");
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.NOESIS_FPS_PORT || 8133);
const CDP_PORT = Number(process.env.NOESIS_FPS_CDP_PORT || 9464);
const CHROME = process.env.CHROME_BIN
  || (process.env.CHROME_PATH)
  || (fs.existsSync("/usr/bin/google-chrome") ? "/usr/bin/google-chrome" : "chromium");
const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const prefix = `--${name}=`;
  const found = args.find((arg) => arg.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
};
const sceneIds = getArg("scenes", "noesis,zozobra,t10-ghost,sh08-raymarch,sh10-voronoi,g09-triangles").split(",").map((id) => id.trim()).filter(Boolean);
const seconds = Number(getArg("seconds", 3));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".wav": "audio/wav"
};

function serve() {
  const server = http.createServer((req, res) => {
    const clean = decodeURIComponent((req.url || "/").split("?")[0]);
    const target = path.join(ROOT, clean === "/" ? "studio.html" : clean);
    if (!target.startsWith(ROOT)) {
      res.writeHead(403).end("forbidden");
      return;
    }
    fs.readFile(target, (err, data) => {
      if (err) {
        res.writeHead(404).end("not found");
        return;
      }
      res.writeHead(200, { "Content-Type": MIME[path.extname(target)] || "application/octet-stream" });
      res.end(data);
    });
  });
  return new Promise((resolve) => server.listen(PORT, "127.0.0.1", () => resolve(server)));
}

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

async function connect() {
  const deadline = Date.now() + 30000;
  let page = null;
  while (Date.now() < deadline) {
    try {
      const targets = await getJson(`http://127.0.0.1:${CDP_PORT}/json`);
      page = targets.find((target) => target.type === "page");
      if (page) break;
    } catch (err) { /* chrome still starting */ }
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
  await send("Page.enable", {});
  await send("Runtime.enable", {});
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  return { ws, send };
}

async function main() {
  const server = await serve();
  const chrome = spawn(CHROME, [
    "--headless=new",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--mute-audio",
    "--autoplay-policy=no-user-gesture-required",
    "--enable-unsafe-swiftshader",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${path.join(os.tmpdir(), `noesis-fps-${Date.now()}`)}`,
    "--window-size=1280,800",
    `http://127.0.0.1:${PORT}/studio.html`
  ], { stdio: "ignore" });

  let cdp = null;
  try {
    cdp = await connect();
    const { ws, send } = cdp;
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

    for (let i = 0; i < 120; i += 1) {
      const ready = await evaluate("!!(window.Noesis && Noesis.engine && Noesis.engine.running && Noesis.state.scenes && Noesis.state.scenes.length)");
      if (ready) break;
      await sleep(250);
    }

    const results = [];
    for (const id of sceneIds) {
      const result = await evaluate(`(async () => {
        const scene = Noesis.state.scenes.find((item) => item.id === ${JSON.stringify(id)});
        if (!scene) return { id: ${JSON.stringify(id)}, error: "missing scene" };
        Noesis.state.autoQuality = false;
        Noesis.state.renderScale = 1;
        await Noesis.loadScene(scene);
        await new Promise((resolve) => setTimeout(resolve, 700));
        const frames = await new Promise((resolve) => {
          let count = 0;
          const start = performance.now();
          const tick = () => {
            count += 1;
            const elapsed = performance.now() - start;
            if (elapsed < ${seconds * 1000}) requestAnimationFrame(tick);
            else resolve({ count, elapsed });
          };
          requestAnimationFrame(tick);
        });
        return { id: ${JSON.stringify(id)}, fps: frames.count / (frames.elapsed / 1000) };
      })()`);
      results.push(result);
      console.log(`${String(result.id).padEnd(18)} ${result.error || `${result.fps.toFixed(1)} fps`}`);
    }

    const valid = results.filter((result) => !result.error);
    if (valid.length) {
      const mean = valid.reduce((sum, result) => sum + result.fps, 0) / valid.length;
      console.log(`media ${mean.toFixed(1)} fps · ${seconds}s por escena · 1280×800`);
    }

    ws.close();
  } finally {
    chrome.kill("SIGTERM");
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
