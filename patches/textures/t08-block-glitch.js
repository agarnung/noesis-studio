// Textura 08 — glitch de bloques.
const bass = () => ENGINE.bands.bass || 0;
const onset = () => ENGINE.smoothOnset || 0;

noise(3, 0.1)
  .pixelate(() => 20 + bass() * 60, () => 20 + onset() * 60)
  .modulate(noise(2, 0.02), () => 0.2 + bass() * 0.5)
  .color(0.2, () => 0.4 + onset() * 0.4, 0.65)
  .contrast(() => 1.1 + onset() * 0.5)
  .out(o0);
