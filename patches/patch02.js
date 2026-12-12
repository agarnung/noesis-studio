// Este patch crea nubes de color que se expanden suavemente. 
// El bajo (f_sub) controla la densidad de la distorsión, haciendo que el color "respire".

const sub = () => Math.min(1, Math.max(0, f_sub()));
const bass = () => Math.min(1, Math.max(0, f_bajo()));

noise(2, 0.05)
  .color(0.2, 0.4, 0.8)
  .modulate(noise(3), () => sub() * 0.5)
  .kaleid(2)
  .modulateRotate(src(o0), () => bass() * 0.15)
  .contrast(1.1)
  .add(solid(0.12, 0.16, 0.28), 0.5)
  .brightness(0.2)
  .out(o0)
