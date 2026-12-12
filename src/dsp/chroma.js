/*
 * NoesisChroma — chroma features + key estimation.
 *
 * CQT bins are folded into the 12 pitch classes, then correlated with the
 * Krumhansl–Kessler major/minor key profiles. The result is a lightweight
 * "tonality" signal that patches can use for colour, and a HUD readout.
 */
(function (global) {
  "use strict";

  const PITCH_CLASSES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  const MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));

  function pearson(a, b) {
    let ma = 0;
    let mb = 0;
    for (let i = 0; i < 12; i += 1) {
      ma += a[i];
      mb += b[i];
    }
    ma /= 12;
    mb /= 12;
    let num = 0;
    let va = 0;
    let vb = 0;
    for (let i = 0; i < 12; i += 1) {
      const da = a[i] - ma;
      const db = b[i] - mb;
      num += da * db;
      va += da * da;
      vb += db * db;
    }
    return num / (Math.sqrt(va * vb) + 1e-12);
  }

  class Chroma {
    constructor(options) {
      const o = options || {};
      this.minHz = o.minHz || 55;
      this.maxHz = o.maxHz || 5000;
    }

    compute(freqs, magnitudes) {
      const chroma = new Float32Array(12);
      if (!freqs || !magnitudes) return chroma;
      let total = 0;
      const n = Math.min(freqs.length, magnitudes.length);
      for (let i = 0; i < n; i += 1) {
        const f = freqs[i];
        if (f < this.minHz || f > this.maxHz) continue;
        const midi = 69 + 12 * Math.log2(f / 440);
        const pc = ((Math.round(midi) % 12) + 12) % 12;
        const w = magnitudes[i] * magnitudes[i];
        chroma[pc] += w;
        total += w;
      }
      if (total > 1e-12) {
        for (let i = 0; i < 12; i += 1) chroma[i] /= total;
      }
      return chroma;
    }

    /** Chroma directly from a linear FFT spectrum (sharper than CQT). */
    computeFromSpectrum(magnitudes, binHz) {
      const chroma = new Float32Array(12);
      if (!magnitudes || !binHz) return chroma;
      let total = 0;
      for (let i = 1; i < magnitudes.length; i += 1) {
        const f = i * binHz;
        if (f < this.minHz || f > this.maxHz) continue;
        const midi = 69 + 12 * Math.log2(f / 440);
        const pc = ((Math.round(midi) % 12) + 12) % 12;
        const w = magnitudes[i] * magnitudes[i];
        chroma[pc] += w;
        total += w;
      }
      if (total > 1e-12) {
        for (let i = 0; i < 12; i += 1) chroma[i] /= total;
      }
      return chroma;
    }

    estimateKey(chroma) {
      if (!chroma) return null;
      let energy = 0;
      for (let i = 0; i < 12; i += 1) energy += chroma[i];
      if (energy < 1e-9) return null;
      let best = { tonic: 0, mode: "major", score: -Infinity };
      let second = -Infinity;
      for (let tonic = 0; tonic < 12; tonic += 1) {
        const rotatedMajor = new Float32Array(12);
        const rotatedMinor = new Float32Array(12);
        for (let i = 0; i < 12; i += 1) {
          rotatedMajor[i] = MAJOR[(i - tonic + 12) % 12];
          rotatedMinor[i] = MINOR[(i - tonic + 12) % 12];
        }
        const scoreMajor = pearson(chroma, rotatedMajor);
        const scoreMinor = pearson(chroma, rotatedMinor);
        if (scoreMajor > best.score) {
          second = best.score;
          best = { tonic, mode: "major", score: scoreMajor };
        } else if (scoreMajor > second) {
          second = scoreMajor;
        }
        if (scoreMinor > best.score) {
          second = best.score;
          best = { tonic, mode: "minor", score: scoreMinor };
        } else if (scoreMinor > second) {
          second = scoreMinor;
        }
      }
      return {
        tonic: best.tonic,
        mode: best.mode,
        name: `${PITCH_CLASSES[best.tonic]} ${best.mode}`,
        confidence: clamp(best.score, 0, 1),
        margin: clamp(best.score - second, 0, 1)
      };
    }
  }

  const API = { Chroma, PITCH_CLASSES, MAJOR, MINOR, pearson };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (global) global.NoesisChroma = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
