// Shader 02 — túnel polar.
setFunction({
  name: 'shTunnel', type: 'coord',
  inputs: [
    { name: 'twist', type: 'float', default: 3 },
    { name: 'zoom', type: 'float', default: 1 },
    { name: 't', type: 'float', default: 0 }
  ],
  glsl: `
    vec2 p = _st - 0.5;
    float r = length(p) + 0.001;
    float a = atan(p.y, p.x);
    float u = 0.08 / r * zoom + t * 0.1 + a / twist;
    return vec2(u, 0.5 + 0.25 * sin(a * 3.0 + t) + 0.1 * r);
  `
});

const bass = () => ENGINE.bands.bass || 0;
const mid = () => ENGINE.bands.mid || 0;

osc(10, 0.1)
  .shTunnel(() => 3 + mid() * 3, () => 1 + bass() * 2, () => time * 0.5)
  .color(0.15, 0.35, 0.85)
  .out(o0);
