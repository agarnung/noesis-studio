#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.NOESIS_UI_PORT || 8132);
const CDP_PORT = Number(process.env.NOESIS_UI_CDP_PORT || 9463);
const CHROME = process.env.CHROME_PATH || process.env.CHROME_BIN || "/usr/bin/google-chrome";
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
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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
  if (!fs.existsSync(CHROME)) {
    console.log(`UI e2e skipped: Chrome not found at ${CHROME}`);
    return;
  }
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
    `--user-data-dir=${path.join(os.tmpdir(), `noesis-ui-${Date.now()}`)}`,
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
    const waitReady = async () => {
      for (let i = 0; i < 80; i += 1) {
        const ready = await evaluate("!!(window.Noesis && Noesis.engine && Noesis.engine.running)");
        if (ready) return;
        await sleep(250);
      }
      throw new Error("studio did not become ready");
    };
    const state = () => evaluate(`({
      onset: document.getElementById('onset-click').checked,
      source: Noesis.engine.onsetSource,
      preset: document.querySelector('.preset-btn.active')?.dataset.preset,
      aboutHidden: document.getElementById('about-modal').hidden,
      fullscreen: document.body.classList.contains('fullscreen')
    })`);

    await waitReady();
    await evaluate("localStorage.clear()");
    await send("Page.reload", { ignoreCache: true });
    await sleep(1000);
    await waitReady();

    let value = await state();
    assert.equal(value.onset, false, "onset should start disabled");
    assert.equal(value.source, "audio", "audio onsets should start enabled");
    assert.equal(value.preset, "balanced", "balanced preset should start active");

    await evaluate("document.getElementById('about-btn').click()");
    await sleep(150);
    value = await state();
    assert.equal(value.aboutHidden, false, "about modal should open");
    const links = await evaluate("Array.from(document.querySelectorAll('.about-links a')).map((a) => a.href)");
    for (const href of [
      "https://github.com/agarnung/hydra-music-recorder",
      "https://www.buymeacoffee.com/agarnung",
      "https://hydra.ojack.xyz/"
    ]) {
      assert.ok(links.includes(href), `missing about link ${href}`);
    }
    await evaluate("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))");
    await sleep(100);
    value = await state();
    assert.equal(value.aboutHidden, true, "Escape should close the about modal");

    await evaluate("document.getElementById('fullscreen-btn').click()");
    await sleep(350);
    value = await state();
    assert.equal(value.fullscreen, true, "fullscreen should be active");
    await evaluate("document.getElementById('fullscreen-btn').click()");
    await sleep(350);
    value = await state();
    assert.equal(value.fullscreen, false, "fullscreen should be inactive");

    await evaluate("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'o', bubbles: true }))");
    await sleep(100);
    value = await state();
    assert.equal(value.onset, true, "O should enable manual onsets");
    assert.equal(value.source, "manual", "manual onsets should use the manual source");

    await evaluate(`(() => {
      const button = Array.from(document.querySelectorAll('.preset-btn')).find((node) => node.dataset.preset === 'bass');
      button.click();
    })()`);
    await sleep(100);
    await send("Page.reload", { ignoreCache: true });
    await sleep(1000);
    await waitReady();
    value = await state();
    assert.equal(value.onset, true, "onset setting should persist");
    assert.equal(value.source, "manual", "manual source should persist");
    assert.equal(value.preset, "bass", "preset should persist");

    ws.close();
    console.log("UI e2e: modal, fullscreen, shortcuts and persistence OK");
  } finally {
    chrome.kill("SIGTERM");
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
