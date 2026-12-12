// 1. Optimizamos las funciones para que sean dinámicas
const bassValue = () => Math.min(1, Math.max(ENGINE.val || 0, ENGINE.bands.bass || 0));
const bassBlend = () => Math.min(Math.max(1 - (bassValue() * 1.2), 0.1), 0.9);
const bassPower = () => Math.min(Math.max(bassValue() * 2.5, 0), 1);
const onset = () => Math.min(1, Math.max(0, ENGINE.smoothOnset || 0));

// 2. Colores reactivos: en lugar de un random estático, 
// usamos una oscilación leve basada en el tiempo
const r = () => 0.6 + Math.sin(time) * 0.05;
const g = () => 0.3 + Math.cos(time * 0.5) * 0.05;
const b = () => 0.4 + Math.sin(time * 2) * 0.05;

noise(3, 0.05)
  .color(r, g, b)
  // Modulamos la pixelación directamente con la potencia del motor
  .modulatePixelate(
    noise(2, 0.1), 
    () => 200 + (300 * bassBlend()), 
    () => 16 + (20 * bassPower()) // La rejilla también reacciona
  )
  .contrast(() => 1.1 + (0.4 * bassPower()))
  .scale(() => 1 + bassPower() * 0.6)
  
  // Feedback dinámico: el escalado y la mezcla ahora responden al ENGINE
  .blend(
    src(o0)
      .scale(() => 1.001 + (0.005 * bassPower())) // Pulso visual
      .modulateRotate(noise(1, 0.01), () => bassPower() * 0.35), // Distorsión orgánica
    () => 0.4 - (0.05 * bassPower()) // Menos persistencia cuando hay más potencia
  )
  .add(solid(0.12,0.14,0.2), 0.45)
  .brightness(() => 0.08 + onset() * 0.12)
  .out(o0)

