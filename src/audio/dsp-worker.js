/*
 * Noesis DSP worker.
 *
 * Runs the whole feature pipeline (FFT, CQT, DWT/CWT, YIN, onset, tempo,
 * chroma/key) off the main thread. The engine falls back to the main thread
 * automatically if workers are unavailable or fail.
 */
"use strict";

importScripts(
  "../dsp/fft.js",
  "../dsp/cqt.js",
  "../dsp/wavelet.js",
  "../dsp/pitch.js",
  "../dsp/onset.js",
  "../dsp/tempo.js",
  "../dsp/chroma.js",
  "./features.js"
);

let extractor = null;

function collectTransferables(value, out, seen) {
  if (!value) return;
  if (value instanceof ArrayBuffer) {
    if (!seen.has(value)) {
      seen.add(value);
      out.push(value);
    }
    return;
  }
  if (ArrayBuffer.isView(value)) {
    if (value.buffer instanceof ArrayBuffer && !seen.has(value.buffer)) {
      seen.add(value.buffer);
      out.push(value.buffer);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) collectTransferables(value[i], out, seen);
    return;
  }
  if (typeof value === "object") {
    const keys = Object.keys(value);
    for (let i = 0; i < keys.length; i += 1) collectTransferables(value[keys[i]], out, seen);
  }
}

self.onmessage = (event) => {
  const message = event.data || {};
  try {
    if (message.type === "init") {
      extractor = new self.NoesisFeatures.FeatureExtractor(message.config);
      self.postMessage({ type: "ready" });
      return;
    }
    if (message.type === "configure") {
      if (extractor) extractor.configure(message.config);
      self.postMessage({ type: "ready" });
      return;
    }
    if (message.type === "process") {
      if (!extractor) throw new Error("DSP worker not initialised");
      const features = extractor.process(message.timeDomain, message.now);
      features.dt = message.dt;
      features.frame = message.frame;
      const transfers = [];
      collectTransferables(features, transfers, new Set());
      self.postMessage({ type: "features", id: message.id, features }, transfers);
    }
  } catch (err) {
    self.postMessage({
      type: "error",
      id: message.id,
      message: String((err && err.message) || err)
    });
  }
};
