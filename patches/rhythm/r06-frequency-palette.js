// Ritmo 06 — paleta por frecuencia: graves cálidos, agudos fríos.
const p = (name, fallback) => param(name, fallback);
const smooth = () => ENGINE.smooth || {};
const bands = () => smooth().bands || ENGINE.bands || {};
const level = () => (smooth().level != null ? smooth().level : (ENGINE.rmsNorm || 0));
const low = () => bands().sub || 0;
const bass = () => bands().bass || 0;
const mid = () => bands().mid || 0;
const high = () => bands().high || 0;
const air = () => bands().air || 0;

speed = p("speed", 0.3);

osc(8, 0.02, 1)
  .kaleid(5)
  .color(
    () => 0.15 + low() * 0.7 + bass() * 0.2,
    () => 0.2 + mid() * 0.55,
    () => 0.35 + high() * 0.45 + air() * 0.2
  )
  .modulateScale(noise(2, 0.04), () => 0.1 + level() * 0.45)
  .rotate(() => time * 0.03 + mid() * 0.35)
  .out(o0);
