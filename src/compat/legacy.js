/*
 * NoesisCompat — backward-compatibility layer.
 *
 * Old songs were written against three different generations of the
 * framework. This file installs every legacy global they might reference:
 *
 *   hydrav1 era : f_infra(), f_sub(), f_bajo(), f_medio(), boomBajo()…
 *   transition  : impulse.value, impulse.infra.value…
 *   current     : ENGINE.val, clamp(), map(), processingLoop()…
 *
 * All of them are backed by the same feature object, so an old patch can
 * run unchanged on top of the new CQT + wavelet engine.
 */
(function (global) {
  "use strict";

  function install(engine) {
    if (!global || !engine) return;

    // Some old patches call f_bajo().pow(2). The original framework
    // extended Number; keep that behaviour locally.
    if (!Number.prototype.pow) {
      Object.defineProperty(Number.prototype, "pow", {
        value: function pow(exponent) {
          return Math.pow(this.valueOf(), exponent);
        },
        enumerable: false,
        writable: true,
        configurable: true
      });
    }

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
    const map = (v, a, b, c, d) => ((v - a) * (d - c)) / (b - a) + c;
    const lerp = (a, b, t) => (1 - t) * a + t * b;

    global.clamp = global.clamp || clamp;
    global.map = global.map || map;
    global.lerp = global.lerp || lerp;

    if (typeof global.speed === "undefined") global.speed = 1;
    if (typeof global.rot === "undefined") global.rot = 0;

    const ENGINE = global.ENGINE || (global.ENGINE = {});
    const impulse = global.impulse || (global.impulse = {});
    const BASS_STATE = global.BASS_STATE || (global.BASS_STATE = {});
    if (!ENGINE.bandLevels) ENGINE.bandLevels = [];
    if (!ENGINE.bandCount) ENGINE.bandCount = 0;

    const read = () => {
      const f = engine.features || {};
      const liveBands = (global.ENGINE && global.ENGINE.bands) || null;
      const bands = liveBands && Object.keys(liveBands).length ? liveBands : (f.bands || {});
      const onset = (global.ENGINE && global.ENGINE.onset) || f.onset || {};
      return { f, bands, onset };
    };

    const band = (name) => {
      const { bands } = read();
      return typeof bands[name] === "number" ? bands[name] : 0;
    };

    const hit = (name) => {
      const { onset } = read();
      return typeof onset[name] === "number" ? onset[name] : 0;
    };

    global.f_infra = () => Math.max(band("sub"), hit("kick"));
    global.f_sub = () => band("sub");
    global.f_bajo = () => band("bass");
    global.f_cuerpo = () => band("lowMid");
    global.f_medio = () => band("mid");
    global.f_agudo = () => band("high");
    global.f_superagudo = () => Math.max(band("high"), band("air"));
    global.boomBajo = () => Math.max(hit("bass"), hit("kick"));

    const fakeAudio = {
      get paused() {
        if (engine.mode === "file") return engine.audioEl ? engine.audioEl.paused : true;
        return !(engine.running && engine.initialized);
      },
      get currentTime() {
        if (engine.mode === "file" && engine.audioEl) return engine.audioEl.currentTime;
        return engine.features ? engine.features.time : 0;
      },
      get duration() {
        return engine.audioEl ? engine.audioEl.duration : 0;
      }
    };
    global.audio = fakeAudio;

    global.processingLoop = () => {
      engine.start();
    };

    const makeHydraShared = () => ({
      startProcessingLoop() {
        engine.start();
      },
      setLiveAnalyserOptions(options) {
        if (options && typeof options === "object") engine.setConfig(options);
      },
      initHydraShell() {},
      setFileMode() {},
      setLiveMode() {},
      isAudioInitialized() {
        return engine.initialized;
      },
      __noesisCompat: true
    });
    if (!global.HydraShared) {
      global.HydraShared = makeHydraShared();
    } else if (global.HydraShared.__noesisCompat) {
      global.HydraShared = makeHydraShared();
    }

    global.Noesis = global.Noesis || {};
    global.Noesis.engine = engine;
    global.Noesis.impulse = impulse;
    global.Noesis.ENGINE = ENGINE;
    global.Noesis.BASS_STATE = BASS_STATE;

    // Seed the compatibility objects from the current features so a scene
    // applied while the engine is already running sees real values on frame 0.
    const current = engine.features || {};
    const currentBands = current.bands || {};
    const currentOnset = current.onset || {};
    impulse.value = currentOnset.value || 0;
    impulse.flux = currentOnset.flux || 0;
    impulse.kick = { value: currentOnset.kick || 0 };
    impulse.snare = { value: currentOnset.snare || 0 };
    impulse.hat = { value: currentOnset.hat || 0 };
    impulse.voice = { value: currentOnset.voice || 0 };
    impulse.activity = { value: currentOnset.activity || 0 };
    impulse.infra = { value: currentOnset.kick || 0 };
    impulse.sub = { value: currentBands.sub || 0 };
    impulse.bajo = { value: currentBands.bass || 0 };
    impulse.cuerpo = { value: currentBands.lowMid || 0 };
    impulse.medio = { value: currentBands.mid || 0 };
    impulse.agudo = { value: currentBands.high || 0 };
    impulse.superagudo = { value: currentBands.air || 0 };
    impulse.band = (name) => {
      const bands = (engine.features && engine.features.bands) || {};
      return typeof bands[name] === "number" ? bands[name] : 0;
    };
    ENGINE.val = currentBands.bass || 0;
    ENGINE.raw = current.rmsNorm || 0;
    ENGINE.freq = current.pitchHz || current.cqtPeakHz || 0;
    ENGINE.tone = current.tone || 0;
    ENGINE.bands = currentBands;
    ENGINE.onset = currentOnset;
    ENGINE.features = current;
    BASS_STATE.amp = currentBands.bass || 0;
    BASS_STATE.rawAmp = currentBands.bass || 0;
    BASS_STATE.freq = current.pitchHz || current.cqtPeakHz || 0;
    BASS_STATE.normFreq = current.tone || 0;

    return {
      ENGINE,
      impulse,
      BASS_STATE
    };
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { install };
  if (global) global.NoesisCompat = { install };
})(typeof globalThis !== "undefined" ? globalThis : this);
