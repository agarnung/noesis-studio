/*
 * NoesisOnset — onset / transient / VAD detector.
 *
 * This is the "VAD-like" layer requested for the visuals: instead of only
 * knowing how loud the bass is, we detect *when* something happens.
 *
 * Signals used:
 *  - Spectral flux (positive difference of consecutive magnitude spectra)
 *    with an adaptive median threshold → generic onset.
 *  - Low-band energy rise (sub + bass) → kick / "golpe gordo".
 *  - Mid-band flux → snare.
 *  - High-band energy + zero-crossing rate → hat.
 *  - Energy + ZCR + spectral flatness → voice activity (VAD-ish).
 *
 * Every detector has a cooldown and an exponential decay, so patches can use
 * `impulse.value`, `impulse.infra.value`, `impulse.sub.value`… exactly like
 * the legacy framework did.
 */
(function (global) {
  "use strict";

  function median(values) {
    if (!values.length) return 0;
    const sorted = values.slice().sort((a, b) => a - b);
    const mid = sorted.length >> 1;
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) * 0.5;
  }

  const DEFAULTS = {
    sensitivity: 1.6,
    historySize: 43,
    cooldown: 0.12,
    decay: 0.90,
    bassSensitivity: 1.8,
    bassCooldown: 0.12,
    bassDecay: 0.88,
    minFlux: 0.015,
    minBass: 0.02,
    hysteresis: 0.65
  };

  class OnsetDetector {
    constructor(options) {
      const o = Object.assign({}, DEFAULTS, options || {});
      this.sensitivity = o.sensitivity;
      this.historySize = Math.max(3, Math.floor(o.historySize));
      this.cooldown = o.cooldown;
      this.decay = o.decay;
      this.bassSensitivity = o.bassSensitivity;
      this.bassCooldown = o.bassCooldown;
      this.bassDecay = o.bassDecay;
      this.minFlux = o.minFlux;
      this.minBass = o.minBass;
      this.hysteresis = Math.max(0.1, Math.min(0.95, Number(o.hysteresis) || 0.65));

      this.prevMag = null;
      this.fluxHistory = [];
      this.bassHistory = [];
      this.energyHistory = [];
      this.noiseFloor = 0.01;

      this.value = 0;
      this.flux = 0;
      this.bassHit = 0;
      this.kick = 0;
      this.snare = 0;
      this.hat = 0;
      this.voice = 0;
      this.activity = 0;

      this.lastOnset = -Infinity;
      this.lastBass = -Infinity;
      this.fluxArmed = true;
      this.bassArmed = true;
      this.onsetHits = 0;
      this.kickHits = 0;
      this.prevBassEnergy = 0;
    }

    reset() {
      this.prevMag = null;
      this.fluxHistory.length = 0;
      this.bassHistory.length = 0;
      this.energyHistory.length = 0;
      this.value = 0;
      this.bassHit = 0;
      this.kick = 0;
      this.snare = 0;
      this.hat = 0;
      this.voice = 0;
      this.activity = 0;
      this.fluxArmed = true;
      this.bassArmed = true;
      this.onsetHits = 0;
      this.kickHits = 0;
      this.prevBassEnergy = 0;
    }

    update(input) {
      const magnitudes = input.magnitudes;
      const bands = input.bands || {};
      const rmsNorm = input.rmsNorm || 0;
      const zcr = input.zcr || 0;
      const flatness = input.flatness || 0;
      const now = input.now || 0;

      // ---- decay all outputs -------------------------------------------
      this.value *= this.decay;
      this.bassHit *= this.bassDecay;
      this.kick *= this.bassDecay;
      this.snare *= this.decay;
      this.hat *= this.decay;
      this.activity *= 0.94;

      // ---- spectral flux -----------------------------------------------
      let flux = 0;
      let total = 0;
      if (magnitudes && magnitudes.length) {
        if (!this.prevMag || this.prevMag.length !== magnitudes.length) {
          this.prevMag = new Float32Array(magnitudes.length);
        }
        if (this.prevMag.length === magnitudes.length) {
          for (let i = 0; i < magnitudes.length; i += 1) {
            const d = magnitudes[i] - this.prevMag[i];
            if (d > 0) flux += d;
            total += magnitudes[i];
          }
          this.prevMag.set(magnitudes);
        } else {
          for (let i = 0; i < magnitudes.length; i += 1) total += magnitudes[i];
        }
      }
      flux = total > 1e-8 ? flux / total : 0;
      this.flux = flux;

      this.fluxHistory.push(flux);
      if (this.fluxHistory.length > this.historySize) this.fluxHistory.shift();
      const fluxMedian = median(this.fluxHistory);
      const fluxThreshold = Math.max(this.minFlux, fluxMedian / Math.max(0.1, this.sensitivity));

      if (flux <= fluxThreshold * this.hysteresis) this.fluxArmed = true;
      if (this.fluxArmed && flux > fluxThreshold && now - this.lastOnset >= this.cooldown) {
        this.value = Math.min(1, flux / (fluxThreshold + 1e-8));
        this.lastOnset = now;
        this.fluxArmed = false;
        this.onsetHits += 1;
      }

      // ---- bass / kick -------------------------------------------------
      const bassEnergy = (bands.sub || 0) * 0.6 + (bands.bass || 0) * 0.4;
      const bassRise = Math.max(0, bassEnergy - this.prevBassEnergy);
      this.prevBassEnergy = bassEnergy;
      this.bassHistory.push(bassRise);
      if (this.bassHistory.length > this.historySize) this.bassHistory.shift();
      const bassMedian = median(this.bassHistory);
      const bassThreshold = Math.max(this.minBass, bassMedian / Math.max(0.1, this.bassSensitivity));

      if (bassRise <= bassThreshold * this.hysteresis) this.bassArmed = true;
      if (this.bassArmed && bassRise > bassThreshold && now - this.lastBass >= this.bassCooldown) {
        this.bassHit = Math.min(1, bassRise / (bassThreshold + 1e-8));
        this.kick = this.bassHit;
        this.lastBass = now;
        this.bassArmed = false;
        this.kickHits += 1;
      }

      // ---- snare: mid band + flux -------------------------------------
      if (flux > fluxThreshold && (bands.mid || 0) > 0.08) {
        this.snare = Math.max(this.snare, Math.min(1, flux / (fluxThreshold + 1e-8)));
      }

      // ---- hat: high band + zero crossings -----------------------------
      if (flux > fluxThreshold && (bands.high || 0) > 0.05 && zcr > 0.08) {
        this.hat = Math.max(this.hat, Math.min(1, (bands.high || 0) * 4));
      }

      // ---- VAD-ish voice activity -------------------------------------
      const voiceGate = rmsNorm > this.noiseFloor * 1.6 && zcr > 0.008 && zcr < 0.28 && flatness < 0.72;
      if (voiceGate) {
        this.voice = Math.min(1, this.voice * 0.82 + rmsNorm * 1.4);
      } else {
        this.voice *= 0.86;
      }

      this.activity = Math.min(1, (this.value + this.bassHit) * 0.5 + rmsNorm * 0.5);

      // slow noise floor tracking
      this.noiseFloor = this.noiseFloor * 0.995 + Math.max(0.002, rmsNorm) * 0.005;

      return {
        value: this.value,
        flux: this.flux,
        fluxThreshold,
        bass: this.bassHit,
        kick: this.kick,
        snare: this.snare,
        hat: this.hat,
        voice: this.voice,
        activity: this.activity,
        onsetHits: this.onsetHits,
        kickHits: this.kickHits
      };
    }
  }

  const API = { OnsetDetector, median, DEFAULTS };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (global) global.NoesisOnset = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
