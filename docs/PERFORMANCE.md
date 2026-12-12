# Rendimiento de escenas

Medición con Chrome headless (`--enable-unsafe-swiftshader --use-angle=swiftshader`),
canvas 1280×800, escala de render 1, auto-calidad desactivada y 3 s por escena.

```bash
npm run fps
npm run fps -- --scenes=noesis,zozobra,t10-ghost --seconds=5
```

| Escena | FPS |
| --- | ---: |
| Noesis | 31.3 |
| Zozobra | 23.0 |
| t10-ghost | 41.0 |
| sh08-raymarch | 34.5 |
| sh10-voronoi | 27.0 |
| g09-triangles | 43.3 |
| **Media** | **33.3** |

Notas:

- El FPS real depende de la GPU, del navegador y del tamaño del canvas.
- La auto-calidad baja la resolución interna si el FPS cae; no cambia el tamaño del canvas.
- El DSP corre en un worker a 60 Hz y no compite con el render.
- Zozobra es la escena más pesada por el shader de esfera y el feedback; sigue por
  encima de 20 FPS en SwiftShader.
