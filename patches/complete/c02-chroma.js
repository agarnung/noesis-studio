// Completa 02 — croma y tonalidad.
const p = (name, fallback) => param(name, fallback);
const chroma = () => ENGINE.chroma || new Float32Array(12);
const bass = () => Math.min(1, Math.max(0, ENGINE.bands.bass || 0));
const onset = () => Math.min(1, Math.max(0, ENGINE.smoothOnset || 0));

speed = p("speed", 0.4);

noise(3, 0.04, 5)
  .color(
    () => 0.15 + chroma()[0] * 2 + chroma()[4] * 1.2,
    () => 0.2 + chroma()[7] * 2,
    () => 0.55 + chroma()[9] * 1.5
  )
  .modulateScale(noise(2, 0.1), () => 0.1 + bass() * 0.4)
  .rotate(() => onset() * 0.2)
  .scale(() => 1 + bass() * 0.2)
  .brightness(() => 0.04 + onset() * 0.1)
  .out(o0);
