let base = noise(3)
  .modulatePixelate(
    noise(3),
    () => Math.sin(2 * Math.PI * 0.2  * time) - 2 * 1,
    512
  )
  .scale(() => 0.5 + ENGINE.bands.bass * 0.35)

base
.blend(
    noise(3, 0).modulateScale(
        noise(3, 0),
        () => {
        const bassEffect = 4.0 * ENGINE.smoothKick;
        return bassEffect;
        }, 
        1
    ),
    0.25 // Control de mezcla (0-1)
    )
    
.out(o0)