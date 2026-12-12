// Shader 03 — conjunto de Julia.
setFunction({
  name: 'shJulia', type: 'coord',
  inputs: [
    { name: 'cRe', type: 'float', default: -0.7 },
    { name: 'cIm', type: 'float', default: 0.27 },
    { name: 'zoom', type: 'float', default: 1.2 },
    { name: 't', type: 'float', default: 0 }
  ],
  glsl: `
    vec2 z = (_st - 0.5) * 3.0 / zoom;
    vec2 c = vec2(cRe, cIm);
    for (int i = 0; i < 24; i++) {
      z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
    }
    return _st + 0.08 * vec2(sin(z.x * 3.0 + t), cos(z.y * 3.0 - t));
  `
});

const bass = () => ENGINE.bands.bass || 0;
const sub = () => ENGINE.bands.sub || 0;

osc(10, 0.05, 1)
  .shJulia(() => -0.7 + bass() * 0.35, () => 0.27 + sub() * 0.2, () => 1.2 + bass() * 0.8, () => time * 0.4)
  .color(0.25, 0.45, 0.85)
  .out(o0);
