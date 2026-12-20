/*
 * NoesisAudioEngine — the unified audio-reactive engine.
 *
 * One engine for file playback and live input, one feature set for every
 * scene. It owns the AudioContext graph, runs the feature extractor every
 * animation frame and keeps the legacy globals (ENGINE, impulse, f_bajo()…)
 * in sync so old patches keep working unchanged.
 */
(function (global) {
  "use strict";

  function resolve(globalName, modulePath) {
    if (global && global[globalName]) return global[globalName];
    if (typeof require === "function") {
      try {
        return require(modulePath);
      } catch (err) {
        return null;
      }
    }
    return null;
  }

  const FEATURES = resolve("NoesisFeatures", "./features.js");

  const FFT_VALID = [32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768];
  const nearestFftSize = (n) => {
    let best = 8192;
    let bestDiff = Infinity;
    for (let i = 0; i < FFT_VALID.length; i += 1) {
      const d = Math.abs(FFT_VALID[i] - n);
      if (d < bestDiff) {
        bestDiff = d;
        best = FFT_VALID[i];
      }
    }
    return best;
  };

  const nowMs = () => (
    typeof performance !== "undefined" && performance.now ? performance.now() : Date.now()
  );

  const DEFAULT_CONFIG = {
    fftSize: 4096,
    inputGain: 2.5,
    analysisHz: 60,
    useWorker: true,
    decay: 0.99,
    noiseFloor: 0.25,
    smoothing: 0.15,
    bandFocus: "balanced",
    bandAgc: 0.2,
    liveGain: 1.2,
    liveHighpassHz: 80,
    features: {
      cqt: { enabled: true },
      wavelet: { enabled: true },
      pitch: { enabled: true }
    }
  };

  function merge(base, extra) {
    if (!extra) return base;
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    Object.keys(extra).forEach((key) => {
      const value = extra[key];
      if (
        value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        base &&
        typeof base[key] === "object" &&
        !Array.isArray(base[key])
      ) {
        out[key] = merge(base[key], value);
      } else {
        out[key] = value;
      }
    });
    return out;
  }

  function emptyFeatures() {
    return {
      time: 0,
      rms: 0,
      peak: 0,
      rmsNorm: 0,
      zcr: 0,
      centroidHz: 0,
      flatness: 0,
      tone: 0,
      pitchHz: 0,
      bands: {
        sub: 0, bass: 0, lowMid: 0, mid: 0, highMid: 0, high: 0, air: 0
      },
      cqt: null,
      cqtBands: null,
      cqtPeakHz: 0,
      wavelet: { dwt: null, cwt: null, transient: 0 },
      onset: {
        value: 0, flux: 0, bass: 0, kick: 0, snare: 0, hat: 0, voice: 0, activity: 0, transient: 0
      },
      tempo: { bpm: 0, confidence: 0, beat: 0, interval: 0, phase: 0 },
      chroma: null,
      key: null,
      spectrum: new Float32Array(0),
      binHz: 0,
      fftSize: 0,
      sampleRate: 0
    };
  }

  class AudioEngine {
    constructor(config) {
      this.config = merge(DEFAULT_CONFIG, config || {});
      if (FEATURES && FEATURES.DEFAULT_CONFIG) {
        this.config.features = merge(FEATURES.DEFAULT_CONFIG, this.config.features || {});
      }
      this.features = emptyFeatures();
      this.audioCtx = null;
      this.analyser = null;
      this.sourceNode = null;
      this.gainNode = null;
      this.liveHighpass = null;
      this.liveCompressor = null;
      this.recordDest = null;
      this.timeDomain = null;
      this.extractor = null;
      this.mode = "idle";
      this.audioEl = null;
      this.stream = null;
      this.running = false;
      this.initialized = false;
      this._timer = null;
      this._analysisHz = this.config.analysisHz;
      this.worker = null;
      this._workerPending = 0;
      this._workerSeq = 0;
      this._gate = () => true;
      this._listeners = new Map();
      this._smoothState = { bands: {}, rmsNorm: 0, tone: 0, pitchHz: 0, transient: 0 };
      this.onsetSource = "audio";
      this.manualOnset = { value: 0, kick: 0, snare: 0, hat: 0, button: 0, lastAt: 0 };
      this._lastNow = 0;
      this._frame = 0;
      this._loop = this._loop.bind(this);
    }

    async initFromElement(audioEl) {
      if (this.initialized) return;
      this.mode = "file";
      this.audioEl = audioEl;
      const AudioContext = global.AudioContext || global.webkitAudioContext;
      this.audioCtx = new AudioContext();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = nearestFftSize(this.config.fftSize);
      this.analyser.smoothingTimeConstant = 0;
      this.timeDomain = new Float32Array(this.analyser.fftSize);

      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.value = this.config.inputGain;
      this.recordDest = this.audioCtx.createMediaStreamDestination();

      this.sourceNode = this.audioCtx.createMediaElementSource(audioEl);
      this.sourceNode.connect(this.audioCtx.destination);
      this.sourceNode.connect(this.gainNode);
      this.gainNode.connect(this.analyser);
      this.sourceNode.connect(this.recordDest);

      this.extractor = new FEATURES.FeatureExtractor(Object.assign({}, this.config.features, {
        sampleRate: this.audioCtx.sampleRate,
        fftSize: this.analyser.fftSize,
        bandAgc: this.config.bandAgc
      }));
      this._initWorker();

      this.initialized = true;
      this._gate = () => this.audioEl && !this.audioEl.paused;
      this.emit("ready", { mode: this.mode, sampleRate: this.audioCtx.sampleRate });
    }

    async initFromStream(stream) {
      if (this.initialized) return;
      this.mode = "live";
      this.stream = stream;
      const AudioContext = global.AudioContext || global.webkitAudioContext;
      this.audioCtx = new AudioContext();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = nearestFftSize(this.config.fftSize);
      this.analyser.smoothingTimeConstant = 0;
      this.timeDomain = new Float32Array(this.analyser.fftSize);

      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.value = this.config.liveGain;
      this.recordDest = this.audioCtx.createMediaStreamDestination();

      this.sourceNode = this.audioCtx.createMediaStreamSource(stream);
      this.liveHighpass = this.audioCtx.createBiquadFilter();
      this.liveHighpass.type = "highpass";
      this.liveHighpass.frequency.value = this.config.liveHighpassHz;
      this.liveHighpass.Q.value = 0.7;
      this.liveCompressor = this.audioCtx.createDynamicsCompressor();
      this.liveCompressor.threshold.value = -42;
      this.liveCompressor.knee.value = 24;
      this.liveCompressor.ratio.value = 6;
      this.liveCompressor.attack.value = 0.003;
      this.liveCompressor.release.value = 0.25;

      this.sourceNode.connect(this.liveHighpass);
      this.liveHighpass.connect(this.liveCompressor);
      this.liveCompressor.connect(this.gainNode);
      this.gainNode.connect(this.analyser);
      this.liveCompressor.connect(this.recordDest);

      this.extractor = new FEATURES.FeatureExtractor(Object.assign({}, this.config.features, {
        sampleRate: this.audioCtx.sampleRate,
        fftSize: this.analyser.fftSize,
        bandAgc: this.config.bandAgc
      }));
      this._initWorker();

      this.initialized = true;
      this._gate = () => this.audioCtx && this.audioCtx.state === "running";
      this.emit("ready", { mode: this.mode, sampleRate: this.audioCtx.sampleRate });
    }

    async resume() {
      if (this.audioCtx && this.audioCtx.state === "suspended") {
        await this.audioCtx.resume();
      }
    }

    setGate(fn) {
      if (typeof fn === "function") this._gate = fn;
    }

    /**
     * Clear smoothing and per-band AGC state. Useful when switching scene or
     * preset so the new analysis starts from zero instead of the old tail.
     */
    resetAnalysis() {
      this._smoothState = {};
      if (this.extractor) {
        this.extractor.bandPeaks = {};
        if (this.extractor.onset) this.extractor.onset.reset();
        if (this.extractor.tempo) this.extractor.tempo.reset();
      }
    }

    setOnsetSource(source) {
      this.onsetSource = source === "manual" ? "manual" : "audio";
      this._resetManualOnset();
      this._smoothState = {};
      return this.onsetSource;
    }

    _resetManualOnset() {
      const m = this.manualOnset;
      m.value = 0;
      m.kick = 0;
      m.snare = 0;
      m.hat = 0;
      m.button = 0;
      m.lastAt = 0;
    }

    triggerOnset(button) {
      const m = this.manualOnset;
      m.value = 1;
      m.kick = 1;
      m.snare = 0;
      m.hat = 0;
      m.button = Number(button) || 0;
      m.lastAt = nowMs();
      return m;
    }

    _decayManualOnset(dt) {
      const m = this.manualOnset;
      const step = Math.max(0, Number(dt) || 1 / 60) * 60;
      m.value *= Math.pow(0.86, step);
      m.kick *= Math.pow(0.86, step);
      m.snare *= Math.pow(0.82, step);
      m.hat *= Math.pow(0.82, step);
      if (m.value < 0.002) m.value = 0;
      if (m.kick < 0.002) m.kick = 0;
      if (m.snare < 0.002) m.snare = 0;
      if (m.hat < 0.002) m.hat = 0;
    }

    _resolveOnset(audioOnset) {
      const audio = audioOnset || {};
      if (this.onsetSource !== "manual") return audio;
      const manual = this.manualOnset;
      return {
        value: manual.value,
        flux: manual.value,
        bass: manual.kick,
        kick: manual.kick,
        snare: manual.snare,
        hat: manual.hat,
        voice: manual.value * 0.5,
        activity: Math.max(manual.value, manual.kick),
        transient: manual.value
      };
    }

    _manualFeatures(dt) {
      const m = this.manualOnset;
      const hit = Math.max(0, Math.min(1, m.value));
      const bands = {
        sub: hit,
        bass: hit,
        lowMid: hit * 0.85,
        mid: hit * 0.75,
        highMid: hit * 0.6,
        high: hit * 0.5,
        air: hit * 0.35
      };
      const base = emptyFeatures();
      const sampleRate = this.audioCtx ? this.audioCtx.sampleRate : 44100;
      return Object.assign(base, {
        time: nowMs() / 1000,
        rms: hit * 0.8,
        peak: hit,
        rmsNorm: hit * 0.8,
        zcr: hit * 0.2,
        centroidHz: 220 + hit * 3800,
        flatness: 0.2 + hit * 0.5,
        tone: 0.5,
        pitchHz: 55 * Math.pow(2, hit * 2.5),
        bands,
        rawBands: bands,
        cqt: null,
        cqtBands: null,
        cqtPeakHz: 55 * Math.pow(2, hit * 2.5),
        wavelet: { dwt: null, cwt: null, transient: hit },
        onset: {
          value: hit,
          flux: hit,
          bass: hit,
          kick: hit,
          snare: 0,
          hat: 0,
          voice: hit * 0.5,
          activity: hit,
          transient: hit
        },
        tempo: { bpm: 0, confidence: 0, beat: hit, interval: 0, phase: 0 },
        chroma: null,
        key: null,
        spectrum: new Float32Array(0),
        binHz: 0,
        fftSize: 0,
        sampleRate,
        dt: Math.max(0, Number(dt) || 1 / 60)
      });
    }

    _workerConfig() {
      return Object.assign({}, this.config.features, {
        sampleRate: this.audioCtx.sampleRate,
        fftSize: this.analyser ? this.analyser.fftSize : this.config.fftSize,
        bandAgc: this.config.bandAgc
      });
    }

    _initWorker() {
      if (!this.audioCtx || !this.analyser) return;
      if (this.worker || !this.config.useWorker || typeof global.Worker === "undefined") return;
      try {
        const worker = new global.Worker("./src/audio/dsp-worker.js");
        worker.onmessage = (event) => {
          const message = event.data || {};
          if (message.type === "features") {
            this._workerPending = Math.max(0, this._workerPending - 1);
            if (this.onsetSource === "manual") return;
            const features = message.features;
            if (!features) return;
            try {
              this.features = features;
              this._syncGlobals(features);
              this.emit("features", features);
              if (features.onset && features.onset.value > 0.35) this.emit("onset", features.onset);
            } catch (err) {
              if (global.console) global.console.error("Noesis DSP feature handler error:", err);
            }
          } else if (message.type === "error") {
            if (global.console) global.console.error("Noesis DSP worker error:", message.message);
            this._disableWorker();
          }
        };
        worker.onerror = (event) => {
          if (global.console) global.console.error("Noesis DSP worker failed:", event);
          this._disableWorker();
        };
        worker.postMessage({ type: "init", config: this._workerConfig() });
        this.worker = worker;
        this._workerPending = 0;
      } catch (err) {
        if (global.console) global.console.error("Noesis DSP worker unavailable:", err);
        this.worker = null;
      }
    }

    _disableWorker() {
      if (this.worker) {
        try {
          this.worker.terminate();
        } catch (err) {
          // Worker already gone.
        }
      }
      this.worker = null;
      this._workerPending = 0;
    }

    setConfig(config) {
      const previousAnalysisHz = this._analysisHz;
      const previousUseWorker = this.config.useWorker;
      const previousConfig = this.config;
      const previousFftSize = nearestFftSize(previousConfig.fftSize);
      this.config = merge(this.config, config || {});
      const nextFftSize = nearestFftSize(this.config.fftSize);
      // Rebuilding the whole DSP pipeline resets onset/tempo history, so only do
      // it when a field that actually feeds the extractor changed. Gain,
      // smoothing, band focus and live filters are applied without a reset.
      const featuresChanged = JSON.stringify(previousConfig.features) !== JSON.stringify(this.config.features);
      const extractorChanged = featuresChanged
        || previousConfig.bandAgc !== this.config.bandAgc
        || previousFftSize !== nextFftSize;

      if (this.gainNode) {
        this.gainNode.gain.value = this.mode === "live" ? this.config.liveGain : this.config.inputGain;
      }
      if (this.liveHighpass) this.liveHighpass.frequency.value = this.config.liveHighpassHz;
      if (this.analyser) {
        const size = nextFftSize;
        if (this.analyser.fftSize !== size) {
          this.analyser.fftSize = size;
          this.timeDomain = new Float32Array(size);
        }
      }
      if (this.extractor && extractorChanged) this.extractor.configure(this._workerConfig());
      if (this.worker && extractorChanged) {
        try {
          this.worker.postMessage({ type: "configure", config: this._workerConfig() });
        } catch (err) {
          if (global.console) global.console.error("Noesis DSP worker configure failed:", err);
          this._disableWorker();
        }
      }
      if (this.config.useWorker && !previousUseWorker) this._initWorker();
      if (!this.config.useWorker && previousUseWorker) this._disableWorker();
      this._analysisHz = Math.max(10, Number(this.config.analysisHz) || 60);
      if (this.running && previousAnalysisHz !== this._analysisHz) {
        this.stop();
        this.start();
      }
    }

    start() {
      if (this.running) return;
      this.running = true;
      this._analysisHz = Math.max(10, Number(this.config.analysisHz) || 60);
      this._lastNow = nowMs();
      const period = Math.max(8, Math.round(1000 / this._analysisHz));
      this._timer = setInterval(this._loop, period);
      this._loop();
    }

    stop() {
      this.running = false;
      if (this._timer) clearInterval(this._timer);
      this._timer = null;
    }

    _loop() {
      if (!this.running) return;
      const now = nowMs();
      const dt = Math.max(0, (now - this._lastNow) / 1000);
      this._lastNow = now;
      this._frame += 1;
      this._decayManualOnset(dt);

      if (this.onsetSource === "manual") {
        const features = this._manualFeatures(dt);
        features.dt = dt;
        features.frame = this._frame;
        this.features = features;
        this._syncGlobals(features);
        this.emit("features", features);
        if (features.onset && features.onset.value > 0.35) this.emit("onset", features.onset);
        return;
      }

      if (this.initialized && this._gate()) {
        try {
          this.analyser.getFloatTimeDomainData(this.timeDomain);
          const seconds = (this.audioEl && !this.audioEl.paused) ? this.audioEl.currentTime : now / 1000;
          if (this.worker) {
            if (this._workerPending < 2) {
              const copy = this.timeDomain.slice();
              this._workerPending += 1;
              try {
                this.worker.postMessage({
                  type: "process",
                  id: ++this._workerSeq,
                  timeDomain: copy,
                  now: seconds,
                  dt,
                  frame: this._frame
                }, [copy.buffer]);
              } catch (err) {
                this._workerPending = Math.max(0, this._workerPending - 1);
                if (global.console) global.console.error("Noesis DSP worker post failed:", err);
                this._disableWorker();
              }
            }
          } else {
            const features = this.extractor.process(this.timeDomain, seconds);
            features.dt = dt;
            features.frame = this._frame;
            this.features = features;
            this._syncGlobals(features);
            this.emit("features", features);
            if (features.onset && features.onset.value > 0.35) this.emit("onset", features.onset);
          }
        } catch (err) {
          // A DSP failure must not kill the render loop.
          if (global.console) global.console.error("Noesis engine frame error:", err);
        }
      }

    }

    _smoothValue(key, value, dt, attackTau, releaseTau) {
      const prev = this._smoothState[key];
      if (typeof prev !== "number") {
        this._smoothState[key] = value;
        return value;
      }
      const tau = value > prev ? attackTau : releaseTau;
      const coeff = tau <= 0 ? 1 : 1 - Math.exp(-(dt || 0.016) / tau);
      const next = prev + (value - prev) * coeff;
      this._smoothState[key] = next;
      return next;
    }

    _syncGlobals(features) {
      if (!global) return;
      const ENGINE = global.ENGINE || (global.ENGINE = {});
      const rawBands = features.rawBands || features.bands || {};
      const onset = this._resolveOnset(features.onset);
      const smooth = Math.max(0, Math.min(1, Number(this.config.smoothing) || 0));
      const dt = features.dt || 1 / 60;
      const attackTau = smooth * 0.18;
      const releaseTau = smooth * 0.9;
      const smoothedBands = {};
      Object.keys(rawBands).forEach((name) => {
        smoothedBands[name] = this._smoothValue(`band:${name}`, rawBands[name] || 0, dt, attackTau, releaseTau);
      });
      const bands = FEATURES && FEATURES.focusBands
        ? FEATURES.focusBands(smoothedBands, this.config.bandFocus)
        : smoothedBands;
      const rmsNorm = this._smoothValue("rmsNorm", features.rmsNorm || 0, dt, attackTau, releaseTau);
      const tone = this._smoothValue("tone", features.tone || 0, dt, attackTau, releaseTau);
      const smoothOnset = this._smoothValue("onset", onset.value || 0, dt, attackTau * 0.45, releaseTau * 0.5);
      const smoothKick = this._smoothValue("kick", onset.kick || 0, dt, attackTau * 0.45, releaseTau * 0.5);

      ENGINE.features = features;
      ENGINE.bands = bands;
      ENGINE.rawBands = rawBands;
      ENGINE.onset = onset;
      ENGINE.cqt = features.cqt;
      ENGINE.cqtBands = features.cqtBands;
      ENGINE.cqtPeakHz = features.cqtPeakHz || 0;
      ENGINE.wavelet = features.wavelet;
      ENGINE.spectrum = features.spectrum;
      ENGINE.rms = features.rms || 0;
      ENGINE.rmsNorm = rmsNorm;
      ENGINE.rawRmsNorm = features.rmsNorm || 0;
      ENGINE.peak = features.peak || 0;
      ENGINE.centroidHz = features.centroidHz || 0;
      ENGINE.flatness = features.flatness || 0;
      ENGINE.zcr = features.zcr || 0;
      ENGINE.pitchHz = features.pitchHz || 0;
      ENGINE.voice = onset.voice || 0;
      ENGINE.activity = onset.activity || 0;
      ENGINE.kick = smoothKick;
      ENGINE.snare = onset.snare || 0;
      ENGINE.hat = onset.hat || 0;
      ENGINE.onsetSmooth = smoothOnset;
      ENGINE.bpm = (features.tempo && features.tempo.bpm) || 0;
      ENGINE.beat = (features.tempo && features.tempo.beat) || 0;
      ENGINE.tempoConfidence = (features.tempo && features.tempo.confidence) || 0;
      ENGINE.chroma = features.chroma || null;
      ENGINE.key = features.key || null;
      ENGINE.keyConfidence = (features.key && features.key.confidence) || 0;

      ENGINE.bandFocus = this.config.bandFocus;
      ENGINE.smoothBands = bands;
      ENGINE.smoothLevel = rmsNorm;
      ENGINE.smoothTone = tone;
      ENGINE.smoothOnset = smoothOnset;
      ENGINE.smoothKick = smoothKick;
      ENGINE.smooth = {
        bands,
        level: rmsNorm,
        tone,
        onset: smoothOnset,
        kick: smoothKick
      };

      // Legacy ENGINE fields: val was the bass amplitude, freq the
      // dominant pitch and tone the 0..1 colour position.
      ENGINE.val = bands.bass || 0;
      ENGINE.raw = features.rmsNorm || 0;
      ENGINE.freq = features.pitchHz || features.cqtPeakHz || 0;
      ENGINE.tone = tone;
      ENGINE.rawTone = features.tone || 0;

      const impulse = global.impulse || (global.impulse = {});
      const setImpulse = (name, value) => {
        const target = impulse[name];
        if (!target || typeof target !== "object") impulse[name] = { value: 0 };
        impulse[name].value = value;
      };
      impulse.value = smoothOnset;
      impulse.flux = onset.flux || 0;
      setImpulse("kick", smoothKick);
      setImpulse("snare", onset.snare || 0);
      setImpulse("hat", onset.hat || 0);
      setImpulse("voice", onset.voice || 0);
      setImpulse("beat", (features.tempo && features.tempo.beat) || 0);
      setImpulse("activity", onset.activity || 0);
      setImpulse("infra", smoothKick);
      setImpulse("sub", bands.sub || 0);
      setImpulse("bajo", bands.bass || 0);
      setImpulse("cuerpo", bands.lowMid || 0);
      setImpulse("medio", bands.mid || 0);
      setImpulse("agudo", bands.high || 0);
      setImpulse("superagudo", bands.air || 0);
      if (typeof impulse.band !== "function") {
        impulse.band = (name) => {
          const current = (global.ENGINE && global.ENGINE.bands) || {};
          return current[name] || 0;
        };
      }

      const BASS_STATE = global.BASS_STATE || (global.BASS_STATE = {});
      BASS_STATE.amp = bands.bass || 0;
      BASS_STATE.rawAmp = bands.bass || 0;
      BASS_STATE.freq = features.pitchHz || features.cqtPeakHz || 0;
      BASS_STATE.normFreq = features.tone || 0;
    }

    getRecordingAudioTrack() {
      return this.recordDest ? this.recordDest.stream.getAudioTracks()[0] : null;
    }

    getRecordingStream(canvas, fps) {
      const tracks = [];
      if (canvas && canvas.captureStream) {
        const canvasStream = canvas.captureStream(fps || 60);
        canvasStream.getVideoTracks().forEach((t) => tracks.push(t));
      }
      const audioTrack = this.getRecordingAudioTrack();
      if (audioTrack) tracks.push(audioTrack);
      return tracks.length ? new MediaStream(tracks) : null;
    }

    on(event, cb) {
      if (!this._listeners.has(event)) this._listeners.set(event, new Set());
      this._listeners.get(event).add(cb);
      return () => this.off(event, cb);
    }

    off(event, cb) {
      const set = this._listeners.get(event);
      if (set) set.delete(cb);
    }

    emit(event, payload) {
      const set = this._listeners.get(event);
      if (!set) return;
      set.forEach((cb) => {
        try {
          cb(payload);
        } catch (err) {
          // A listener must never break the audio loop.
          if (global.console) console.error(err);
        }
      });
    }

    dispose() {
      this.stop();
      this._disableWorker();
      if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
      if (this.audioCtx) {
        try {
          const closing = this.audioCtx.close();
          if (closing && typeof closing.catch === "function") closing.catch(() => {});
        } catch (err) {
          // Context already closed / unavailable.
        }
      }
      this.initialized = false;
      this.audioCtx = null;
      this.analyser = null;
      this.sourceNode = null;
      this.gainNode = null;
      this.liveHighpass = null;
      this.liveCompressor = null;
      this.recordDest = null;
      this.extractor = null;
      this._listeners.clear();
    }
  }

  const API = { AudioEngine, DEFAULT_CONFIG, emptyFeatures, nearestFftSize, merge };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (global) global.NoesisAudioEngine = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
