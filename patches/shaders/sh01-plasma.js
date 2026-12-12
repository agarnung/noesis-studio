// Shader 01 — plasma GLSL.
setFunction({
  name: 'shPlasma', type: 'coord',
  inputs: [
    { name: 'scale', type: 'float', default: 6 },
    { name: 'warp', type: 'float', default: 1 },
    { name: 't', type: 'float', default: 0 }
  ],
  glsl: `
    vec2 p = (_st - 0.5) * scale;
    float v = sin(p.x + t) + sin(p.y * 1.3 - t * 1.7)
            + sin(length(p) * 8.0 - t * 2.0) * warp;
    return _st + 0.055 * vec2(sin(v * 3.0 + t), cos(v * 2.0 - t));
  `
});

const bass = () => ENGINE.bands.bass || 0;
const sub = () => ENGINE.bands.sub || 0;

osc(10, 0.05, 1)
  .shPlasma(() => 3 + bass() * 4, () => 1 + sub() * 2, () => time * 0.7)
  .color(0.2, 0.45, 0.85)
  .out(o0);
