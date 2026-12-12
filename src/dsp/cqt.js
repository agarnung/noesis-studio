/*
 * NoesisCQT — Constant-Q Transform (direct, kernel-based).
 *
 * A true constant-Q transform uses longer analysis windows for lower
 * frequencies. This implementation pre-computes complex Hann-windowed kernels
 * for logarithmically spaced bins, so the runtime cost is one dot product per
 * bin per frame. Kernel length is capped (`maxKernel`) to keep it real-time
 * friendly; that trades a little low-frequency selectivity for predictable CPU.
 *
 * Why CQT instead of FFT for music?
 *  - Bin centres follow musical pitch (default 12 bins/octave), so a semitone
 *    occupies the same number of bins in every octave.
 *  - The low end (bass, kick, sub) gets much finer resolution than a linear
 *    FFT with the same number of points.
 */
(function (global) {
  "use strict";

  const DEFAULTS = {
    fmin: 32.7,
    fmax: 4186.0,
    binsPerOctave: 12,
    cycles: 4,
    maxKernel: 4096,
    minKernel: 16,
    sampleRate: 44100
  };

  class CQT {
    constructor(options) {
      const o = Object.assign({}, DEFAULTS, options || {});
      this.sampleRate = o.sampleRate;
      this.fmin = Math.max(1, o.fmin);
      this.fmax = Math.max(this.fmin + 1, o.fmax);
      this.binsPerOctave = Math.max(1, Math.round(o.binsPerOctave));
      this.cycles = Math.max(1, o.cycles);
      this.maxKernel = Math.max(32, Math.floor(o.maxKernel));
      this.minKernel = Math.max(4, Math.floor(o.minKernel));
      this.freqs = [];
      this.kernels = [];
      this._build();
    }

    _build() {
      const { sampleRate, fmin, fmax, binsPerOctave, cycles, maxKernel, minKernel } = this;
      const count = Math.ceil(binsPerOctave * Math.log2(fmax / fmin)) + 1;
      for (let k = 0; k < count; k += 1) {
        const freq = fmin * Math.pow(2, k / binsPerOctave);
        if (freq > fmax * 1.0001) break;
        let len = Math.round((cycles * sampleRate) / freq);
        len = Math.max(minKernel, Math.min(maxKernel, len));
        const re = new Float32Array(len);
        const im = new Float32Array(len);
        let wsum = 0;
        for (let n = 0; n < len; n += 1) {
          const w = len > 1 ? 0.5 - 0.5 * Math.cos((2 * Math.PI * n) / (len - 1)) : 1;
          const phase = (2 * Math.PI * freq * n) / sampleRate;
          re[n] = w * Math.cos(phase);
          im[n] = -w * Math.sin(phase);
          wsum += w;
        }
        const norm = wsum > 1e-12 ? 2 / wsum : 0;
        this.freqs.push(freq);
        this.kernels.push({ re, im, len, norm, freq });
      }
    }

    get length() {
      return this.freqs.length;
    }

    /** Magnitudes for the most recent samples of `signal`. */
    compute(signal) {
      const n = signal.length;
      const out = new Float32Array(this.kernels.length);
      for (let k = 0; k < this.kernels.length; k += 1) {
        const kernel = this.kernels[k];
        const len = kernel.len;
        const start = Math.max(0, n - len);
        const avail = n - start;
        let sumRe = 0;
        let sumIm = 0;
        for (let i = 0; i < avail; i += 1) {
          const x = signal[start + i];
          sumRe += x * kernel.re[i];
          sumIm += x * kernel.im[i];
        }
        out[k] = kernel.norm * Math.hypot(sumRe, sumIm);
      }
      return out;
    }

    computeDb(signal) {
      const mag = this.compute(signal);
      const db = new Float32Array(mag.length);
      for (let i = 0; i < mag.length; i += 1) {
        db[i] = 20 * Math.log10(Math.max(1e-8, mag[i]));
      }
      return db;
    }

    /** Index of the strongest bin inside [minHz, maxHz]. */
    peakIndex(mag, minHz, maxHz) {
      let best = -1;
      let bestValue = 1e-12;
      for (let i = 0; i < this.freqs.length; i += 1) {
        const f = this.freqs[i];
        if (f < minHz || f > maxHz) continue;
        if (mag[i] > bestValue) {
          bestValue = mag[i];
          best = i;
        }
      }
      return best;
    }

    /** Energy (RMS of magnitudes) inside a frequency band. */
    bandEnergy(mag, minHz, maxHz) {
      let sum = 0;
      let count = 0;
      for (let i = 0; i < this.freqs.length; i += 1) {
        const f = this.freqs[i];
        if (f < minHz || f > maxHz) continue;
        const v = mag[i];
        sum += v * v;
        count += 1;
      }
      return count ? Math.sqrt(sum / count) : 0;
    }

    /** Bin index nearest to a frequency (useful for note → colour mapping). */
    nearestIndex(hz) {
      let best = 0;
      let bestDiff = Infinity;
      for (let i = 0; i < this.freqs.length; i += 1) {
        const d = Math.abs(this.freqs[i] - hz);
        if (d < bestDiff) {
          bestDiff = d;
          best = i;
        }
      }
      return best;
    }
  }

  if (typeof module !== "undefined" && module.exports) module.exports = CQT;
  if (global) global.NoesisCQT = CQT;
})(typeof globalThis !== "undefined" ? globalThis : this);
