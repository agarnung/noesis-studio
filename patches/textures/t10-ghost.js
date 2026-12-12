// Textura 10 — estela fantasma estabilizada.
const bass = () => Math.min(1, Math.max(0, ENGINE.bands.bass || 0));
const mid = () => Math.min(1, Math.max(0, ENGINE.bands.mid || 0));
const onset = () => Math.min(1, Math.max(0, ENGINE.smoothOnset || 0));

noise(2, 0.08, 4)
  .color(() => 0.2 + mid() * 0.3, 0.3, () => 0.65 + bass() * 0.25)
  .rotate(() => time * 0.02 + bass() * 0.15 + onset() * 0.2)
  .scale(() => 1.003 + bass() * 0.02 + onset() * 0.02)
  .blend(src(o0), 0.68)
  .blend(src(o0).scale(1.005).rotate(0.01), 0.22)
  .brightness(() => 0.08 + onset() * 0.12)
  .out(o0);
