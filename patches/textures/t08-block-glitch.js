// Textura 08 — glitch de bloques.
const bass = () => Math.min(1, Math.max(0, ENGINE.bands.bass || 0));
const onset = () => Math.min(1, Math.max(0, ENGINE.smoothOnset || 0));

noise(3, 0.1)
  .pixelate(() => 12 + bass() * 28, () => 12 + onset() * 28)
  .modulate(noise(2, 0.02), () => 0.2 + bass() * 0.4)
  .color(0.2, () => 0.4 + onset() * 0.4, 0.65)
  .contrast(() => 1.1 + onset() * 0.4)
  .blend(solid(0.04, 0.05, 0.08), 0.35)
  .out(o0);
