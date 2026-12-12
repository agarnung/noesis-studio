// Ritmo 02 — barras que respiran con el bajo.
const bass = () => ENGINE.bands.bass || 0;

noise(3, 0.05)
  .color(0.2, 0.5, 0.9)
  .modulateScale(noise(2, 0.1), () => 0.1 + bass() * 0.4)
  .out(o0);
