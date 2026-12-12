/*
 * NoesisWavelet — temporal analysis with wavelets.
 *
 *  • DWT (Haar, multi-level): O(N) and extremely good at locating
 *    transients/onsets in time. The detail coefficients spike exactly where
 *    an attack happens, which is what the FFT hides (it smears the attack
 *    across the whole window).
 *  • CWT (complex Morlet): a scalogram over a small set of scales. Used for
 *    musical texture/visualisation rather than onset timing.
 */
(function (global) {
  "use strict";

  const SQRT1_2 = Math.SQRT1_2;

  /**
   * Multi-level Haar DWT.
   * Returns per-level detail energies (level 1 = finest / highest frequency)
   * plus the final approximation.
   */
  function dwt(signal, levels) {
    const maxLevels = Math.max(1, Math.floor(levels || 4));
    let arr = Float32Array.from(signal);
    let n = arr.length;
    const out = { details: [], approx: arr, length: n };
    for (let level = 0; level < maxLevels; level += 1) {
      const half = Math.floor(n / 2);
      if (half < 1) break;
      const approx = new Float32Array(half);
      const detail = new Float32Array(half);
      let energy = 0;
      for (let i = 0; i < half; i += 1) {
        const a = arr[2 * i];
        const b = 2 * i + 1 < n ? arr[2 * i + 1] : 0;
        const ap = (a + b) * SQRT1_2;
        const de = (a - b) * SQRT1_2;
        approx[i] = ap;
        detail[i] = de;
        energy += de * de;
      }
      out.details.push({
        level: level + 1,
        energy: Math.sqrt(energy / half),
        detail
      });
      arr = approx;
      n = half;
    }
    out.approx = arr;
    return out;
  }

  /** Normalised transient score from DWT level-1 detail energy. */
  function transientScore(signal, levels) {
    const res = dwt(signal, levels || 3);
    if (!res.details.length) return 0;
    return res.details[0].energy;
  }

  const DEFAULTS = {
    sampleRate: 44100,
    scales: [2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64],
    omega0: 6,
    samples: 64,
    maxWindow: 256
  };

  class CWT {
    constructor(options) {
      const o = Object.assign({}, DEFAULTS, options || {});
      this.sampleRate = o.sampleRate;
      this.scales = Array.from(o.scales).filter((s) => s > 0).sort((a, b) => a - b);
      this.omega0 = o.omega0;
      this.samples = Math.max(4, Math.floor(o.samples));
      this.maxWindow = Math.max(16, Math.floor(o.maxWindow));
      this.wavelets = this.scales.map((scale) => this._makeWavelet(scale));
    }

    _makeWavelet(scale) {
      const width = Math.min(this.maxWindow, Math.ceil(6 * scale) | 1);
      const half = Math.floor(width / 2);
      const re = new Float32Array(width);
      const im = new Float32Array(width);
      let norm = 0;
      const prefactor = Math.pow(Math.PI, -0.25) / Math.sqrt(scale);
      for (let i = 0; i < width; i += 1) {
        const t = (i - half) / scale;
        const gauss = Math.exp(-0.5 * t * t);
        const phase = this.omega0 * t;
        re[i] = prefactor * gauss * Math.cos(phase);
        im[i] = prefactor * gauss * Math.sin(phase);
        norm += re[i] * re[i] + im[i] * im[i];
      }
      norm = norm > 1e-12 ? 1 / Math.sqrt(norm) : 1;
      for (let i = 0; i < width; i += 1) {
        re[i] *= norm;
        im[i] *= norm;
      }
      return { scale, re, im, width, half };
    }

    /**
     * Scalogram: for each scale, `samples` magnitude values evenly spaced
     * over the signal (temporal precision), plus the energy per scale.
     */
    compute(signal) {
      const n = signal.length;
      const cols = Math.min(this.samples, n);
      const energies = new Float32Array(this.scales.length);
      const scalogram = [];
      for (let s = 0; s < this.wavelets.length; s += 1) {
        const w = this.wavelets[s];
        const row = new Float32Array(cols);
        let energy = 0;
        for (let c = 0; c < cols; c += 1) {
          const center = Math.floor((c / Math.max(1, cols - 1)) * (n - 1));
          let sumRe = 0;
          let sumIm = 0;
          for (let k = 0; k < w.width; k += 1) {
            const idx = center + k - w.half;
            if (idx < 0 || idx >= n) continue;
            const x = signal[idx];
            sumRe += x * w.re[k];
            sumIm += x * w.im[k];
          }
          const mag = Math.hypot(sumRe, sumIm);
          row[c] = mag;
          energy += mag * mag;
        }
        energies[s] = cols ? Math.sqrt(energy / cols) : 0;
        scalogram.push(row);
      }
      return { scales: this.scales.slice(), energies, scalogram };
    }
  }

  const API = { dwt, transientScore, CWT };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (global) global.NoesisWavelet = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
