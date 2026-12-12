// Textura 10 — estela fantasma.
const bass = () => ENGINE.bands.bass || 0;
const mid = () => ENGINE.bands.mid || 0;

noise(2, 0.08, 4)
  .color(() => 0.2 + mid() * 0.4, 0.3, () => 0.65 + bass() * 0.3)
  .rotate(() => time * 0.02 + bass() * 0.2)
  .scale(() => 1.005 + bass() * 0.02)
  .blend(src(o0), 0.82)
  .blend(src(o0).scale(1.01).rotate(0.01), 0.35)
  .out(o0);
