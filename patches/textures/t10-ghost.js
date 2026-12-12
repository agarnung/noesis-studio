// Textura 10 — estela fantasma estabilizada.
const bass = () => Math.min(1, Math.max(0, ENGINE.bands.bass || 0));
const mid = () => Math.min(1, Math.max(0, ENGINE.bands.mid || 0));

noise(2, 0.08, 4)
  .color(() => 0.2 + mid() * 0.3, 0.3, () => 0.65 + bass() * 0.25)
  .rotate(() => time * 0.02 + bass() * 0.15)
  .scale(() => 1.003 + bass() * 0.015)
  .blend(src(o0), 0.7)
  .blend(src(o0).scale(1.005).rotate(0.01), 0.25)
  .out(o0);
