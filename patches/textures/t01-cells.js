// Textura 01 — células.
const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

voronoi(8, 0.15, 1)
  .color(0.15, () => 0.35 + high() * 0.4, () => 0.6 + bass() * 0.3)
  .modulateScale(noise(2, 0.03), () => 0.1 + bass() * 0.4)
  .scale(() => 1 + bass() * 0.5)
  .blend(src(o0).scale(1.002), 0.25)
  .out(o0);
