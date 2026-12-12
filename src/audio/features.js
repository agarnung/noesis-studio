/*
 * NoesisFeatures — the unified feature extractor.
 *
 * Takes a block of time-domain samples and returns a single, stable
 * `features` object containing:
 *
 *   fft      linear spectrum + bin size
 *   bands    sub / bass / lowMid / mid / highMid / high / air (0..1)
 *   cqt      constant-Q magnitudes, per-band energies and peak note
 *   wavelet  DWT detail energies (transients) + CWT scalogram
 *   onset    onset / kick / snare / hat / voice / activity (0..1)
 *   pitch    YIN f0 (Hz) + confidence
 *   rms, peak, zcr, centroidHz, flatness, tone
 *
 * The extractor is pure (no AudioContext) and is unit-tested in Node.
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

  const FFT = resolve("NoesisFFT", "../dsp/fft.js");
  const CQT = resolve("NoesisCQT", "../dsp/cqt.js");
  const WAVELET = resolve("NoesisWavelet", "../dsp/wavelet.js");
  const Pitch = resolve("NoesisPitch", "../dsp/pitch.js");
  const Onset = resolve("NoesisOnset", "../dsp/onset.js");
  const Tempo = resolve("NoesisTempo", "../dsp/tempo.js");
  const Chroma = resolve("NoesisChroma", "../dsp/chroma.js");

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
  const map = (v, a, b, c, d) => ((v - a) * (d - c)) / (b - a) + c;
  const dbNorm = (db, dbMin, dbMax) => clamp(map(db, dbMin, dbMax, 0, 1), 0, 1);
  const magToDb = (mag) => 20 * Math.log10(Math.max(1e-8, mag));

  const DEFAULT_ONSET = {
    sensitivity: 1.6,
    historySize: 43,
    cooldown: 0.12,
    decay: 0.90,
    bassSensitivity: 1.8,
    bassCooldown: 0.12,
    bassDecay: 0.88,
    minFlux: 0.015,
    minBass: 0.02
  };

  const DEFAULT_BANDS = {
    sub: [20, 60],
    bass: [60, 120],
    lowMid: [120, 400],
    mid: [400, 1200],
    highMid: [1200, 4000],
    high: [4000, 12000],
    air: [12000, 20000]
  };

  const BAND_FOCUS = {
    balanced: { sub: 1, bass: 1, lowMid: 1, mid: 1, highMid: 1, high: 1, air: 1 },
    bass: { sub: 1.15, bass: 1.85, lowMid: 1.25, mid: 0.8, highMid: 0.5, high: 0.45, air: 0.4 },
    mid: { sub: 0.5, bass: 0.8, lowMid: 1.25, mid: 1.7, highMid: 1.25, high: 0.8, air: 0.6 },
    treble: { sub: 0.3, bass: 0.45, lowMid: 0.7, mid: 1.0, highMid: 1.45, high: 1.85, air: 1.9 },
    voice: { sub: 0.4, bass: 0.6, lowMid: 1.35, mid: 1.7, highMid: 1.25, high: 0.8, air: 0.5 },
    sub: { sub: 1.9, bass: 1.5, lowMid: 1.0, mid: 0.5, highMid: 0.3, high: 0.2, air: 0.1 },
    brillo: { sub: 0.15, bass: 0.25, lowMid: 0.5, mid: 0.8, highMid: 1.4, high: 1.9, air: 2.0 }
  };

  function focusBands(bands, focus) {
    const weights = BAND_FOCUS[focus] || BAND_FOCUS.balanced;
    const out = {};
    Object.keys(bands || {}).forEach((name) => {
      const value = Number(bands[name]) || 0;
      const weight = weights[name] == null ? 1 : weights[name];
      // Keep headroom above 1 so strong bass still has dynamic range.
      out[name] = clamp(value * weight, 0, 2);
    });
    return out;
  }

  const DEFAULT_CONFIG = {
    sampleRate: 44100,
    fftSize: 8192,
    bandAgc: 0.2,
    dbMin: -70,
    dbMax: -10,
    bands: DEFAULT_BANDS,
    cqt: {
      enabled: true,
      fmin: 32.7,
      fmax: 4186,
      binsPerOctave: 12,
      cycles: 4,
      maxKernel: 4096
    },
    wavelet: {
      enabled: true,
      dwtLevels: 4,
      cwt: {
        scales: [2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64],
        omega0: 6,
        samples: 48,
        maxWindow: 192
      }
    },
    pitch: {
      enabled: true,
      minHz: 55,
      maxHz: 2500
    },
    onset: Object.assign({}, DEFAULT_ONSET, (Onset && Onset.DEFAULTS) || {}),
    tempo: Object.assign({ enabled: true }, (Tempo && Tempo.DEFAULTS) || {}),
    chroma: { enabled: true, minHz: 55, maxHz: 5000 }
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

  class FeatureExtractor {
    constructor(options) {
      this.config = merge(DEFAULT_CONFIG, options || {});
      this.sampleRate = this.config.sampleRate;
      this.fftSize = this.config.fftSize;
      this.bands = this.config.bands;
      this.bandAgc = Math.max(0, Math.min(1, Number(this.config.bandAgc) || 0));
      this.bandPeaks = {};
      this.prevMagnitudes = null;
      this.lastOnset = 0;

      this.cqt = this.config.cqt && this.config.cqt.enabled && CQT
        ? new CQT(Object.assign({}, this.config.cqt, { sampleRate: this.sampleRate }))
        : null;
      this.cwt = this.config.wavelet && this.config.wavelet.enabled && WAVELET
        ? new WAVELET.CWT(Object.assign({}, this.config.wavelet.cwt, { sampleRate: this.sampleRate }))
        : null;
      this.pitch = this.config.pitch && this.config.pitch.enabled && Pitch
        ? new Pitch(this.config.pitch)
        : null;
      this.tempo = this.config.tempo && this.config.tempo.enabled && Tempo
        ? new Tempo.TempoTracker(this.config.tempo)
        : null;
      this.chroma = this.config.chroma && this.config.chroma.enabled && Chroma
        ? new Chroma.Chroma(this.config.chroma)
        : null;
      this.onset = Onset ? new Onset.OnsetDetector(this.config.onset) : null;
    }

    configure(options) {
      this.config = merge(this.config, options || {});
      this.sampleRate = this.config.sampleRate;
      this.fftSize = this.config.fftSize;
      this.bands = this.config.bands;
      this.bandAgc = Math.max(0, Math.min(1, Number(this.config.bandAgc) || 0));
      this.bandPeaks = {};
      if (this.config.cqt && this.config.cqt.enabled && CQT) {
        this.cqt = new CQT(Object.assign({}, this.config.cqt, { sampleRate: this.sampleRate }));
      } else {
        this.cqt = null;
      }
      if (this.config.wavelet && this.config.wavelet.enabled && WAVELET) {
        this.cwt = new WAVELET.CWT(Object.assign({}, this.config.wavelet.cwt, { sampleRate: this.sampleRate }));
      } else {
        this.cwt = null;
      }
      if (this.config.pitch && this.config.pitch.enabled && Pitch) {
        this.pitch = new Pitch(this.config.pitch);
      } else {
        this.pitch = null;
      }
      if (this.config.tempo && this.config.tempo.enabled && Tempo) {
        this.tempo = new Tempo.TempoTracker(this.config.tempo);
      } else {
        this.tempo = null;
      }
      if (this.config.chroma && this.config.chroma.enabled && Chroma) {
        this.chroma = new Chroma.Chroma(this.config.chroma);
      } else {
        this.chroma = null;
      }
      if (Onset) {
        this.onset = new Onset.OnsetDetector(this.config.onset);
      }
    }

    _bandValue(magnitudes, binHz, range) {
      const i0 = Math.max(1, Math.floor(range[0] / binHz));
      const i1 = Math.min(magnitudes.length - 1, Math.ceil(range[1] / binHz));
      if (i1 < i0) return 0;
      let sum = 0;
      let count = 0;
      for (let i = i0; i <= i1; i += 1) {
        sum += magnitudes[i] * magnitudes[i];
        count += 1;
      }
      const mag = count ? Math.sqrt(sum / count) : 0;
      return dbNorm(magToDb(mag), this.config.dbMin, this.config.dbMax);
    }

    _bandsFrom(magnitudes, binHz) {
      const out = {};
      Object.keys(this.bands).forEach((name) => {
        out[name] = this._bandValue(magnitudes, binHz, this.bands[name]);
      });
      return out;
    }

    _agcBands(rawBands) {
      if (!this.bandAgc) return Object.assign({}, rawBands);
      // Soft upward expansion: quiet bands are lifted without the slow
      // peak-following drift that made the visuals "stop moving".
      const out = {};
      Object.keys(rawBands).forEach((name) => {
        const raw = Number(rawBands[name]) || 0;
        const lift = this.bandAgc * 0.5 * (1 - raw) * (1 - raw);
        out[name] = clamp(raw + lift, 0, 2);
      });
      return out;
    }

    process(timeDomain, now) {
      const sampleRate = this.sampleRate;
      const n = timeDomain.length;
      const fft = FFT.magnitude(timeDomain, sampleRate);
      const magnitudes = fft.magnitudes;
      const binHz = fft.binHz || sampleRate / Math.max(1, fft.fftSize);
      const rawBands = this._bandsFrom(magnitudes, binHz);
      const bands = this._agcBands(rawBands);

      let sumSq = 0;
      let peak = 0;
      for (let i = 0; i < n; i += 1) {
        const v = timeDomain[i];
        sumSq += v * v;
        const abs = Math.abs(v);
        if (abs > peak) peak = abs;
      }
      const rms = Math.sqrt(sumSq / Math.max(1, n));
      const rmsNorm = dbNorm(magToDb(rms), this.config.dbMin, this.config.dbMax);
      const zcr = FFT.zeroCrossingRate(timeDomain);

      let weighted = 0;
      let total = 0;
      let logSum = 0;
      let count = 0;
      const flatMaxBin = Math.min(magnitudes.length, Math.ceil(16000 / binHz));
      for (let i = 1; i < magnitudes.length; i += 1) {
        const m = magnitudes[i];
        weighted += i * binHz * m;
        total += m;
        if (i < flatMaxBin) {
          logSum += Math.log(m + 1e-8);
          count += 1;
        }
      }
      const centroidHz = total > 1e-8 ? weighted / total : 0;
      const arithmetic = total / Math.max(1, magnitudes.length);
      const geometric = count ? Math.exp(logSum / count) : 0;
      const flatness = arithmetic > 1e-8 ? clamp(geometric / arithmetic, 0, 1) : 0;

      let cqtResult = null;
      let cqtBands = null;
      let cqtPeakHz = 0;
      if (this.cqt) {
        const cqtMag = this.cqt.compute(timeDomain);
        cqtBands = {};
        Object.keys(this.bands).forEach((name) => {
          const range = this.bands[name];
          cqtBands[name] = dbNorm(magToDb(this.cqt.bandEnergy(cqtMag, range[0], range[1])), this.config.dbMin, this.config.dbMax);
        });
        const peakIndex = this.cqt.peakIndex(cqtMag, 40, 4000);
        cqtPeakHz = peakIndex >= 0 ? this.cqt.freqs[peakIndex] : 0;
        cqtResult = {
          magnitudes: cqtMag,
          freqs: this.cqt.freqs,
          peakHz: cqtPeakHz
        };
      }

      let dwt = null;
      let cwt = null;
      let transient = 0;
      if (this.config.wavelet && this.config.wavelet.enabled && WAVELET) {
        dwt = WAVELET.dwt(timeDomain, this.config.wavelet.dwtLevels);
        transient = clamp(dwt.details.length ? dwt.details[0].energy * 2 : 0, 0, 1);
        if (this.cwt) cwt = this.cwt.compute(timeDomain);
      }

      const onset = this.onset
        ? this.onset.update({
          magnitudes,
          bands: rawBands,
          rmsNorm,
          zcr,
          flatness,
          now: now || 0
        })
        : {
          value: 0, flux: 0, bass: 0, kick: 0, snare: 0, hat: 0, voice: 0, activity: 0
        };

      const tempo = this.tempo
        ? this.tempo.update(onset.value || 0, now || 0)
        : { bpm: 0, confidence: 0, beat: 0, interval: 0, phase: 0 };

      const chroma = this.chroma
        ? this.chroma.computeFromSpectrum(magnitudes, binHz)
        : null;
      const key = chroma ? this.chroma.estimateKey(chroma) : null;

      let pitchHz = 0;
      if (this.pitch) {
        pitchHz = this.pitch.estimate(timeDomain, sampleRate);
        if (!pitchHz && cqtPeakHz) pitchHz = cqtPeakHz;
      } else if (cqtPeakHz) {
        pitchHz = cqtPeakHz;
      }

      const tone = pitchHz
        ? clamp(Math.log2(pitchHz / 55) / Math.log2(2000 / 55), 0, 1)
        : 0;

      return {
        time: now || 0,
        rms,
        peak,
        rmsNorm,
        zcr,
        centroidHz,
        flatness,
        tone,
        pitchHz,
        bands,
        rawBands,
        cqt: cqtResult,
        cqtBands,
        cqtPeakHz,
        wavelet: {
          dwt,
          cwt,
          transient
        },
        onset: Object.assign({ transient }, onset),
        tempo,
        chroma,
        key,
        spectrum: magnitudes,
        binHz,
        fftSize: fft.fftSize,
        sampleRate
      };
    }
  }

  const API = { FeatureExtractor, DEFAULT_CONFIG, DEFAULT_BANDS, BAND_FOCUS, focusBands, dbNorm, magToDb, merge };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (global) global.NoesisFeatures = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
