// Geometría 10 — malla de alambre.
const clamp01 = (v) => Math.min(1, Math.max(0, Number(v) || 0));
const bass = () => clamp01(ENGINE.bands.bass);
const high = () => clamp01(ENGINE.bands.high);
const onset = () => clamp01(ENGINE.smoothOnset);

shape(4, 0.48, 0.02)
  .diff(shape(4, 0.48, 0.02).scale(() => 0.92 + bass() * 0.12))
  .color(() => 0.3 + bass() * 0.5, 0.55, () => 0.7 + high() * 0.25)
  .repeat(3, 3)
  .rotate(() => time * 0.04 + high() * 0.35 + onset() * 0.35)
  .scale(() => 1 + bass() * 0.25)
  .brightness(() => 0.08 + onset() * 0.25)
  .blend(solid(0.03, 0.04, 0.06), 0.35)
  .out(o0);
