// Geometría 03 — campo de estrellas.
const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

voronoi(30, 0.05, 1)
  .color(0.05, 0.08, () => 0.2 + high() * 0.5)
  .modulateScale(noise(2, 0.05), () => 0.05 + bass() * 0.35)
  .scale(() => 0.9 + bass() * 0.4)
  .brightness(() => 0.15 + high() * 0.35)
  .out(o0);
