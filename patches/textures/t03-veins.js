// Textura 03 — venas.
const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

voronoi(14, 0.2, 1)
  .color(0.45, () => 0.2 + bass() * 0.4, () => 0.35 + high() * 0.4)
  .modulate(noise(3, 0.03), () => 0.1 + high() * 0.35)
  .scale(() => 1 + bass() * 0.6)
  .contrast(1.3)
  .out(o0);
