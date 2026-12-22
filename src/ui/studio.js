/*
 * Noesis Studio — unified GUI and universal scene editor.
 *
 * Everything lives in one page: audio input (file or live), the unified
 * CQT + wavelet engine, the scene browser, the patch editor, live parameter
 * controls, the feature HUD and synced audio+video recording.
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const t = (key, vars, fallback) => (window.NoesisI18n ? NoesisI18n.t(key, vars, fallback) : (fallback != null ? fallback : key));

  const state = {
    engine: null,
    hydra: null,
    runtime: null,
    canvas: null,
    audioEl: null,
    audioSrc: "",
    userAudio: false,
    audioError: false,
    audioReady: false,
    playRequested: false,
    scenes: [],
    collapsedFolders: new Set(),
    current: null,
    mode: "idle",
    onsetClick: false,
    benchmark: false,
    manualTick: false,
    recording: false,
    recorder: null,
    chunks: [],
    liveStream: null,
    engineConfig: {},
    renderScale: 1,
    autoQuality: false,
    autoScale: 1,
    lowFpsFrames: 0,
    highFpsFrames: 0,
    lastQualityAdjust: 0,
    qualityReadyAt: 0,
    lastHud: 0,
    lastFrame: performance.now(),
    fps: 60,
    controls: new Map(),
    meterEls: new Map(),
    diagEls: new Map()
  };

  const METERS = [
    ["rms", "studio.meter.rms", (f) => f.rmsNorm],
    ["sub", "studio.meter.sub", (f) => f.bands.sub],
    ["bass", "studio.meter.bass", (f) => f.bands.bass],
    ["mid", "studio.meter.mid", (f) => f.bands.mid],
    ["high", "studio.meter.high", (f) => f.bands.high],
    ["onset", "studio.meter.onset", (f) => f.onset.value],
    ["beat", "studio.meter.beat", (f) => f.tempo.beat],
    ["kick", "studio.meter.kick", (f) => f.onset.kick],
    ["snare", "studio.meter.snare", (f) => f.onset.snare],
    ["hat", "studio.meter.hat", (f) => f.onset.hat],
    ["voice", "studio.meter.voice", (f) => f.onset.voice],
    ["transient", "studio.meter.transient", (f) => f.wavelet.transient]
  ];

  const DIAGNOSTICS = [
    ["pitch", "studio.diag.pitch", (f) => `${(f.pitchHz || 0).toFixed(1)} Hz`],
    ["cqtpeak", "studio.diag.cqtPeak", (f) => `${(f.cqtPeakHz || 0).toFixed(1)} Hz`],
    ["centroid", "studio.diag.centroid", (f) => `${(f.centroidHz || 0).toFixed(1)} Hz`],
    ["zcr", "studio.diag.zcr", (f) => f.zcr.toFixed(3)],
    ["flatness", "studio.diag.flatness", (f) => f.flatness.toFixed(3)],
    ["cqtbins", "studio.diag.cqtBins", (f) => (f.cqt ? f.cqt.freqs.length : 0)],
    ["fft", "studio.diag.fft", (f) => `${f.fftSize} @ ${Math.round(f.sampleRate)} Hz`],
    ["bpm", "studio.diag.bpm", (f) => `${((f.tempo && f.tempo.bpm) || 0).toFixed(1)} (${Math.round(((f.tempo && f.tempo.confidence) || 0) * 100)}%)`],
    ["key", "studio.diag.key", (f) => (f.key ? `${f.key.name} (${Math.round((f.key.confidence || 0) * 100)}%)` : "—")],
    ["render", "studio.diag.render", () => `${Math.round(state.renderScale * state.autoScale * 100)}%`]
  ];

  const ENGINE_CONTROLS = [
    { path: "inputGain", labelKey: "studio.engine.inputGain", type: "range", min: 0.5, max: 8, step: 0.1, tipKey: "studio.engine.inputGainTip" },
    { path: "liveGain", labelKey: "studio.engine.liveGain", type: "range", min: 0.2, max: 4, step: 0.05, tipKey: "studio.engine.liveGainTip" },
    { path: "liveHighpassHz", labelKey: "studio.engine.liveHighpass", type: "range", min: 20, max: 300, step: 5, tipKey: "studio.engine.liveHighpassTip" },
    { path: "smoothing", labelKey: "studio.engine.smoothing", type: "range", min: 0, max: 1, step: 0.01, tipKey: "studio.engine.smoothingTip" },
    { path: "useWorker", labelKey: "studio.engine.worker", type: "checkbox", tipKey: "studio.engine.workerTip" },
    { path: "fftSize", labelKey: "studio.engine.fftSize", type: "select", options: [2048, 4096, 8192, 16384], tipKey: "studio.engine.fftSizeTip" },
    { path: "features.cqt.fmin", labelKey: "studio.engine.cqtMin", type: "range", min: 20, max: 200, step: 1, tipKey: "studio.engine.cqtMinTip" },
    { path: "features.cqt.fmax", labelKey: "studio.engine.cqtMax", type: "range", min: 100, max: 8000, step: 10, tipKey: "studio.engine.cqtMaxTip" },
    { path: "features.cqt.binsPerOctave", labelKey: "studio.engine.cqtBins", type: "range", min: 3, max: 24, step: 1, tipKey: "studio.engine.cqtBinsTip" },
    { path: "features.cqt.cycles", labelKey: "studio.engine.cqtCycles", type: "range", min: 1, max: 12, step: 1, tipKey: "studio.engine.cqtCyclesTip" },
    { path: "features.onset.sensitivity", labelKey: "studio.engine.onset", type: "range", min: 0.5, max: 5, step: 0.05, tipKey: "studio.engine.onsetTip" },
    { path: "features.onset.bassSensitivity", labelKey: "studio.engine.bassSens", type: "range", min: 0.5, max: 5, step: 0.05, tipKey: "studio.engine.bassSensTip" },
    { path: "features.pitch.minHz", labelKey: "studio.engine.pitchMin", type: "range", min: 30, max: 200, step: 1, tipKey: "studio.engine.pitchMinTip" },
    { path: "features.pitch.maxHz", labelKey: "studio.engine.pitchMax", type: "range", min: 100, max: 5000, step: 10, tipKey: "studio.engine.pitchMaxTip" }
  ];

  const FOLDER_KEYS = {
    "básicas": "studio.folder.basics",
    "canciones": "studio.folder.songs",
    "completas": "studio.folder.complete",
    "esferas": "studio.folder.spheres",
    "geometría": "studio.folder.geometry",
    "ritmo": "studio.folder.rhythm",
    "shaders": "studio.folder.shaders",
    "texturas": "studio.folder.textures"
  };

  const PARAM_KEYS = {
    "Arco de color": "studio.param.colorArc",
    "Empuje de bajo": "studio.param.bassPush",
    "Feedback": "studio.param.feedback",
    "Máscara por golpe": "studio.param.onsetMask",
    "Velocidad": "studio.param.speed"
  };

  const DEFAULT_BANDS = {
    sub: [20, 60], bass: [60, 120], lowMid: [120, 400], mid: [400, 1200],
    highMid: [1200, 4000], high: [4000, 12000], air: [12000, 20000]
  };

  const PRESETS = [
    { id: "balanced", labelKey: "studio.preset.balanced", tipKey: "studio.preset.balancedTip", config: {
      inputGain: 2.5, liveGain: 1.2, liveHighpassHz: 80, smoothing: 0.15, bandFocus: "balanced", bandAgc: 0.2, fftSize: 4096,
      features: { bands: DEFAULT_BANDS, onset: { sensitivity: 1.6, bassSensitivity: 1.8, hysteresis: 0.55 }, pitch: { minHz: 55, maxHz: 2500 }, cqt: { fmin: 32.7, fmax: 4186 } }
    } },
    { id: "punch", labelKey: "studio.preset.punch", tipKey: "studio.preset.punchTip", config: {
      inputGain: 4.0, liveGain: 1.8, liveHighpassHz: 60, smoothing: 0.08, bandFocus: "bass", bandAgc: 0.1, fftSize: 2048,
      features: { bands: DEFAULT_BANDS, onset: { sensitivity: 2.8, bassSensitivity: 3.2, hysteresis: 0.45 }, pitch: { minHz: 40, maxHz: 1000 }, cqt: { fmin: 30, fmax: 2000 } }
    } },
    { id: "sub", labelKey: "studio.preset.sub", tipKey: "studio.preset.subTip", config: {
      inputGain: 3.4, liveGain: 1.5, liveHighpassHz: 20, smoothing: 0.2, bandFocus: "sub", bandAgc: 0.35, fftSize: 8192,
      features: {
        bands: { sub: [20, 50], bass: [50, 110], lowMid: [110, 250], mid: [250, 600], highMid: [600, 1500], high: [1500, 4000], air: [4000, 10000] },
        onset: { sensitivity: 1.0, bassSensitivity: 3.0, hysteresis: 0.35 },
        cqt: { fmin: 20, fmax: 500 },
        pitch: { minHz: 30, maxHz: 300 }
      }
    } },
    { id: "bass", labelKey: "studio.preset.bass", tipKey: "studio.preset.bassTip", config: {
      inputGain: 3.2, liveGain: 1.4, liveHighpassHz: 45, smoothing: 0.12, bandFocus: "bass", bandAgc: 0.25, fftSize: 4096,
      features: {
        bands: { sub: [20, 50], bass: [50, 160], lowMid: [160, 400], mid: [400, 1200], highMid: [1200, 3000], high: [3000, 8000], air: [8000, 16000] },
        onset: { sensitivity: 0.8, bassSensitivity: 2.4, hysteresis: 0.2 },
        cqt: { fmin: 30, fmax: 1000 },
        pitch: { minHz: 40, maxHz: 500 }
      }
    } },
    { id: "treble", labelKey: "studio.preset.treble", tipKey: "studio.preset.trebleTip", config: {
      inputGain: 3.0, liveGain: 1.5, liveHighpassHz: 180, smoothing: 0.15, bandFocus: "treble", bandAgc: 0.2, fftSize: 4096,
      features: {
        bands: { sub: [20, 60], bass: [60, 140], lowMid: [140, 400], mid: [400, 1500], highMid: [1500, 4000], high: [3000, 12000], air: [10000, 20000] },
        onset: { sensitivity: 2.8, bassSensitivity: 0.6, hysteresis: 0.7 },
        cqt: { fmin: 200, fmax: 6000 },
        pitch: { minHz: 300, maxHz: 4000 }
      }
    } },
    { id: "brillo", labelKey: "studio.preset.brillo", tipKey: "studio.preset.brilloTip", config: {
      inputGain: 3.2, liveGain: 1.5, liveHighpassHz: 600, smoothing: 0.12, bandFocus: "brillo", bandAgc: 0.15, fftSize: 4096,
      features: {
        bands: { sub: [20, 60], bass: [60, 150], lowMid: [150, 500], mid: [500, 1500], highMid: [1500, 4000], high: [4000, 10000], air: [10000, 20000] },
        onset: { sensitivity: 3.2, bassSensitivity: 0.5, hysteresis: 0.8 },
        cqt: { fmin: 500, fmax: 8000 },
        pitch: { minHz: 300, maxHz: 5000 }
      }
    } }
  ];

  function toast(message, isError) {
    const el = $("toast");
    el.textContent = message;
    el.classList.toggle("error", !!isError);
    el.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => el.classList.remove("show"), 4200);
  }

  function query() {
    return new URLSearchParams(window.location.search);
  }

  function syncUrl() {
    const url = new URL(window.location.href);
    if (state.current) url.searchParams.set("scene", state.current.id);
    else url.searchParams.delete("scene");
    if (state.userAudio && state.audioSrc && !state.audioSrc.startsWith("blob:") && !state.audioSrc.startsWith("data:")) {
      url.searchParams.set("audio", state.audioSrc);
    } else {
      url.searchParams.delete("audio");
    }
    window.history.replaceState(null, "", url);
  }

  function formatTime(seconds) {
    const s = Math.max(0, Number(seconds) || 0);
    const m = Math.floor(s / 60);
    const r = Math.floor(s % 60);
    return `${m}:${String(r).padStart(2, "0")}`;
  }

  function folderLabel(value) {
    const key = FOLDER_KEYS[value];
    return key ? t(key, null, value) : value;
  }

  function paramLabel(def, name) {
    const raw = (def && def.label) || name;
    const key = (def && def.labelKey) || PARAM_KEYS[raw];
    return key ? t(key, null, raw) : raw;
  }

  function getPath(obj, path) {
    return path.split(".").reduce((acc, key) => (acc && typeof acc === "object" ? acc[key] : undefined), obj);
  }

  function setPath(obj, path, value) {
    const keys = path.split(".");
    let target = obj;
    for (let i = 0; i < keys.length - 1; i += 1) {
      if (!target[keys[i]] || typeof target[keys[i]] !== "object") target[keys[i]] = {};
      target = target[keys[i]];
    }
    target[keys[keys.length - 1]] = value;
  }

  function createAudioElement(src) {
    const el = new Audio();
    el.preload = "auto";
    if (src) el.src = src;
    el.addEventListener("play", () => {
      $("play-btn").textContent = "❚❚";
      updateBadges();
    });
    el.addEventListener("pause", () => {
      $("play-btn").textContent = "▶";
      updateBadges();
    });
    el.addEventListener("timeupdate", () => {
      if (el.duration) {
        $("seek").value = String(Math.round((el.currentTime / el.duration) * 1000));
      }
      $("time-label").textContent = `${formatTime(el.currentTime)} / ${formatTime(el.duration)}`;
    });
    el.addEventListener("loadedmetadata", () => {
      state.audioError = false;
      state.audioReady = true;
      $("time-label").textContent = `${formatTime(el.currentTime)} / ${formatTime(el.duration)}`;
      updateBadges();
    });
    el.addEventListener("ended", () => {
      if (state.recording) stopRecording();
    });
    el.addEventListener("error", () => {
      if (!state.audioSrc || !state.playRequested || state.mode === "live") return;
      state.audioError = true;
      state.audioReady = false;
      toast(t("studio.toast.audioError"), true);
      updateBadges();
    });
    return el;
  }

  function bindEngineEvents(engine) {
    if (!engine) return;
    engine.on("features", updateHud);
    engine.on("onset", (onset) => {
      if (onset.value > 0.75) {
        const badge = $("badge-audio");
        badge.style.borderColor = "var(--accent)";
        setTimeout(() => {
          badge.style.borderColor = "";
        }, 90);
      }
    });
  }

  function replaceEngine(config) {
    if (state.recording) stopRecording();
    const oldConfig = state.engine ? state.engine.config : state.engineConfig;
    if (state.engine) state.engine.dispose();
    state.engine = new NoesisAudioEngine.AudioEngine(config || oldConfig || {});
    state.engineConfig = state.engine.config;
    state.runtime.engine = state.engine;
    NoesisCompat.install(state.engine);
    state.engine.setOnsetSource(state.onsetClick ? "manual" : "audio");
    state.engine.start();
    bindEngineEvents(state.engine);
    return state.engine;
  }

  async function ensureFileEngine() {
    if (!state.audioSrc) {
      toast(t("studio.toast.selectAudio"), true);
      return null;
    }
    if (state.engine.mode === "file" && state.engine.initialized) {
      state.audioEl = state.engine.audioEl || state.audioEl;
      state.audioEl.volume = Number($("volume").value);
      await state.engine.resume();
      return state.engine;
    }
    const config = state.engine ? state.engine.config : state.engineConfig;
    replaceEngine(config);
    state.audioEl = createAudioElement(state.audioSrc);
    state.audioEl.volume = Number($("volume").value);
    await state.engine.initFromElement(state.audioEl);
    state.mode = "file";
    updateBadges();
    return state.engine;
  }

  async function ensureLiveEngine(stream) {
    const config = state.engine ? state.engine.config : state.engineConfig;
    replaceEngine(config);
    await state.engine.initFromStream(stream);
    state.mode = "live";
    updateBadges();
    return state.engine;
  }

  async function playAudio() {
    try {
      if (state.mode === "live" && !state.audioSrc) {
        await state.engine.resume();
        return;
      }
      state.playRequested = true;
      const engine = await ensureFileEngine();
      if (!engine) {
        state.playRequested = false;
        return;
      }
      if (state.audioEl.paused) {
        await state.audioEl.play();
        await engine.resume();
        engine.start();
      } else {
        state.audioEl.pause();
      }
    } catch (err) {
      toast(t("studio.toast.playError", { message: err.message || err }), true);
    }
  }

  async function startLive() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast(t("studio.toast.noCapture"), true);
      return;
    }
    let stream = null;
    try {
      if (state.recording) stopRecording();
      if (state.audioEl) state.audioEl.pause();
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1
        },
        video: false
      });
      if (state.liveStream) state.liveStream.getTracks().forEach((t) => t.stop());
      state.liveStream = stream;
      await ensureLiveEngine(stream);
      await state.engine.resume();
      state.engine.start();
      toast(t("studio.toast.liveActive"));
    } catch (err) {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      toast(t("studio.toast.micError", { message: err.message || err }), true);
    }
  }

  function updateBadges() {
    const audioState = $("audio-state");
    const pillAudio = $("pill-audio");
    const pillLive = $("pill-live");
    const pillRec = $("pill-rec");
    const badgeAudio = $("badge-audio");
    const badgeScene = $("badge-scene");

    let label = t("studio.audio.none");
    if (state.mode === "live") label = t("studio.audio.live");
    else if (state.audioError && state.playRequested) label = t("studio.audio.notFound");
    else if (state.audioReady && state.audioEl) {
      label = state.audioEl.paused ? t("studio.audio.paused") : t("studio.audio.playing");
    }
    audioState.textContent = label;
    pillAudio.classList.toggle("live", state.mode === "live" || (state.audioEl && !state.audioEl.paused));
    pillLive.classList.toggle("live", state.mode === "live");
    pillRec.classList.toggle("rec", state.recording);
    badgeAudio.textContent = label;
    badgeScene.textContent = state.current ? state.current.title : t("studio.scene.none");
  }

  function buildEngineControls() {
    const container = $("engine-controls");
    ENGINE_CONTROLS.forEach((def) => {
      const row = document.createElement("div");
      row.className = "control" + (def.type === "checkbox" ? " check" : "");
      const label = document.createElement("label");
      label.textContent = t(def.labelKey);
      label.htmlFor = `engine-${def.path}`;
      const out = document.createElement("output");
      if (def.tipKey) {
        const tip = t(def.tipKey);
        row.title = tip;
        label.title = tip;
        out.title = tip;
      }
      row.appendChild(label);
      if (def.type !== "checkbox") row.appendChild(out);

      let input;
      if (def.type === "select") {
        input = document.createElement("select");
        def.options.forEach((value) => {
          const opt = document.createElement("option");
          opt.value = String(value);
          opt.textContent = String(value);
          input.appendChild(opt);
        });
      } else if (def.type === "checkbox") {
        input = document.createElement("input");
        input.type = "checkbox";
      } else {
        input = document.createElement("input");
        input.type = "range";
        input.min = String(def.min);
        input.max = String(def.max);
        input.step = String(def.step);
      }
      input.id = `engine-${def.path}`;
      input.setAttribute("aria-label", t(def.labelKey));
      if (def.tipKey) input.title = t(def.tipKey);
      row.appendChild(input);
      container.appendChild(row);
      state.controls.set(def.path, { def, input, out, type: def.type });

      const sync = () => {
        const value = getPath(state.engine.config, def.path);
        if (def.type === "checkbox") {
          input.checked = !!value;
          out.textContent = value ? "on" : "off";
        } else {
          input.value = value;
          out.textContent = def.type === "select" ? String(value) : Number(value).toFixed(2);
        }
      };
      input.addEventListener("input", () => {
        const value = def.type === "checkbox" ? input.checked
          : (def.type === "select" ? Number(input.value) : Number(input.value));
        const patch = {};
        setPath(patch, def.path, value);
        state.engine.setConfig(patch);
        document.querySelectorAll(".preset-btn").forEach((button) => button.classList.remove("active"));
        out.textContent = def.type === "checkbox" ? (value ? "on" : "off")
          : (def.type === "select" ? String(value) : value.toFixed(2));
      });
      sync();
    });
  }

  function syncEngineControls() {
    state.controls.forEach((entry) => {
      const value = getPath(state.engine.config, entry.def.path);
      if (entry.type === "checkbox") {
        entry.input.checked = !!value;
        entry.out.textContent = value ? "on" : "off";
      } else {
        entry.input.value = value;
        entry.out.textContent = entry.type === "select" ? String(value) : Number(value).toFixed(2);
      }
    });
  }

  function buildPerfControls() {
    const container = $("perf-controls");
    const scaleRow = document.createElement("div");
    scaleRow.className = "control";
    const scaleLabel = document.createElement("label");
    scaleLabel.textContent = t("studio.perf.scale");
    scaleLabel.htmlFor = "perf-render-scale";
    scaleLabel.title = t("studio.perf.scaleTip");
    const scaleOut = document.createElement("output");
    const scaleInput = document.createElement("input");
    scaleInput.type = "range";
    scaleInput.id = "perf-render-scale";
    scaleInput.min = "0.5";
    scaleInput.max = "1.5";
    scaleInput.step = "0.05";
    scaleInput.value = String(state.renderScale);
    scaleInput.title = t("studio.perf.scaleShortTip");
    scaleOut.textContent = `${Math.round(state.renderScale * 100)}%`;
    scaleInput.addEventListener("input", () => {
      state.renderScale = Number(scaleInput.value);
      state.autoScale = 1;
      state.qualityReadyAt = performance.now() + 2000;
      scaleOut.textContent = `${Math.round(state.renderScale * 100)}%`;
      resize();
    });
    scaleRow.appendChild(scaleLabel);
    scaleRow.appendChild(scaleOut);
    scaleRow.appendChild(scaleInput);
    container.appendChild(scaleRow);

    const autoRow = document.createElement("div");
    autoRow.className = "control";
    const autoLabel = document.createElement("label");
    autoLabel.textContent = t("studio.perf.auto");
    autoLabel.htmlFor = "perf-auto-quality";
    autoLabel.title = t("studio.perf.autoTip");
    const autoOut = document.createElement("output");
    const autoInput = document.createElement("input");
    autoInput.type = "checkbox";
    autoInput.id = "perf-auto-quality";
    autoInput.checked = state.autoQuality;
    autoInput.title = t("studio.perf.autoTip");
    autoOut.textContent = state.autoQuality ? "on" : "off";
    autoInput.addEventListener("change", () => {
      state.autoQuality = autoInput.checked;
      state.autoScale = 1;
      state.lowFpsFrames = 0;
      state.highFpsFrames = 0;
      state.qualityReadyAt = performance.now() + 2000;
      autoOut.textContent = state.autoQuality ? "on" : "off";
      resize();
    });
    autoRow.appendChild(autoLabel);
    autoRow.appendChild(autoOut);
    autoRow.appendChild(autoInput);
    container.appendChild(autoRow);
  }

  function applyPreset(preset, opts) {
    if (!preset || !state.engine) return;
    state.engine.setConfig(preset.config);
    syncEngineControls();
    document.querySelectorAll(".preset-btn").forEach((button) => {
      button.classList.toggle("active", button.dataset.preset === preset.id);
    });
    try { localStorage.setItem("noesis.preset", preset.id); } catch (err) { /* ignore */ }
    if (!opts || !opts.silent) toast(t("studio.preset", { name: t(preset.labelKey) }));
  }

  function buildPresets() {
    const row = $("preset-row");
    if (!row) return;
    const activePreset = (() => {
      try { return localStorage.getItem("noesis.preset") || "balanced"; } catch (err) { return "balanced"; }
    })();
    PRESETS.forEach((preset) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "preset-btn";
      button.dataset.preset = preset.id;
      button.textContent = t(preset.labelKey);
      button.title = t(preset.tipKey);
      button.setAttribute("aria-label", t("studio.presetAria", { name: t(preset.labelKey) }));
      button.classList.toggle("active", preset.id === activePreset);
      button.addEventListener("click", () => applyPreset(preset));
      row.appendChild(button);
    });
  }

  function buildMeters() {
    const meters = $("meters");
    const diagnostics = $("diagnostics");
    METERS.forEach(([key, label, getter]) => {
      const row = document.createElement("div");
      row.className = "meter-row";
      const name = document.createElement("span");
      name.textContent = t(label);
      const track = document.createElement("div");
      track.className = "meter-track";
      const fill = document.createElement("div");
      fill.className = "meter-fill";
      track.appendChild(fill);
      const val = document.createElement("span");
      val.className = "meter-val";
      val.textContent = "0.00";
      row.appendChild(name);
      row.appendChild(track);
      row.appendChild(val);
      meters.appendChild(row);
      state.meterEls.set(key, { fill, val, getter });
    });
    DIAGNOSTICS.forEach(([key, label, getter]) => {
      const row = document.createElement("div");
      row.className = "meter-row";
      const name = document.createElement("span");
      name.textContent = t(label);
      const track = document.createElement("div");
      track.className = "meter-track";
      track.style.background = "transparent";
      const val = document.createElement("span");
      val.className = "meter-val";
      val.textContent = "0";
      row.appendChild(name);
      row.appendChild(track);
      row.appendChild(val);
      diagnostics.appendChild(row);
      state.meterEls.set(key, { fill: null, val, getter, text: true });
    });
  }

  function drawChroma(features) {
    const canvas = $("chroma-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#05060b";
    ctx.fillRect(0, 0, w, h);
    const chroma = features.chroma;
    if (!chroma) return;
    const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
    const barW = w / 12;
    let max = 1e-8;
    for (let i = 0; i < 12; i += 1) max = Math.max(max, chroma[i]);
    for (let i = 0; i < 12; i += 1) {
      const t = chroma[i] / max;
      const bh = Math.max(2, t * (h - 22));
      ctx.fillStyle = `hsl(${180 + i * 15}, 80%, ${35 + t * 35}%)`;
      ctx.fillRect(i * barW + 2, h - bh - 14, Math.max(1, barW - 4), bh);
      ctx.fillStyle = "#8b93a7";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(names[i], i * barW + barW / 2, h - 3);
    }
  }

  function drawCanvasMessage(ctx, canvas, text) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#05060b";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(108,140,255,.14)";
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    ctx.fillStyle = "#5d657a";
    ctx.font = "11px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lines = String(text).split("\n");
    const start = canvas.height / 2 - ((lines.length - 1) * 7);
    lines.forEach((line, index) => {
      ctx.fillText(line, canvas.width / 2, start + index * 14);
    });
  }

  function drawSpectrum(features) {
    const spectrum = $("spectrum-canvas");
    const wave = $("wave-canvas");
    if (!spectrum || !wave) return;

    const sctx = spectrum.getContext("2d");
    const wctx = wave.getContext("2d");
    const sw = spectrum.width;
    const sh = spectrum.height;

    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#05060b";
    sctx.fillRect(0, 0, sw, sh);

    if (features.cqt && features.cqt.magnitudes.length) {
      const mag = features.cqt.magnitudes;
      const n = mag.length;
      const barW = sw / n;
      let max = 1e-8;
      for (let i = 0; i < n; i += 1) max = Math.max(max, mag[i]);
      for (let i = 0; i < n; i += 1) {
        const t = Math.pow(mag[i] / max, 0.45);
        const h = Math.max(1, t * (sh - 8));
        const hue = 160 + (i / n) * 120;
        sctx.fillStyle = `hsl(${hue}, 85%, ${35 + t * 35}%)`;
        sctx.fillRect(i * barW, sh - h, Math.max(1, barW - 1), h);
      }
    } else {
      drawCanvasMessage(sctx, spectrum, t("studio.canvas.noSignal"));
    }

    const engine = state.engine;
    if (engine && engine.timeDomain) {
      wctx.clearRect(0, 0, sw, sh);
      wctx.fillStyle = "#05060b";
      wctx.fillRect(0, 0, sw, sh);
      const td = engine.timeDomain;
      const n = td.length;
      wctx.strokeStyle = "#37e0b0";
      wctx.lineWidth = 1.4;
      wctx.beginPath();
      const step = Math.max(1, Math.floor(n / sw));
      for (let x = 0; x < sw; x += 1) {
        const idx = Math.min(n - 1, x * step);
        const y = sh / 2 - td[idx] * (sh / 2 - 4);
        if (x === 0) wctx.moveTo(x, y);
        else wctx.lineTo(x, y);
      }
      wctx.stroke();
    } else {
      drawCanvasMessage(wctx, wave, t("studio.canvas.noWave"));
    }
  }

  function updateHud(features) {
    const now = performance.now();
    if (features.dt) state.fps = state.fps * 0.9 + (1 / Math.max(0.001, features.dt)) * 0.1;
    if (now - state.lastHud < 50) return;
    state.lastHud = now;

    const hudActive = $("tab-hud").classList.contains("active");
    const audioActive = $("tab-audio").classList.contains("active");
    if (hudActive) {
      state.meterEls.forEach((entry) => {
        const value = entry.getter(features);
        if (entry.text) {
          entry.val.textContent = typeof value === "number" ? value.toFixed(1) : String(value);
        } else {
          const v = Math.max(0, Math.min(1, Number(value) || 0));
          entry.fill.style.width = `${(v * 100).toFixed(1)}%`;
          entry.val.textContent = v.toFixed(2);
        }
      });
      drawChroma(features);
    }
    if (audioActive) drawSpectrum(features);

    $("fps-label").textContent = `${state.fps.toFixed(0)} fps`;
    $("badge-fps").textContent = `${state.fps.toFixed(0)} fps`;
  }

  function buildSceneItem(scene) {
    const li = document.createElement("li");
    li.className = "scene-item" + (state.current && state.current.id === scene.id ? " active" : "");
    li.dataset.id = scene.id;
    li.title = t("studio.scene.loadTitle", { name: `${scene.title || scene.id}${scene.folderTitle ? ` · ${folderLabel(scene.folderTitle)}` : ""}` });
    const initials = (scene.title || scene.id || "?").slice(0, 2).toUpperCase();
    const thumb = document.createElement("div");
    thumb.className = "thumb";
    if (scene.preview) {
      const img = document.createElement("img");
      img.src = scene.preview;
      img.alt = scene.title || scene.id;
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", () => {
        img.remove();
        thumb.textContent = initials;
      });
      thumb.appendChild(img);
    } else if (scene.__thumb) {
      thumb.style.backgroundImage = `url(${scene.__thumb})`;
      thumb.style.backgroundSize = "cover";
      thumb.style.backgroundPosition = "center";
    } else {
      thumb.textContent = initials;
    }
    const meta = document.createElement("div");
    meta.className = "scene-meta";
    const name = document.createElement("div");
    name.className = "scene-name";
    name.textContent = scene.title || scene.id;
    const tags = document.createElement("div");
    tags.className = "scene-tags";
    tags.textContent = (scene.tags || []).join(" · ") || (scene.audio ? scene.audio : t("studio.scene.audioFallback"));
    meta.appendChild(name);
    meta.appendChild(tags);
    li.appendChild(thumb);
    li.appendChild(meta);
    li.addEventListener("click", () => loadScene(scene));
    return li;
  }

  function allSceneFolders() {
    return [...new Set(state.scenes.map((scene) => scene.folder || "otros"))];
  }

  function toggleAllFolders() {
    const folders = allSceneFolders();
    const allCollapsed = folders.length > 0 && folders.every((folder) => state.collapsedFolders.has(folder));
    if (allCollapsed) state.collapsedFolders.clear();
    else folders.forEach((folder) => state.collapsedFolders.add(folder));
    const button = $("scene-fold-btn");
    if (button) button.setAttribute("aria-pressed", allCollapsed ? "false" : "true");
    renderSceneList();
  }

  function renderSceneList() {
    const list = $("scene-list");
    const query = ($("scene-search").value || "").toLowerCase().trim();
    list.innerHTML = "";
    const filtered = state.scenes.filter((scene) => {
      if (!query) return true;
      const haystack = `${scene.title || ""} ${scene.id || ""} ${scene.folderTitle || ""} ${(scene.tags || []).join(" ")}`.toLowerCase();
      return haystack.includes(query);
    });
    const groups = new Map();
    filtered.forEach((scene) => {
      const key = scene.folder || "otros";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(scene);
    });
    const ordered = [...groups.entries()].sort((a, b) => {
      const firstA = a[1][0] || {};
      const firstB = b[1][0] || {};
      const orderA = firstA.folderOrder != null ? firstA.folderOrder : 999;
      const orderB = firstB.folderOrder != null ? firstB.folderOrder : 999;
      if (orderA !== orderB) return orderA - orderB;
      return String(a[0]).localeCompare(String(b[0]));
    });
    ordered.forEach(([folder, scenes]) => {
      const collapsed = state.collapsedFolders.has(folder);
      const header = document.createElement("li");
      header.className = "scene-group";
      const title = document.createElement("span");
      title.className = "scene-group-title";
      title.textContent = folderLabel((scenes[0] && scenes[0].folderTitle) || folder);
      const count = document.createElement("span");
      count.className = "scene-group-count";
      count.textContent = String(scenes.length);
      const chevron = document.createElement("span");
      chevron.className = "scene-group-chevron";
      chevron.textContent = collapsed ? "▸" : "▾";
      header.appendChild(title);
      header.appendChild(count);
      header.appendChild(chevron);
      header.addEventListener("click", () => {
        if (collapsed) state.collapsedFolders.delete(folder);
        else state.collapsedFolders.add(folder);
        renderSceneList();
      });
      list.appendChild(header);
      if (collapsed) return;
      scenes.forEach((scene) => list.appendChild(buildSceneItem(scene)));
    });
    const active = list.querySelector(".scene-item.active");
    if (active) active.scrollIntoView({ block: "nearest" });
    const folders = allSceneFolders();
    const allCollapsed = folders.length > 0 && folders.every((folder) => state.collapsedFolders.has(folder));
    const foldButton = $("scene-fold-btn");
    if (foldButton) foldButton.setAttribute("aria-pressed", allCollapsed ? "true" : "false");
  }

  function buildSceneParams(scene) {
    const container = $("params-container");
    container.innerHTML = "";
    const params = (scene && scene.params) || {};
    const names = Object.keys(params);
    if (!names.length) {
      const hint = document.createElement("div");
      hint.className = "code-status";
      hint.textContent = t("studio.scene.noParams");
      container.appendChild(hint);
      return;
    }
    names.forEach((name) => {
      const def = params[name] || {};
      const value = state.runtime.getParam(name, def.value);
      const row = document.createElement("div");
      row.className = "control" + (def.type === "checkbox" ? " check" : "");
      const label = document.createElement("label");
      const labelText = paramLabel(def, name);
      label.textContent = labelText;
      label.htmlFor = `param-${name}`;
      const tip = def.tip || t("studio.scene.paramTip", { name: labelText });
      row.title = tip;
      label.title = tip;
      row.appendChild(label);
      const out = document.createElement("output");
      if (def.type !== "checkbox") row.appendChild(out);

      let input;
      if (def.type === "checkbox") {
        input = document.createElement("input");
        input.type = "checkbox";
        input.title = def.tip || t("studio.scene.checkboxTip", { name: labelText });
        input.checked = !!value;
        input.addEventListener("change", () => state.runtime.setParam(name, input.checked));
      } else if (def.type === "select") {
        input = document.createElement("select");
        input.title = def.tip || t("studio.scene.selectTip", { name: labelText });
        (def.options || []).forEach((opt) => {
          const o = document.createElement("option");
          o.value = String(opt);
          o.textContent = String(opt);
          input.appendChild(o);
        });
        input.value = String(value);
        input.addEventListener("change", () => state.runtime.setParam(name, input.value));
      } else if (def.type === "color") {
        input = document.createElement("input");
        input.type = "color";
        input.value = value || "#37e0b0";
        input.addEventListener("input", () => state.runtime.setParam(name, input.value));
      } else if (def.type === "text") {
        input = document.createElement("input");
        input.type = "text";
        input.value = value == null ? "" : String(value);
        input.addEventListener("input", () => state.runtime.setParam(name, input.value));
      } else {
        input = document.createElement("input");
        input.type = "range";
        input.min = String(def.min != null ? def.min : 0);
        input.max = String(def.max != null ? def.max : 1);
        input.step = String(def.step != null ? def.step : 0.01);
        input.value = String(value != null ? value : 0);
        input.addEventListener("input", () => {
          const v = Number(input.value);
          out.textContent = v.toFixed(2);
          state.runtime.setParam(name, v);
        });
      }
      input.id = `param-${name}`;
      input.setAttribute("aria-label", labelText);
      row.appendChild(input);
      container.appendChild(row);
      if (out && def.type !== "checkbox") out.textContent = typeof value === "number" ? value.toFixed(2) : String(value);
    });
  }

  function updateSceneFields(scene) {
    $("scene-title").value = (scene && scene.title) || "";
    $("scene-audio").value = (scene && scene.audio) || "";
    $("scene-tags").value = scene && scene.tags ? scene.tags.join(", ") : "";
    $("scene-status").textContent = scene
      ? t("studio.scene.status", {
        id: scene.id,
        file: scene.visual && scene.visual.file ? scene.visual.file : t("studio.scene.inlineCode")
      })
      : t("studio.scene.select");
  }

  function captureThumb(scene) {
    if (!scene || !state.canvas || state.benchmark) return;
    // Hydra's WebGL buffer is only readable in the same animation frame.
    requestAnimationFrame(() => {
      if (state.current !== scene) return;
      try {
        scene.__thumb = state.canvas.toDataURL("image/jpeg", 0.55);
        renderSceneList();
      } catch (err) {
        // Canvas can be tainted by cross-origin media; ignore thumbnails.
      }
    });
  }

  function downloadSnapshot() {
    if (!state.canvas) return;
    requestAnimationFrame(() => {
      try {
        const url = state.canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = url;
        a.download = `noesis_${state.current ? state.current.id : "frame"}_${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => document.body.removeChild(a), 200);
        toast(t("studio.toast.snapshot"));
      } catch (err) {
        toast(t("studio.toast.snapshotError", { message: err.message || err }), true);
      }
    });
  }

  async function loadScene(scene) {
    if (!scene) return;
    state.current = scene;
    if (scene.folder) state.collapsedFolders.delete(scene.folder);
    if (scene.audio && !state.userAudio && state.audioSrc !== scene.audio) {
      state.audioSrc = scene.audio;
      state.audioError = false;
      state.audioReady = false;
      state.playRequested = false;
      if (state.audioEl) state.audioEl.src = scene.audio;
    }
    let result;
    try {
      result = await state.runtime.load(scene);
    } catch (err) {
      setCodeStatus(err);
      toast(t("studio.toast.sceneLoadError", { message: err.message || err }), true);
      return null;
    }
    $("code-editor").value = state.runtime.code || "";
    setCodeStatus(state.runtime.lastError);
    buildSceneParams(scene);
    updateSceneFields(scene);
    syncEngineControls();
    renderSceneList();
    updateBadges();
    syncUrl();
    if (state.runtime.lastError) {
      toast(t("studio.toast.sceneApplyError", { message: state.runtime.lastError.message }), true);
    } else {
      toast(t("studio.toast.sceneLoaded", { name: scene.title || scene.id }));
    }
    [1200, 2400, 3800].forEach((delay) => {
      setTimeout(() => {
        if (state.current === scene) captureThumb(scene);
      }, delay);
    });
    return result;
  }

  function setCodeStatus(error) {
    const el = $("code-status");
    if (!error) {
      el.className = "code-status ok";
      el.textContent = t("studio.code.ok");
    } else {
      el.className = "code-status error";
      el.textContent = t("studio.code.error", { message: error.message || error });
    }
  }

  async function fetchScenes() {
    try {
      const response = await fetch("./scenes/index.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const index = await response.json();
      const files = Array.isArray(index.scenes) ? index.scenes : [];
      const scenes = await Promise.all(files.map(async (file) => {
        const res = await fetch(`./scenes/${file}`, { cache: "no-store" });
        if (!res.ok) return null;
        try {
          return await res.json();
        } catch (err) {
          return null;
        }
      }));
      state.scenes = scenes.filter(Boolean);
      if (window.Noesis) window.Noesis.scenes = state.scenes;
      renderSceneList();
      if (state.scenes.length) {
        const wanted = query().get("scene");
        const preferred = (wanted && state.scenes.find((s) => s.id === wanted))
          || state.scenes.find((s) => s.id === "sinestesia")
          || state.scenes[0];
        const audio = query().get("audio");
        if (audio) {
          state.userAudio = true;
          state.audioSrc = audio;
          if (state.audioEl) state.audioEl.src = audio;
        }
        await loadScene(preferred);
      }
    } catch (err) {
      toast(t("studio.toast.indexError"), true);
      state.scenes = [];
      renderSceneList();
    }
  }

  function download(filename, text, type) {
    const blob = new Blob([text], { type: type || "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
  }

  function exportPatch() {
    const code = $("code-editor").value;
    if (!code.trim()) {
      toast(t("studio.toast.patchNoCode"), true);
      return;
    }
    const id = ((state.current && state.current.id) || "patch").replace(/[^a-z0-9-_]/gi, "-").toLowerCase();
    const name = `${id}.js`;
    download(name, code, "text/javascript");
    toast(t("studio.toast.patchExported", { name }));
  }

  async function importPatch(file) {
    if (!file) return;
    try {
      const text = await file.text();
      $("code-editor").value = text;
      applyCode();
      toast(t("studio.toast.patchImported", { name: file.name }));
    } catch (err) {
      toast(t("studio.toast.patchImportError", { message: err.message || err }), true);
    }
  }

  function saveScene() {
    if (!state.runtime) return;
    const title = $("scene-title").value || (state.current && state.current.title) || "custom";
    const audio = $("scene-audio").value || "";
    const tags = $("scene-tags").value.split(",").map((t) => t.trim()).filter(Boolean);
    const scene = state.runtime.exportScene({
      title,
      audio: audio || undefined,
      tags
    });
    scene.visual = scene.visual || {};
    scene.visual.code = $("code-editor").value;
    scene.id = (scene.id || "custom").replace(/[^a-z0-9-_]/gi, "-").toLowerCase();
    const name = `${scene.id || "scene"}.json`;
    download(name, JSON.stringify(scene, null, 2));
    toast(t("studio.toast.sceneExported", { name }));
  }

  function importScene(file) {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const scene = JSON.parse(String(reader.result));
        if (!scene || typeof scene !== "object") throw new Error(t("studio.scene.invalidJson", null, "JSON inválido"));
        const existing = state.scenes.findIndex((s) => s.id === scene.id);
        if (existing >= 0) state.scenes[existing] = scene;
        else state.scenes.push(scene);
        if (window.Noesis) window.Noesis.scenes = state.scenes;
        renderSceneList();
        await loadScene(scene);
        toast(t("studio.toast.sceneImported", { name: scene.title || scene.id }));
      } catch (err) {
        toast(t("studio.toast.importError", { message: err.message || err }), true);
      }
    };
    reader.readAsText(file);
  }

  function startRecording() {
    if (!state.engine || !state.engine.initialized) {
      toast(t("studio.toast.recordNoAudio"), true);
      return;
    }
    if (state.recording) return;
    if (typeof MediaRecorder === "undefined") {
      toast(t("studio.toast.recordUnsupported"), true);
      return;
    }
    const stream = state.engine.getRecordingStream(state.canvas, 60);
    if (!stream) {
      toast(t("studio.toast.recordStreamError"), true);
      return;
    }
    const mimeCandidates = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm"
    ];
    const mimeType = mimeCandidates.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || "";
    const options = { videoBitsPerSecond: 20000000 };
    if (mimeType) options.mimeType = mimeType;
    try {
      state.recorder = new MediaRecorder(stream, options);
    } catch (err) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (stopErr) {
          // ignore
        }
      });
      toast(t("studio.toast.recordStartError", { message: err.message || err }), true);
      return;
    }
    state.chunks = [];
    state.recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) state.chunks.push(event.data);
    };
    state.recorder.onstop = () => {
      stream.getVideoTracks().forEach((track) => {
        try {
          track.stop();
        } catch (err) {
          // ignore
        }
      });
      const blob = new Blob(state.chunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `noesis_${Date.now()}.webm`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 200);
      toast(t("studio.toast.recordSaved", { size: (blob.size / 1024 / 1024).toFixed(1) }));
      state.recording = false;
      $("record-btn").classList.remove("recording");
      $("record-btn").textContent = t("studio.record.start");
      $("record-state").textContent = t("studio.record.ready");
      updateBadges();
    };
    try {
      state.recorder.start(1000);
    } catch (err) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (stopErr) {
          // ignore
        }
      });
      toast(`No se pudo iniciar la grabación: ${err.message || err}`, true);
      return;
    }
    state.recording = true;
    $("record-btn").classList.add("recording");
    $("record-btn").textContent = t("studio.record.stop");
    $("record-state").textContent = t("studio.record.recording");
    updateBadges();
  }

  function stopRecording() {
    if (state.recorder && state.recording) {
      try {
        state.recorder.stop();
      } catch (err) {
        // Already stopped / invalid state.
      }
      state.recording = false;
    }
  }

  function resize() {
    const stage = $("stage");
    const canvas = state.canvas;
    const dpr = window.devicePixelRatio || 1;
    const scale = Math.max(0.25, Math.min(2, (Number(state.renderScale) || 1) * (Number(state.autoScale) || 1)));
    const width = Math.max(1, Math.floor(stage.clientWidth * dpr * scale));
    const height = Math.max(1, Math.floor(stage.clientHeight * dpr * scale));
    canvas.width = width;
    canvas.height = height;
    state.hydra.setResolution(width, height);

    const spectrum = $("spectrum-canvas");
    const wave = $("wave-canvas");
    [spectrum, wave].forEach((c) => {
      const rect = c.getBoundingClientRect();
      c.width = Math.max(1, Math.floor(rect.width * dpr));
      c.height = Math.max(1, Math.floor(rect.height * dpr));
    });
    if (state.engine) drawSpectrum(state.engine.features || {});
  }

  function setOnsetClick(enabled, opts) {
    state.onsetClick = !!enabled;
    if (state.engine) state.engine.setOnsetSource(state.onsetClick ? "manual" : "audio");
    const input = $("onset-click");
    if (input) input.checked = state.onsetClick;
    const source = $("onset-state");
    if (source) source.textContent = state.onsetClick ? t("studio.onsetClickSource") : t("studio.onsetAudio");
    const hint = $("onset-hint");
    if (hint) {
      hint.textContent = state.onsetClick
        ? t("studio.onsetHintOn")
        : t("studio.onsetHintOffShort");
    }
    const stage = $("stage");
    if (stage) stage.classList.toggle("onset-click", state.onsetClick);
    try { localStorage.setItem("noesis.onsetClick", state.onsetClick ? "1" : "0"); } catch (err) { /* ignore */ }
    if (!opts || !opts.silent) {
      toast(state.onsetClick
        ? t("studio.onsetHintOnShort")
        : t("studio.onsetHintOffShort"));
    }
  }

  function setupOnsetClick() {
    const canvas = state.canvas;
    if (!canvas) return;
    const input = $("onset-click");
    if (input) input.addEventListener("change", (event) => setOnsetClick(event.target.checked));
    canvas.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || !state.onsetClick || !state.engine) return;
      event.preventDefault();
      state.engine.triggerOnset(0);
      const badge = $("badge-audio");
      if (badge) {
        badge.style.borderColor = "var(--accent)";
        setTimeout(() => { badge.style.borderColor = ""; }, 110);
      }
    });
  }

  function syncFullscreen() {
    const active = !!document.fullscreenElement;
    document.body.classList.toggle("fullscreen", active);
    const button = $("fullscreen-btn");
    if (button) {
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    }
    if (active) setTimeout(resize, 80);
  }

  async function toggleFullscreen() {
    if (document.fullscreenElement) {
      try { await document.exitFullscreen(); } catch (err) { /* ignore */ }
      return;
    }
    const root = document.documentElement;
    if (root.requestFullscreen) {
      try {
        await root.requestFullscreen();
        return;
      } catch (err) { /* fallback below */ }
    }
    document.body.classList.add("fullscreen");
    const button = $("fullscreen-btn");
    if (button) {
      button.classList.add("active");
      button.setAttribute("aria-pressed", "true");
    }
    setTimeout(resize, 80);
  }

  function setupFullscreen() {
    const button = $("fullscreen-btn");
    if (button) button.addEventListener("click", toggleFullscreen);
    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener("webkitfullscreenchange", syncFullscreen);
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (document.fullscreenElement) return;
      if (!document.body.classList.contains("fullscreen")) return;
      document.body.classList.remove("fullscreen");
      const btn = $("fullscreen-btn");
      if (btn) {
        btn.classList.remove("active");
        btn.setAttribute("aria-pressed", "false");
      }
    });
  }

  function openAbout() {
    const modal = $("about-modal");
    if (!modal) return;
    modal.hidden = false;
    modal.classList.add("show");
    const close = $("about-close");
    if (close) close.focus();
  }

  function closeAbout() {
    const modal = $("about-modal");
    if (!modal) return;
    modal.classList.remove("show");
    modal.hidden = true;
  }

  function setupAbout() {
    const button = $("about-btn");
    if (button) button.addEventListener("click", openAbout);
    const close = $("about-close");
    if (close) close.addEventListener("click", closeAbout);
    const modal = $("about-modal");
    if (modal) modal.addEventListener("click", (event) => {
      if (event.target === modal) closeAbout();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && modal && !modal.hidden) closeAbout();
    });
  }

  function setupShortcuts() {
    document.addEventListener("keydown", (event) => {
      const target = event.target;
      const isApply = event.key === "Enter" && (event.ctrlKey || event.metaKey);
      const isSave = event.key.toLowerCase() === "s" && (event.ctrlKey || event.metaKey);
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.tagName === "BUTTON" || target.isContentEditable)) {
        if (!isApply && !isSave) return;
      }
      if (event.key === "r" || event.key === "R") {
        if (!event.ctrlKey && !event.metaKey) document.body.classList.toggle("chrome-hidden");
      } else if (event.key === " ") {
        event.preventDefault();
        playAudio();
      } else if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        applyCode();
      } else if (event.key === "s" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        saveScene();
      } else if (event.key === "p" || event.key === "P") {
        if (!event.ctrlKey && !event.metaKey) downloadSnapshot();
      } else if (event.key === "o" || event.key === "O") {
        if (!event.ctrlKey && !event.metaKey && !event.altKey) {
          event.preventDefault();
          setOnsetClick(!state.onsetClick);
        }
      } else if (event.key === "f" || event.key === "F") {
        if (!event.ctrlKey && !event.metaKey && !event.altKey) {
          event.preventDefault();
          toggleFullscreen();
        }
      }
    });
  }

  function applyCode() {
    const code = $("code-editor").value;
    const result = state.runtime.apply(code);
    setCodeStatus(result.ok ? null : result.error);
    if (!result.ok) toast(t("studio.toast.codeError", { message: result.error.message }), true);
    else toast(t("studio.toast.patchApplied"));
  }

  function setupTabs() {
    document.querySelectorAll(".tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
        tab.classList.add("active");
        $(tab.dataset.tab).classList.add("active");
        resize();
      });
    });
  }

  function bindUi() {
    $("play-btn").addEventListener("click", playAudio);
    $("record-btn").addEventListener("click", () => {
      if (state.recording) stopRecording();
      else startRecording();
    });
    $("snapshot-btn").addEventListener("click", downloadSnapshot);
    $("live-btn").addEventListener("click", startLive);
    $("seek").addEventListener("input", () => {
      if (!state.audioEl || !state.audioEl.duration) return;
      state.audioEl.currentTime = (Number($("seek").value) / 1000) * state.audioEl.duration;
    });
    $("volume").addEventListener("input", () => {
      if (state.audioEl) state.audioEl.volume = Number($("volume").value);
    });
    $("audio-file").addEventListener("change", (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      state.userAudio = true;
      state.audioError = false;
      state.audioReady = false;
      state.audioSrc = URL.createObjectURL(file);
      if (state.engine.mode === "file" && state.engine.initialized) {
        state.audioEl.src = state.audioSrc;
      } else if (state.audioEl) {
        state.audioEl.src = state.audioSrc;
      }
      $("badge-audio").textContent = file.name;
      toast(t("studio.toast.audioLoaded", { name: file.name }));
      updateBadges();
      syncUrl();
    });
    $("audio-url").addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      const url = event.target.value.trim();
      if (!url) return;
      state.userAudio = true;
      state.audioSrc = url;
      state.audioError = false;
      state.audioReady = false;
      state.playRequested = false;
      if (state.audioEl) state.audioEl.src = url;
      toast(t("studio.toast.audioConfigured", { url }));
      updateBadges();
      syncUrl();
    });
    $("scene-search").addEventListener("input", renderSceneList);
    const foldBtn = $("scene-fold-btn");
    if (foldBtn) foldBtn.addEventListener("click", toggleAllFolders);
    $("apply-code").addEventListener("click", applyCode);
    $("export-code").addEventListener("click", exportPatch);
    $("import-patch").addEventListener("click", () => $("patch-import").click());
    $("patch-import").addEventListener("change", (event) => {
      const file = event.target.files && event.target.files[0];
      if (file) importPatch(file);
      event.target.value = "";
    });
    $("reload-scene").addEventListener("click", async () => {
      await state.runtime.reload();
      $("code-editor").value = state.runtime.code || "";
      setCodeStatus(state.runtime.lastError);
      toast(t("studio.toast.sceneReloaded"));
    });
    $("save-scene").addEventListener("click", saveScene);
    $("scene-import-btn").addEventListener("click", () => $("scene-import").click());
    $("scene-import").addEventListener("change", (event) => {
      const file = event.target.files && event.target.files[0];
      if (file) importScene(file);
    });
    $("scene-title").addEventListener("input", () => {
      if (!state.current) return;
      state.current.title = $("scene-title").value;
      renderSceneList();
      updateBadges();
    });
    $("scene-audio").addEventListener("change", () => {
      if (!state.current) return;
      const audio = $("scene-audio").value.trim();
      state.current.audio = audio || undefined;
      if (audio && !state.userAudio) {
        state.audioSrc = audio;
        if (state.audioEl) state.audioEl.src = audio;
      }
    });
    $("scene-tags").addEventListener("input", () => {
      if (!state.current) return;
      state.current.tags = $("scene-tags").value.split(",").map((t) => t.trim()).filter(Boolean);
      renderSceneList();
    });
  }

  function refreshLanguage() {
    const engineControls = $("engine-controls");
    if (engineControls) engineControls.querySelectorAll(".control").forEach((el) => el.remove());
    state.controls.clear();
    if (state.engine) buildEngineControls();

    const presetRow = $("preset-row");
    if (presetRow) presetRow.innerHTML = "";
    buildPresets();

    const perfControls = $("perf-controls");
    if (perfControls) perfControls.querySelectorAll(".control").forEach((el) => el.remove());
    if (state.engine) buildPerfControls();

    const meters = $("meters");
    if (meters) meters.innerHTML = "";
    const diagnostics = $("diagnostics");
    if (diagnostics) diagnostics.innerHTML = "";
    state.meterEls.clear();
    buildMeters();

    renderSceneList();
    if (state.current) {
      buildSceneParams(state.current);
      updateSceneFields(state.current);
    }
    updateBadges();
    setOnsetClick(state.onsetClick, { silent: true });
    $("record-btn").textContent = state.recording ? t("studio.record.stop") : t("studio.record.start");
    if (state.recording) $("record-state").textContent = t("studio.record.recording");
    if (state.runtime) setCodeStatus(state.runtime.lastError);
    if (state.engine) {
      syncEngineControls();
      drawSpectrum(state.engine.features || {});
    }
  }

  document.addEventListener("noesis:langchange", refreshLanguage);

  async function boot() {
    if (
      typeof Hydra === "undefined" ||
      typeof NoesisFeatures === "undefined" ||
      typeof NoesisAudioEngine === "undefined" ||
      typeof NoesisSceneRuntime === "undefined" ||
      typeof NoesisCompat === "undefined"
    ) {
      toast(t("studio.toast.hydraError"), true);
      return;
    }
    state.canvas = $("hydra-canvas");
    state.engine = new NoesisAudioEngine.AudioEngine();
    state.manualTick = query().get("manual") === "1";
    state.hydra = new Hydra({
      canvas: state.canvas,
      detectAudio: false,
      makeGlobal: true,
      autoLoop: !state.manualTick
    });
    state.runtime = new NoesisSceneRuntime.SceneRuntime({
      engine: state.engine,
      hydra: state.hydra,
      canvas: state.canvas
    });
    state.audioEl = createAudioElement("");
    state.audioEl.volume = Number($("volume").value);
    NoesisCompat.install(state.engine);
    state.engine.setOnsetSource(state.onsetClick ? "manual" : "audio");
    state.engine.start();

    window.Noesis = window.Noesis || {};
    Noesis.state = state;
    Noesis.scenes = state.scenes;
    Noesis.runtime = state.runtime;
    Noesis.loadScene = loadScene;
    Noesis.applyCode = applyCode;
    Noesis.playAudio = playAudio;
    Noesis.downloadSnapshot = downloadSnapshot;
    Noesis.replaceEngine = replaceEngine;
    Noesis.startLive = startLive;

    buildEngineControls();
    buildPresets();
    buildPerfControls();
    buildMeters();
    drawSpectrum({});
    setupTabs();
    bindUi();
    setupOnsetClick();
    const savedOnset = (() => {
      try { return localStorage.getItem("noesis.onsetClick") === "1"; } catch (err) { return false; }
    })();
    setOnsetClick(savedOnset, { silent: true });
    const savedPreset = (() => {
      try { return localStorage.getItem("noesis.preset"); } catch (err) { return null; }
    })();
    const initialPreset = PRESETS.find((preset) => preset.id === savedPreset) || PRESETS[0];
    applyPreset(initialPreset, { silent: true });
    setupAbout();
    setupFullscreen();
    setupShortcuts();

    bindEngineEvents(state.engine);

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(() => resize());
      observer.observe($("stage"));
      observer.observe($("inspector"));
    } else {
      window.addEventListener("resize", resize);
    }
    resize();
    state.qualityReadyAt = performance.now() + 3000;

    const tick = () => {
      const now = performance.now();
      state.fps = state.fps * 0.92 + (1000 / Math.max(1, now - state.lastFrame)) * 0.08;
      state.lastFrame = now;
      if (state.autoQuality && !document.hidden && now > state.qualityReadyAt) {
        if (state.fps < 42) {
          state.lowFpsFrames += 1;
          state.highFpsFrames = 0;
        } else if (state.fps > 50) {
          state.highFpsFrames += 1;
          state.lowFpsFrames = 0;
        } else {
          state.lowFpsFrames = 0;
          state.highFpsFrames = 0;
        }
        if (now - state.lastQualityAdjust > 1200) {
          let changed = false;
          if (state.lowFpsFrames > 45 && state.autoScale > 0.5) {
            state.autoScale = Math.max(0.5, state.autoScale * 0.85);
            changed = true;
          } else if (state.highFpsFrames > 180 && state.autoScale < 1) {
            state.autoScale = Math.min(1, state.autoScale * 1.08);
            changed = true;
          }
          if (changed) {
            state.lastQualityAdjust = now;
            state.lowFpsFrames = 0;
            state.highFpsFrames = 0;
            resize();
          }
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    await fetchScenes();
    if (!state.scenes.length) {
      const scene = {
        id: "custom",
        title: "Custom",
        visual: { code: "noise(3, 0.1, 7)\n  .color(0.2, 0.6, 0.5)\n  .out(o0)" },
        params: {}
      };
      state.scenes.push(scene);
      if (window.Noesis) window.Noesis.scenes = state.scenes;
      renderSceneList();
      await loadScene(scene);
    }
    updateBadges();
    toast(t("studio.toast.ready"));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
