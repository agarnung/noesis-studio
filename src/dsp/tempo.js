/*
 * NoesisTempo — BPM / beat tracker.
 *
 * A fixed-rate onset envelope (100 Hz) is autocorrelated over the lags that
 * correspond to 60–180 BPM. The strongest normalised correlation gives the
 * tempo; onsets that arrive after ~60 % of the current beat interval emit a
 * `beat` pulse. This is intentionally lightweight enough to run at 60 fps.
 */
(function (global) {
  "use strict";

  const DEFAULTS = {
    rate: 100,
    historySeconds: 6,
    minBpm: 60,
    maxBpm: 180,
    bpmSmoothing: 0.82,
    beatDecay: 0.86,
    minOnset: 0.15,
    minConfidence: 0.35
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));

  class TempoTracker {
    constructor(options) {
      const o = Object.assign({}, DEFAULTS, options || {});
      this.rate = Math.max(20, o.rate);
      this.historySeconds = Math.max(2, o.historySeconds);
      this.minBpm = Math.max(20, o.minBpm);
      this.maxBpm = Math.max(this.minBpm + 1, o.maxBpm);
      this.bpmSmoothing = clamp(o.bpmSmoothing, 0, 0.99);
      this.beatDecay = clamp(o.beatDecay, 0, 0.99);
      this.minOnset = o.minOnset;
      this.minConfidence = o.minConfidence;

      this.grid = new Float32Array(Math.round(this.rate * this.historySeconds));
      this.lastNow = 0;
      this.bpm = 0;
      this.confidence = 0;
      this.beat = 0;
      this.beatInterval = 0;
      this.lastBeat = -Infinity;
    }

    reset() {
      this.grid.fill(0);
      this.lastNow = 0;
      this.bpm = 0;
      this.confidence = 0;
      this.beat = 0;
      this.beatInterval = 0;
      this.lastBeat = -Infinity;
    }

    _advance(onset, now) {
      if (!Number.isFinite(now)) return;
      if (!this.lastNow) {
        this.lastNow = now;
        return;
      }
      if (now < this.lastNow - 0.05) {
        // Audio loop / seek backwards: start a fresh tempo analysis.
        this.grid.fill(0);
        this.lastNow = now;
        this.bpm = 0;
        this.confidence = 0;
        this.beat = 0;
        this.beatInterval = 0;
        this.lastBeat = -Infinity;
        return;
      }
      let steps = Math.round((now - this.lastNow) * this.rate);
      if (steps <= 0) return;
      const len = this.grid.length;
      if (steps >= len) {
        this.grid.fill(0);
        this.grid[len - 1] = onset;
        this.lastNow = now;
        return;
      }
      this.grid.copyWithin(0, steps);
      this.grid.fill(0, len - steps, len);
      this.grid[len - 1] = onset;
      this.lastNow += steps / this.rate;
    }

    _corr(lag) {
      const grid = this.grid;
      const n = grid.length;
      if (lag >= n) return 0;
      let sum = 0;
      let e1 = 0;
      let e2 = 0;
      for (let i = lag; i < n; i += 1) {
        const a = grid[i];
        const b = grid[i - lag];
        sum += a * b;
        e1 += a * a;
        e2 += b * b;
      }
      return sum / (Math.sqrt(e1 * e2) + 1e-12);
    }

    _autocorrelation() {
      const n = this.grid.length;
      const lagMin = Math.max(2, Math.round((this.rate * 60) / this.maxBpm));
      const lagMax = Math.min(n - 2, Math.round((this.rate * 60) / this.minBpm));
      if (lagMax <= lagMin) return { lag: 0, corr: 0, score: 0 };

      let bestLag = 0;
      let bestCorr = 0;
      let bestScore = 0;
      for (let lag = lagMin; lag <= lagMax; lag += 1) {
        const c1 = this._corr(lag);
        // Harmonic summation avoids the classic half/double-tempo error.
        const c2 = lag * 2 < n ? this._corr(lag * 2) : 0;
        const c3 = lag * 3 < n ? this._corr(lag * 3) : 0;
        const harm = c1 + 0.5 * c2 + 0.25 * c3;
        const bpm = (this.rate * 60) / lag;
        const prior = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 120) / 0.5, 2));
        const score = harm * prior;
        if (score > bestScore) {
          bestScore = score;
          bestCorr = c1;
          bestLag = lag;
        }
      }
      return { lag: bestLag, corr: bestCorr, score: bestScore };
    }

    update(onset, now) {
      this.beat *= this.beatDecay;
      this._advance(onset, now);
      const { lag, score } = this._autocorrelation();

      if (lag > 0 && score > this.minConfidence) {
        const rawBpm = clamp((this.rate * 60) / lag, this.minBpm, this.maxBpm);
        this.bpm = this.bpm
          ? this.bpm * this.bpmSmoothing + rawBpm * (1 - this.bpmSmoothing)
          : rawBpm;
        this.confidence = clamp((score - this.minConfidence) * 1.6, 0, 1);
        this.beatInterval = 60 / this.bpm;
      } else {
        this.bpm *= 0.96;
        this.confidence *= 0.9;
        if (this.bpm < this.minBpm) this.bpm = 0;
      }

      if (
        this.bpm > 0 &&
        onset > this.minOnset &&
        now - this.lastBeat >= this.beatInterval * 0.55
      ) {
        this.beat = 1;
        this.lastBeat = now;
      }

      const phase = this.beatInterval
        ? clamp((now - this.lastBeat) / this.beatInterval, 0, 1)
        : 0;

      return {
        bpm: this.bpm,
        confidence: this.confidence,
        beat: this.beat,
        interval: this.beatInterval,
        phase
      };
    }
  }

  const API = { TempoTracker, DEFAULTS };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (global) global.NoesisTempo = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
