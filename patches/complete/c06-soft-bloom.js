// Completa 06 — bloom suave con color por bandas y croma.
const p = (name, fallback) => param(name, fallback);
const smooth = () => ENGINE.smooth || {};
const bands = () => smooth().bands || ENGINE.bands || {};
const level = () => (smooth().level != null ? smooth().level : (ENGINE.rmsNorm || 0));
const tone = () => (smooth().tone != null ? smooth().tone : (ENGINE.tone || 0));
const low = () => bands().sub || 0;
const mid = () => bands().mid || 0;
const high = () => bands().high || 0;
const chroma = () => ENGINE.chroma || new Float32Array(12);

speed = p("speed", 0.28);

voronoi(6, 0.06, 1)
  .color(
    () => 0.18 + low() * 0.55 + chroma()[0] * 1.2,
    () => 0.25 + mid() * 0.45 + chroma()[4] * 0.8,
    () => 0.4 + high() * 0.45 + chroma()[7] * 0.8
  )
  .modulateScale(noise(2, 0.03), () => 0.12 + level() * 0.4)
  .modulateRotate(noise(1, 0.01), () => tone() * 0.25)
  .scale(() => 1 + level() * 0.4)
  .out(o0);
