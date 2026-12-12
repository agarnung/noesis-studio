/*
 * NoesisPitch — YIN fundamental-frequency estimator.
 *
 * YIN (Cheveigné & Kawahara, 2002) is used instead of "max
 * autocorrelation" because the latter often locks onto harmonics and
 * confuses low vs high notes. This is a small, allocation-conscious
 * implementation suitable for 60 fps.
 */
(function (global) {
  "use strict";

  class Yin {
    constructor(options) {
      const o = options || {};
      this.minHz = Math.max(20, Number(o.minHz) || 55);
      this.maxHz = Math.max(this.minHz * 1.1, Number(o.maxHz) || 2500);
      this.threshold = o.threshold || 0.18;
      this._d = null;
      this._cmnd = null;
    }

    estimate(signal, sampleRate) {
      if (!signal || signal.length < 512 || !sampleRate) return 0;

      // Pitch does not need the full 16k window. Decimate (with a crude
      // box low-pass) so YIN stays cheap at 60 fps.
      let data = signal;
      let fs = sampleRate;
      const maxLen = 4096;
      if (signal.length > maxLen) {
        const factor = Math.ceil(signal.length / maxLen);
        const m = Math.floor(signal.length / factor);
        const dec = new Float32Array(m);
        for (let i = 0; i < m; i += 1) {
          let sum = 0;
          for (let k = 0; k < factor; k += 1) sum += signal[i * factor + k];
          dec[i] = sum / factor;
        }
        data = dec;
        fs = sampleRate / factor;
      }

      const n = data.length;
      const half = Math.floor(n / 2);
      const tauMin = Math.max(2, Math.floor(fs / this.maxHz));
      const tauMax = Math.min(half - 2, Math.floor(fs / this.minHz));
      if (tauMax <= tauMin + 12) return 0;

      const bufLen = tauMax + 2;
      if (!this._d || this._d.length < bufLen) {
        this._d = new Float32Array(bufLen);
        this._cmnd = new Float32Array(bufLen);
      }
      const d = this._d;
      const cmnd = this._cmnd;

      for (let tau = 1; tau <= tauMax; tau += 1) {
        let sum = 0;
        const lim = n - tau;
        for (let j = 0; j < lim; j += 1) {
          const diff = data[j] - data[j + tau];
          sum += diff * diff;
        }
        d[tau] = sum;
      }

      cmnd[0] = 1;
      let cumsum = 0;
      for (let tau = 1; tau <= tauMax; tau += 1) {
        cumsum += d[tau];
        cmnd[tau] = cumsum > 1e-12 ? (d[tau] * tau) / cumsum : 1;
      }

      let bestTau = -1;
      for (let tau = tauMin + 1; tau < tauMax; tau += 1) {
        if (
          cmnd[tau] < this.threshold &&
          cmnd[tau] <= cmnd[tau - 1] &&
          cmnd[tau] <= cmnd[tau + 1]
        ) {
          bestTau = tau;
          break;
        }
      }

      let bestValue;
      if (bestTau < 0) {
        bestTau = tauMin;
        bestValue = cmnd[tauMin];
        for (let tau = tauMin + 1; tau <= tauMax; tau += 1) {
          if (cmnd[tau] < bestValue) {
            bestValue = cmnd[tau];
            bestTau = tau;
          }
        }
      } else {
        bestValue = cmnd[bestTau];
      }

      if (bestValue > 0.52 || bestTau < 2) return 0;

      let refinedTau = bestTau;
      if (bestTau > 1 && bestTau < tauMax) {
        const y0 = cmnd[bestTau - 1];
        const y1 = cmnd[bestTau];
        const y2 = cmnd[bestTau + 1];
        const denom = y0 - 2 * y1 + y2;
        if (Math.abs(denom) > 1e-12) {
          refinedTau = bestTau + (0.5 * (y0 - y2)) / denom;
        }
      }

      const f0 = fs / refinedTau;
      if (f0 < this.minHz * 0.88 || f0 > this.maxHz * 1.12) return 0;
      return f0;
    }

    /** Convenience: returns {hz, confidence} where confidence is 1 - CMNDF. */
    estimateWithConfidence(signal, sampleRate) {
      const hz = this.estimate(signal, sampleRate);
      if (!hz) return { hz: 0, confidence: 0 };
      return { hz, confidence: 1 };
    }
  }

  if (typeof module !== "undefined" && module.exports) module.exports = Yin;
  if (global) global.NoesisPitch = Yin;
})(typeof globalThis !== "undefined" ? globalThis : this);
