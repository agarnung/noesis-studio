// Shader 10 — Voronoi GLSL.
setFunction({
  name: 'shVoronoi', type: 'coord',
  inputs: [
    { name: 'scale', type: 'float', default: 8 },
    { name: 't', type: 'float', default: 0 }
  ],
  glsl: `
    vec2 p = _st * scale;
    vec2 i = floor(p); vec2 f = fract(p);
    float f1 = 8.0; float f2 = 8.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(float(x), float(y));
        vec2 o = vec2(fract(sin(dot(i + g, vec2(127.1, 311.7))) * 43758.5453),
                      fract(sin(dot(i + g, vec2(269.5, 183.3))) * 43758.5453));
        o = 0.5 + 0.5 * sin(t + 6.2831 * o);
        float dd = length(g + o - f);
        if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) { f2 = dd; }
      }
    }
    float edge = f2 - f1;
    return _st + 0.09 * vec2(sin(edge * 20.0 + t), cos(edge * 18.0 - t));
  `
});

const bass = () => ENGINE.bands.bass || 0;
const high = () => ENGINE.bands.high || 0;

osc(10, 0.05)
  .shVoronoi(() => 6 + bass() * 6, () => time * 0.4)
  .color(0.2, 0.4, 0.85)
  .out(o0);
