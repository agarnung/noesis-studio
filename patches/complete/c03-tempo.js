// Completa 03 — tempo y beat.
const p = (name, fallback) => param(name, fallback);
const clamp01 = (v) => Math.min(1, Math.max(0, Number(v) || 0));
const beat = () => clamp01(ENGINE.beat);
const bpm = () => Math.max(0, ENGINE.bpm || 0);
const bass = () => clamp01(ENGINE.bands.bass);
const sub = () => clamp01(ENGINE.bands.sub);
const kick = () => clamp01(ENGINE.onset.kick);
const repeatCount = () => 2 + Math.min(6, Math.round(bpm() / 60));

speed = p("speed", 0.4);

shape(4, () => 0.2 + beat() * 0.25 + kick() * 0.15, 0.2)
  .repeat(repeatCount, repeatCount)
  .color(
    () => 0.9 - bass() * 0.35,
    () => 0.4 + bass() * 0.25,
    () => 0.2 + kick() * 0.5
  )
  .modulateScale(noise(2, 0.05), () => 0.05 + (bass() + sub() * 0.4) * 0.25)
  .scale(() => 1 + bass() * 0.55 + kick() * 0.15)
  .rotate(() => time * 0.02 + kick() * 0.35)
  .add(solid(0.05, 0.04, 0.03), 0.4)
  .out(o0);
