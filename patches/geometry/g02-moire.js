// Geometría 02 — muaré de anillos.
const bass = () => ENGINE.bands.bass || 0;
const mid = () => ENGINE.bands.mid || 0;

osc(60, 0.02, 1)
  .kaleid(8)
  .modulate(osc(30, 0.01).rotate(() => time * 0.05), () => 0.15 + bass() * 0.5)
  .color(() => 0.25 + mid() * 0.4, 0.35, () => 0.7 + bass() * 0.25)
  .contrast(1.2)
  .out(o0);
