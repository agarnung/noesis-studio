// Inspirado en el patch de Asdrúbal Gomez — feedback reducido.
const bass = () => Math.min(1, Math.max(0, ENGINE.bands.bass || 0));
const hit = () => Math.min(1, Math.max(0, ENGINE.smoothOnset || 0));

noise(3, 0.1, 7)
  .rotate(1, -0.1, -5)
  .mask(shape(20))
  .colorama(0.5)
  .modulateScale(o0, () => 0.9 + bass() * 0.15)
  .blend(o0, 0.25)
  .rotate(() => time * 0.00001 + hit() * 0.25)
  .modulateScale(o0, () => 0.95 + bass() * 0.1)
  .scale(() => 1 + bass() * 0.25)
  .out(o0)
