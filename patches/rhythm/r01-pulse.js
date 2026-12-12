// Ritmo 01 — pulso de kick.
const kick = () => ENGINE.onset.kick || 0;

shape(4, () => 0.2 + kick() * 0.5, 0.2)
  .color(0.9, 0.3, 0.4)
  .repeat(2, 2)
  .scale(() => 1 + kick() * 0.3)
  .out(o0);
