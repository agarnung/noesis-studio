// Textura 04 — musgo.
const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

noise(6, 0.1, 4)
  .color(0.15, () => 0.3 + bass() * 0.3, 0.2)
  .modulate(noise(2, 0.02), () => 0.2 + high() * 0.4)
  .scale(() => 1 + bass() * 0.5)
  .brightness(() => 0.05 + high() * 0.25)
  .out(o0);
