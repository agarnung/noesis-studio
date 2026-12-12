// Geometría 03 — campo de estrellas.
const bass = () => Math.min(1, Math.max(0, ENGINE.bands.bass || 0));
const high = () => Math.min(1, Math.max(0, ENGINE.bands.high || 0));
const onset = () => Math.min(1, Math.max(0, ENGINE.smoothOnset || 0));

voronoi(30, 0.05, 1)
  .color(0.05, 0.08, () => 0.2 + high() * 0.5)
  .modulateScale(noise(2, 0.05), () => 0.1 + bass() * 0.6)
  .scale(() => 0.9 + bass() * 0.8)
  .rotate(() => onset() * 0.3)
  .brightness(() => 0.15 + high() * 0.5)
  .out(o0);
