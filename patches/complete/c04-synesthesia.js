// Completa 04 — sinestesia viva (pitch → color).
const p = (name, fallback) => param(name, fallback);
const tone = () => ENGINE.tone || 0;
const bass = () => Math.min(1, Math.max(0, ENGINE.bands.bass || 0));
const onset = () => Math.min(1, Math.max(0, ENGINE.smoothOnset || 0));

speed = p("speed", 0.4);

noise(3, 0.05, 5)
  .color(
    () => 0.1 + tone() * 0.8,
    0.3,
    () => 0.7 - tone() * 0.4
  )
  .modulateScale(noise(2, 0.1), () => 0.1 + bass() * 0.4)
  .modulateRotate(noise(1, 0.01), () => tone() * 0.25 + onset() * 0.2)
  .scale(() => 1 + bass() * 0.2)
  .brightness(() => 0.05 + onset() * 0.1)
  .out(o0);
