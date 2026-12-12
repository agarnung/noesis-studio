// Shader 08 — raymarch de una esfera.
setFunction({
  name: 'shRay', type: 'coord',
  inputs: [
    { name: 'radius', type: 'float', default: 1 },
    { name: 't', type: 'float', default: 0 }
  ],
  glsl: `
    vec2 uv = (_st - 0.5) * 2.0;
    vec3 ro = vec3(0.0, 0.0, -3.0);
    vec3 rd = normalize(vec3(uv, 1.5));
    float d = 0.0;
    float hit = 0.0;
    for (int i = 0; i < 24; i++) {
      vec3 p = ro + rd * d;
      float s = length(p) - radius;
      if (s < 0.01) { hit = 1.0; break; }
      d += s;
    }
    return _st + 0.08 * hit * vec2(sin(t + uv.x * 3.0), cos(t + uv.y * 3.0));
  `
});

const bass = () => ENGINE.bands.bass || 0;
const mid = () => ENGINE.bands.mid || 0;

osc(10, 0.05)
  .shRay(() => 0.7 + bass() * 0.8, () => time * 0.5 + mid() * 0.3)
  .color(0.15, 0.35, 0.85)
  .out(o0);
