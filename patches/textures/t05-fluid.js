// Textura 05 — fluido.
const bass = () => ENGINE.bands.bass || 0;
const mid = () => ENGINE.bands.mid || 0;

noise(3, 0.05, 5)
  .color(0.1, () => 0.35 + mid() * 0.4, () => 0.65 + bass() * 0.3)
  .modulate(noise(4, 0.02).rotate(() => time * 0.05), () => 0.3 + bass() * 0.7)
  .modulateScale(noise(2, 0.01), () => 0.2 + mid() * 0.4)
  .blend(src(o0).scale(1.005), 0.2)
  .out(o0);
