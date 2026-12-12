// Completa 03 — tempo y beat.
const p = (name, fallback) => param(name, fallback);
const beat = () => ENGINE.beat || 0;
const bpm = () => ENGINE.bpm || 0;
const bass = () => ENGINE.bands.bass || 0;
const sub = () => ENGINE.bands.sub || 0;
const kick = () => ENGINE.onset.kick || 0;

speed = p("speed", 0.4);

shape(4, () => 0.2 + beat() * 0.25 + kick() * 0.15, 0.2)
  .repeat(() => 2 + Math.round(bpm() / 60), () => 2 + Math.round(bpm() / 60))
  .color(
    () => 0.9 - bass() * 0.35,
    () => 0.4 + bass() * 0.25,
    () => 0.2 + kick() * 0.5
  )
  .modulateScale(noise(2, 0.05), () => 0.05 + (bass() + sub() * 0.4) * 0.25)
  .scale(() => 1 + bass() * 0.55 + kick() * 0.15)
  .rotate(() => time * 0.02 + kick() * 0.35)
  .out(o0);
