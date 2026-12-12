/*
 * NoesisFFT — small, dependency-free radix-2 FFT.
 *
 * Used by the unified audio engine for spectrum analysis, spectral flux
 * (onset detection) and as a fallback for pitch tracking. It also works in
 * Node.js so the DSP pipeline can be unit-tested without a browser.
 */
(function (global) {
  "use strict";

  function nextPow2(n) {
    let p = 1;
    while (p < n) p <<= 1;
    return p;
  }

  const windowCache = new Map();

  function hannWindow(n) {
    if (windowCache.has(n)) return windowCache.get(n);
    const w = new Float32Array(n);
    if (n <= 1) {
      if (n === 1) w[0] = 1;
    } else {
      for (let i = 0; i < n; i += 1) {
        w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1));
      }
    }
    windowCache.set(n, w);
    return w;
  }

  /** In-place complex FFT. `re` and `im` must have the same power-of-two length. */
  function fft(re, im) {
    const n = re.length;
    if (n <= 1) return;
    if ((n & (n - 1)) !== 0) {
      throw new Error("NoesisFFT.fft: length must be a power of two");
    }

    for (let i = 1, j = 0; i < n; i += 1) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let tmp = re[i];
        re[i] = re[j];
        re[j] = tmp;
        tmp = im[i];
        im[i] = im[j];
        im[j] = tmp;
      }
    }

    for (let len = 2; len <= n; len <<= 1) {
      const ang = (-2 * Math.PI) / len;
      const wLenRe = Math.cos(ang);
      const wLenIm = Math.sin(ang);
      const half = len >> 1;
      for (let i = 0; i < n; i += len) {
        let wRe = 1;
        let wIm = 0;
        for (let j = 0; j < half; j += 1) {
          const uRe = re[i + j];
          const uIm = im[i + j];
          const vRe = re[i + j + half] * wRe - im[i + j + half] * wIm;
          const vIm = re[i + j + half] * wIm + im[i + j + half] * wRe;
          re[i + j] = uRe + vRe;
          im[i + j] = uIm + vIm;
          re[i + j + half] = uRe - vRe;
          im[i + j + half] = uIm - vIm;
          const nwRe = wRe * wLenRe - wIm * wLenIm;
          wIm = wRe * wLenIm + wIm * wLenRe;
          wRe = nwRe;
        }
      }
    }
  }

  /**
   * Hann-windowed magnitude spectrum of a real signal.
   *
   * Returns linear magnitudes normalised so a full-scale sine has magnitude ≈ 1.
   * `binHz` is only meaningful when sampleRate is provided.
   */
  function magnitude(signal, sampleRate) {
    const n = signal.length;
    if (!n) {
      return { magnitudes: new Float32Array(0), fftSize: 0, binHz: 0 };
    }
    const N = nextPow2(n);
    const re = new Float32Array(N);
    const im = new Float32Array(N);
    const w = hannWindow(n);
    let wsum = 0;
    for (let i = 0; i < n; i += 1) {
      re[i] = signal[i] * w[i];
      wsum += w[i];
    }
    fft(re, im);
    const half = N >> 1;
    const magnitudes = new Float32Array(half);
    const norm = wsum > 1e-12 ? 2 / wsum : 0;
    for (let i = 0; i < half; i += 1) {
      magnitudes[i] = norm * Math.hypot(re[i], im[i]);
    }
    return {
      magnitudes,
      fftSize: N,
      binHz: sampleRate ? sampleRate / N : 0
    };
  }

  function rms(signal) {
    const n = signal.length;
    if (!n) return 0;
    let sum = 0;
    for (let i = 0; i < n; i += 1) sum += signal[i] * signal[i];
    return Math.sqrt(sum / n);
  }

  function zeroCrossingRate(signal) {
    const n = signal.length;
    if (n < 2) return 0;
    let crossings = 0;
    for (let i = 1; i < n; i += 1) {
      if ((signal[i - 1] < 0 && signal[i] >= 0) || (signal[i - 1] >= 0 && signal[i] < 0)) {
        crossings += 1;
      }
    }
    return crossings / (n - 1);
  }

  const API = { nextPow2, hannWindow, fft, magnitude, rms, zeroCrossingRate };

  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (global) global.NoesisFFT = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
