# Scene ↔ audio sync benchmark

Generado: 2026-12-12T16:27:45.656Z

Pistas: one-night · 2s · offset 20s · presets: Equilibrado, Graves, Agudos · escenas: 75.

## Metodología

1. Demucs (`htdemucs`) separa `bass.wav` y `drums.wav`; si el manifest de Last Window ya tiene stems se reutilizan. No se versiona audio.
2. `ffmpeg` decodifica la misma ventana temporal del mix, el bajo y la batería a mono f32 @ 44.1 kHz.
3. La verdad de referencia se calcula a 60 Hz: envolvente RMS y de banda 40–160 Hz del bajo, onsets de bajo (flujo de energía), onsets de bombo (30–120 Hz) y caja (200–1200 Hz), y envolvente de agudos 2–8 kHz del mix.
4. Chrome headless (`--mute-audio`) reproduce el mix real. En cada `requestAnimationFrame` se captura el canvas (32×32) y el estado vivo de `ENGINE` en el mismo instante.
5. Además se ejecuta una prueba controlada: se congela el tiempo de Hydra y se inyectan los valores reales de bajo/onset del stem en `ENGINE` a 60 Hz, de modo que la respuesta de la escena se mide sin el ruido de la animación propia ni del reloj del navegador.
6. Correlación cruzada entre el movimiento visual (diferencia de frames) y la actividad de bajo (envolvente + onsets), buscando lags de 0–500 ms. Cobertura = porcentaje de onsets con respuesta visual en una ventana de 350 ms. Jitter estático = energía de alta frecuencia con entrada constante. Fade = luminancia final < 4 con luminancia inicial > 18.

## Comandos

```bash
npm run benchmark:scenes -- --tracks=one-night --seconds=3 \
  --presets=balanced,bass,treble
npm run benchmark:scenes -- --mode=controlled --scenes=b04-shape,noesis
```

## Criterios de aceptación

| Criterio | Resultado | Estado |
| --- | --- | :---: |
| ≥80 % de escenas con respuesta clara al bajo (controlado) | 97.3% | PASS |
| Sin fades a negro permanentes | 0 | PASS |
| Graves mejora la respuesta controlada al bajo | 0.0726 vs 0.0696 | PASS |
| Agudos mejora la respuesta a agudos | 0.31 vs 0.18 | PASS |
| Jitter estático bajo (< 0.02) | 0.0062 | PASS |
| Latencia mediana < 150 ms | 67 ms | PASS |
| Motor sigue la envolvente de bajo (r ≥ 0.75) | 0.876 | PASS |

## Resumen por preset

| Preset | Controlado positivo | Real positivo | Bass corr real | Bass coverage | High step | High corr | Jitter estático | Fades | Latencia mediana | Motor (env.) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Equilibrado | 97.3% | 92.0% | 0.40 | 87.3% | 0.0612 | 0.18 | 0.0060 | 0 | 67 ms | 0.863 |
| Graves | 94.7% | 88.0% | 0.40 | 88.7% | 0.0689 | 0.25 | 0.0065 | 0 | 50 ms | 0.890 |
| Agudos | 98.7% | 86.7% | 0.39 | 84.0% | 0.0543 | 0.31 | 0.0061 | 0 | 67 ms | 0.876 |

## Antes / después (escenas medidas en ambos backtests)

El “antes” usa la métrica antigua (correlación solo con envolvente y jitter sin normalizar). El “después” usa la correlación con envolvente+onsets y la prueba controlada.

| Escena | Preset | Bass antes | Bass después | Jitter antes | Jitter después (estático) | Lag después |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| b03-gradient | Equilibrado | 0.24 | 0.28 | 0.020 | 0.001 | 100 ms |
| b03-gradient | Graves | -0.01 | 0.21 | 0.027 | 0.000 | 50 ms |
| r01-pulse | Equilibrado | 0.28 | 0.38 | 1.248 | 0.000 | 100 ms |
| r01-pulse | Graves | 0.39 | 0.35 | 1.465 | 0.000 | 83 ms |
| esfera | Equilibrado | 0.13 | 0.24 | 0.428 | 0.053 | 500 ms |
| esfera | Graves | 0.00 | 0.11 | 0.249 | 0.055 | 283 ms |
| sinestesia | Equilibrado | 0.35 | 0.33 | 0.542 | 0.003 | 283 ms |
| sinestesia | Graves | 0.23 | 0.47 | 0.611 | 0.002 | 0 ms |
| saudade | Equilibrado | 0.38 | 0.43 | 0.053 | 0.124 | 100 ms |
| saudade | Graves | 0.16 | 0.68 | 0.066 | 0.124 | 83 ms |
| noesis | Equilibrado | 0.51 | 0.34 | 0.312 | 0.000 | 83 ms |
| noesis | Graves | 0.50 | 0.37 | 0.475 | 0.000 | 67 ms |
| c03-tempo | Equilibrado | 0.30 | 0.47 | 2.585 | 0.000 | 50 ms |
| c03-tempo | Graves | 0.27 | 0.41 | 4.238 | 0.000 | 67 ms |
| c06-soft-bloom | Equilibrado | 0.02 | 0.31 | 0.261 | 0.000 | 50 ms |
| c06-soft-bloom | Graves | 0.16 | 0.34 | 0.239 | 0.000 | 50 ms |

## Peores escenas (respuesta controlada media)

| Escena | Carpeta | Controlado | Real | Coverage | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Sosiego (sosiego) | songs | 0.5% | 0.06 | 33% | 0.0003 | 0% | no |
| Estela fantasma (t10-ghost) | textures | 0.7% | 0.32 | 92% | 0.0007 | 0% | no |
| Zozobra (zozobra) | spheres | 1.1% | 0.40 | 83% | 0.0010 | 0% | no |
| Reducto (reducto) | songs | 1.4% | 0.44 | 83% | 0.0086 | 0% | no |
| Sinestesia viva (c04-synesthesia) | complete | 1.5% | 0.31 | 75% | 0.0002 | 0% | no |
| Malla de alambre (g10-wireframe) | geometry | 1.5% | 0.52 | 75% | 0.0014 | 67% | no |
| Anillos suaves (r07-soft-rings) | rhythm | 1.6% | 0.29 | 100% | 0.0001 | 100% | no |
| Croma (c02-chroma) | complete | 1.6% | 0.39 | 100% | 0.0002 | 0% | no |
| Quiasmo (quiasmo) | songs | 1.8% | 0.27 | 58% | 0.0058 | 20% | no |
| Nebulosa III (nebulosa-iii) | basics | 1.9% | 0.64 | 100% | 0.0020 | 0% | no |

## Mejores escenas

| Escena | Carpeta | Controlado | Real | Coverage |
| --- | --- | ---: | ---: | ---: |
| Noesis (CQT + wavelet) (noesis) | complete | 53.2% | 0.46 | 75% |
| Pulso (r01-pulse) | rhythm | 35.4% | 0.53 | 92% |
| Anhelo (anhelo) | songs | 27.0% | 0.41 | 100% |
| Túnel GLSL (sh02-tunnel) | shaders | 24.0% | 0.48 | 92% |
| Tempo (c03-tempo) | complete | 22.3% | 0.47 | 67% |
| Tablero (g08-checker) | geometry | 21.4% | 0.47 | 92% |
| Triángulos (g09-triangles) | geometry | 21.2% | 0.28 | 83% |
| Esfera (esfera) | spheres | 19.7% | 0.30 | 83% |
| Motivo demoníaco (motivo-demoniaco) | basics | 18.3% | 0.43 | 92% |
| Forma (b04-shape) | basics | 17.9% | 0.20 | 92% |

## Detalle por escena y preset

### Equilibrado

| Escena | Pista | Controlado | Real | Lag | Coverage | High corr | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| b01-noise | one-night | 8.0% | 0.38 | 467 ms | 75% | 0.47 | 0.0004 | 0% | no |
| b02-osc | one-night | 5.3% | 0.28 | 0 ms | 100% | 0.12 | 0.0009 | 0% | no |
| b03-gradient | one-night | 4.1% | 0.28 | 100 ms | 75% | 0.05 | 0.0008 | 0% | no |
| b04-shape | one-night | 16.8% | 0.25 | 100 ms | 100% | 0.15 | 0.0004 | 0% | no |
| b05-voronoi | one-night | 6.7% | 0.43 | 0 ms | 100% | 0.13 | 0.0002 | 0% | no |
| r01-pulse | one-night | 35.4% | 0.54 | 100 ms | 100% | 0.35 | 0.0000 | 0% | no |
| r02-bars | one-night | 3.2% | 0.42 | 67 ms | 100% | -0.02 | 0.0008 | 0% | no |
| r03-rings | one-night | 6.8% | 0.26 | 100 ms | 100% | 0.23 | 0.0000 | 8% | no |
| r04-spectrum | one-night | 2.9% | 0.27 | 17 ms | 100% | 0.09 | 0.0006 | 0% | no |
| r05-soft-pulse | one-night | 4.0% | 0.36 | 117 ms | 75% | 0.03 | 0.0002 | 0% | no |
| r06-frequency-palette | one-night | 12.2% | 0.43 | 100 ms | 100% | 0.33 | 0.0004 | 0% | no |
| r07-soft-rings | one-night | 1.6% | 0.10 | 500 ms | 100% | 0.22 | 0.0001 | 100% | no |
| esfera | one-night | 21.2% | 0.26 | 500 ms | 75% | 0.34 | 0.0527 | 0% | no |
| esfera-ameba | one-night | 4.9% | 0.06 | 217 ms | 25% | 0.49 | 0.0134 | 0% | no |
| zozobra | one-night | 1.1% | 0.31 | 0 ms | 100% | 0.19 | 0.0015 | 0% | no |
| sinestesia | one-night | 11.1% | 0.33 | 283 ms | 100% | 0.26 | 0.0025 | 2% | no |
| albedo | one-night | 2.3% | 0.33 | 67 ms | 100% | 0.06 | 0.0005 | 0% | no |
| sosiego | one-night | 0.4% | 0.15 | 150 ms | 25% | 0.46 | 0.0000 | 0% | no |
| anhedonia | one-night | 15.1% | 0.64 | 67 ms | 100% | 0.08 | 0.0013 | 0% | no |
| anhelo | one-night | 21.4% | 0.42 | 100 ms | 100% | -0.01 | 0.0023 | 0% | no |
| saudade | one-night | 13.8% | 0.43 | 100 ms | 75% | 0.16 | 0.1244 | 0% | no |
| quiasmo | one-night | 2.0% | 0.71 | 100 ms | 50% | 0.16 | 0.0046 | 61% | no |
| epitafio | one-night | 5.8% | 0.28 | 50 ms | 75% | 0.25 | 0.0036 | 0% | no |
| reducto | one-night | 1.0% | 0.41 | 50 ms | 100% | -0.05 | 0.0063 | 0% | no |
| anastrofe | one-night | 23.4% | -0.04 | 500 ms | 50% | 0.65 | 0.0126 | 0% | no |
| patxi | one-night | 2.9% | 0.23 | 500 ms | 25% | 0.49 | 0.0000 | 0% | no |
| nebulosa-i | one-night | 17.0% | 0.74 | 33 ms | 75% | 0.19 | 0.0182 | 0% | no |
| nebulosa-ii | one-night | 9.8% | 0.47 | 100 ms | 100% | 0.19 | 0.0009 | 0% | no |
| nebulosa-iii | one-night | 1.9% | 0.68 | 83 ms | 100% | 0.19 | 0.0023 | 0% | no |
| hilos-de-seda | one-night | 12.0% | 0.62 | 83 ms | 100% | 0.31 | 0.0038 | 0% | no |
| vortice | one-night | 1.6% | 0.44 | 67 ms | 100% | 0.19 | 0.0009 | 0% | no |
| aurora | one-night | 6.4% | 0.66 | 83 ms | 100% | 0.24 | 0.0046 | 0% | no |
| vortice-de-sueno | one-night | 5.4% | 0.34 | 67 ms | 75% | 0.65 | 0.0026 | 0% | no |
| celulas-de-agua | one-night | 7.6% | 0.45 | 0 ms | 100% | 0.22 | 0.0008 | 0% | no |
| luz-polarizada | one-night | 3.1% | 0.57 | 33 ms | 100% | -0.06 | 0.0019 | 0% | no |
| eye-in-the-sky | one-night | 6.6% | 0.32 | 283 ms | 75% | -0.02 | 0.0010 | 0% | no |
| ee-1 | one-night | 5.4% | -0.24 | 500 ms | 50% | 0.82 | 0.0149 | 0% | no |
| onda-expansiva | one-night | 6.6% | 0.61 | 0 ms | 75% | -0.05 | 0.0312 | 0% | no |
| motivo-demoniaco | one-night | 13.0% | 0.19 | 0 ms | 75% | 0.09 | 0.0046 | 0% | no |
| noesis | one-night | 57.3% | 0.45 | 83 ms | 75% | 0.08 | 0.0001 | 0% | no |
| c02-chroma | one-night | 1.7% | 0.39 | 67 ms | 100% | 0.26 | 0.0002 | 0% | no |
| c03-tempo | one-night | 18.5% | 0.52 | 50 ms | 50% | 0.04 | 0.0002 | 0% | no |
| c04-synesthesia | one-night | 1.9% | 0.02 | 500 ms | 75% | 0.45 | 0.0002 | 0% | no |
| c05-spectrum-orbit | one-night | 6.2% | 0.49 | 67 ms | 100% | 0.02 | 0.0008 | 0% | no |
| c06-soft-bloom | one-night | 5.9% | 0.37 | 50 ms | 100% | 0.42 | 0.0001 | 0% | no |
| sh01-plasma | one-night | 4.8% | 0.56 | 50 ms | 100% | 0.01 | 0.0070 | 0% | no |
| sh02-tunnel | one-night | 24.0% | 0.44 | 50 ms | 100% | 0.07 | 0.0072 | 0% | no |
| sh03-julia | one-night | 9.1% | 0.46 | 67 ms | 75% | -0.08 | 0.0005 | 0% | no |
| sh04-metaballs | one-night | 3.6% | 0.55 | 150 ms | 100% | 0.27 | 0.0017 | 0% | no |
| sh05-fbm | one-night | 13.2% | 0.43 | 100 ms | 100% | 0.06 | 0.0031 | 0% | no |
| sh06-halftone | one-night | 6.6% | 0.53 | 50 ms | 100% | -0.13 | 0.0094 | 0% | no |
| sh07-mandelbrot | one-night | 4.1% | 0.39 | 67 ms | 100% | 0.05 | 0.0029 | 0% | no |
| sh08-raymarch | one-night | 2.5% | 0.28 | 50 ms | 100% | 0.10 | 0.0031 | 0% | no |
| sh09-kaleido | one-night | 8.8% | 0.55 | 17 ms | 75% | 0.19 | 0.0059 | 0% | no |
| sh10-voronoi | one-night | 9.7% | 0.61 | 17 ms | 100% | 0.09 | 0.0136 | 0% | no |
| g01-hex-grid | one-night | 13.7% | 0.16 | 67 ms | 100% | 0.27 | 0.0011 | 0% | no |
| g02-moire | one-night | 14.5% | 0.59 | 50 ms | 100% | 0.04 | 0.0100 | 0% | no |
| g03-starfield | one-night | 2.6% | 0.50 | 67 ms | 75% | 0.33 | 0.0003 | 0% | no |
| g04-tesseract | one-night | 17.1% | 0.46 | 500 ms | 75% | 0.24 | 0.0013 | 0% | no |
| g05-lattice | one-night | 12.9% | 0.48 | 83 ms | 100% | 0.10 | 0.0084 | 0% | no |
| g06-spiral | one-night | 9.9% | 0.21 | 17 ms | 100% | 0.01 | 0.0035 | 0% | no |
| g07-concentric | one-night | 14.1% | 0.24 | 17 ms | 100% | 0.02 | 0.0000 | 0% | no |
| g08-checker | one-night | 19.4% | 0.45 | 67 ms | 75% | 0.03 | 0.0099 | 0% | no |
| g09-triangles | one-night | 22.0% | 0.37 | 433 ms | 75% | 0.26 | 0.0027 | 0% | no |
| g10-wireframe | one-night | 1.6% | 0.56 | 233 ms | 100% | 0.04 | 0.0016 | 100% | no |
| t01-cells | one-night | 5.3% | 0.38 | 133 ms | 100% | -0.01 | 0.0005 | 0% | no |
| t02-coral | one-night | 5.7% | 0.49 | 83 ms | 100% | 0.18 | 0.0016 | 0% | no |
| t03-veins | one-night | 4.7% | 0.51 | 83 ms | 100% | 0.10 | 0.0007 | 0% | no |
| t04-moss | one-night | 8.8% | 0.42 | 100 ms | 100% | 0.12 | 0.0011 | 0% | no |
| t05-fluid | one-night | 8.2% | 0.57 | 17 ms | 100% | 0.19 | 0.0021 | 0% | no |
| t06-scanlines | one-night | 3.8% | 0.47 | 50 ms | 50% | 0.50 | 0.0131 | 0% | no |
| t07-rgb-shift | one-night | 2.0% | 0.34 | 17 ms | 100% | 0.28 | 0.0020 | 0% | no |
| t08-block-glitch | one-night | 6.5% | 0.60 | 17 ms | 100% | -0.00 | 0.0013 | 0% | no |
| t09-vhs | one-night | 6.7% | 0.34 | 67 ms | 100% | 0.27 | 0.0159 | 0% | no |
| t10-ghost | one-night | 0.4% | 0.46 | 83 ms | 100% | 0.07 | 0.0004 | 0% | no |

### Graves

| Escena | Pista | Controlado | Real | Lag | Coverage | High corr | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| b01-noise | one-night | 8.1% | 0.22 | 233 ms | 100% | 0.30 | 0.0005 | 0% | no |
| b02-osc | one-night | 5.3% | 0.21 | 483 ms | 100% | 0.15 | 0.0009 | 0% | no |
| b03-gradient | one-night | 4.8% | 0.30 | 50 ms | 75% | 0.49 | 0.0003 | 0% | no |
| b04-shape | one-night | 18.2% | 0.26 | 0 ms | 75% | 0.24 | 0.0004 | 0% | no |
| b05-voronoi | one-night | 6.4% | 0.54 | 0 ms | 75% | -0.05 | 0.0002 | 0% | no |
| r01-pulse | one-night | 35.4% | 0.50 | 83 ms | 100% | 0.31 | 0.0000 | 0% | no |
| r02-bars | one-night | 3.4% | 0.52 | 150 ms | 100% | 0.11 | 0.0010 | 0% | no |
| r03-rings | one-night | 6.8% | 0.32 | 0 ms | 75% | 0.01 | 0.0000 | 10% | no |
| r04-spectrum | one-night | 3.4% | 0.52 | 100 ms | 100% | 0.18 | 0.0007 | 0% | no |
| r05-soft-pulse | one-night | 4.5% | 0.37 | 50 ms | 100% | 0.46 | 0.0002 | 0% | no |
| r06-frequency-palette | one-night | 11.4% | 0.46 | 83 ms | 100% | 0.43 | 0.0004 | 0% | no |
| r07-soft-rings | one-night | 1.4% | 0.40 | 0 ms | 100% | 0.36 | 0.0001 | 100% | no |
| esfera | one-night | 26.3% | 0.35 | 283 ms | 75% | 0.39 | 0.0548 | 0% | no |
| esfera-ameba | one-night | 12.2% | 0.34 | 500 ms | 50% | 0.76 | 0.0115 | 0% | no |
| zozobra | one-night | 0.9% | 0.09 | 0 ms | 75% | 0.32 | 0.0007 | 0% | no |
| sinestesia | one-night | 8.1% | 0.47 | 0 ms | 100% | 0.23 | 0.0017 | 0% | no |
| albedo | one-night | 2.5% | 0.29 | 500 ms | 75% | 0.22 | 0.0005 | 0% | no |
| sosiego | one-night | 0.5% | 0.14 | 33 ms | 25% | 0.29 | 0.0000 | 0% | no |
| anhedonia | one-night | 15.1% | 0.67 | 100 ms | 100% | 0.34 | 0.0018 | 0% | no |
| anhelo | one-night | 55.4% | 0.35 | 67 ms | 100% | 0.10 | 0.0035 | 0% | no |
| saudade | one-night | 13.5% | 0.68 | 83 ms | 75% | 0.27 | 0.1242 | 0% | no |
| quiasmo | one-night | 1.5% | -0.12 | 450 ms | 50% | 0.77 | 0.0058 | 0% | no |
| epitafio | one-night | 6.0% | 0.37 | 33 ms | 100% | 0.28 | 0.0034 | 0% | no |
| reducto | one-night | 0.7% | 0.13 | 0 ms | 75% | 0.49 | 0.0049 | 0% | no |
| anastrofe | one-night | 11.6% | 0.39 | 500 ms | 50% | 0.55 | 0.0267 | 0% | no |
| patxi | one-night | 4.0% | 0.08 | 33 ms | 100% | 0.03 | 0.0001 | 0% | no |
| nebulosa-i | one-night | 19.1% | 0.84 | 33 ms | 100% | 0.11 | 0.0184 | 0% | no |
| nebulosa-ii | one-night | 5.7% | 0.58 | 117 ms | 100% | 0.14 | 0.0011 | 0% | no |
| nebulosa-iii | one-night | 2.1% | 0.64 | 67 ms | 100% | 0.17 | 0.0020 | 0% | no |
| hilos-de-seda | one-night | 5.2% | 0.46 | 33 ms | 100% | 0.41 | 0.0028 | 0% | no |
| vortice | one-night | 2.6% | 0.41 | 33 ms | 75% | 0.40 | 0.0009 | 0% | no |
| aurora | one-night | 6.7% | 0.44 | 50 ms | 100% | 0.37 | 0.0045 | 0% | no |
| vortice-de-sueno | one-night | 6.5% | 0.47 | 50 ms | 75% | 0.46 | 0.0033 | 0% | no |
| celulas-de-agua | one-night | 8.6% | 0.27 | 0 ms | 100% | 0.07 | 0.0007 | 0% | no |
| luz-polarizada | one-night | 5.6% | 0.54 | 67 ms | 100% | -0.01 | 0.0018 | 0% | no |
| eye-in-the-sky | one-night | 6.2% | 0.14 | 0 ms | 75% | 0.21 | 0.0010 | 0% | no |
| ee-1 | one-night | 6.6% | -0.12 | 17 ms | 75% | 0.56 | 0.0130 | 0% | no |
| onda-expansiva | one-night | 5.6% | 0.18 | 0 ms | 100% | 0.48 | 0.0387 | 0% | no |
| motivo-demoniaco | one-night | 23.2% | 0.47 | 0 ms | 100% | 0.10 | 0.0228 | 0% | no |
| noesis | one-night | 52.1% | 0.52 | 67 ms | 100% | 0.20 | 0.0001 | 0% | no |
| c02-chroma | one-night | 1.7% | 0.41 | 50 ms | 100% | 0.21 | 0.0002 | 0% | no |
| c03-tempo | one-night | 19.9% | 0.41 | 67 ms | 75% | 0.11 | 0.0002 | 0% | no |
| c04-synesthesia | one-night | 1.5% | 0.55 | 50 ms | 100% | 0.05 | 0.0002 | 0% | no |
| c05-spectrum-orbit | one-night | 6.0% | 0.52 | 50 ms | 100% | 0.11 | 0.0008 | 0% | no |
| c06-soft-bloom | one-night | 4.9% | 0.50 | 50 ms | 100% | 0.28 | 0.0001 | 0% | no |
| sh01-plasma | one-night | 4.9% | 0.56 | 0 ms | 100% | -0.04 | 0.0070 | 0% | no |
| sh02-tunnel | one-night | 24.0% | 0.49 | 50 ms | 100% | 0.13 | 0.0072 | 0% | no |
| sh03-julia | one-night | 7.7% | 0.44 | 283 ms | 50% | 0.46 | 0.0014 | 0% | no |
| sh04-metaballs | one-night | 3.4% | 0.74 | 33 ms | 75% | 0.00 | 0.0030 | 0% | no |
| sh05-fbm | one-night | 17.7% | 0.51 | 50 ms | 100% | 0.19 | 0.0041 | 0% | no |
| sh06-halftone | one-night | 6.4% | 0.41 | 0 ms | 100% | 0.26 | 0.0043 | 0% | no |
| sh07-mandelbrot | one-night | 4.0% | 0.64 | 67 ms | 100% | 0.23 | 0.0035 | 0% | no |
| sh08-raymarch | one-night | 3.1% | 0.28 | 17 ms | 100% | 0.06 | 0.0025 | 0% | no |
| sh09-kaleido | one-night | 7.5% | 0.40 | 67 ms | 75% | 0.13 | 0.0030 | 0% | no |
| sh10-voronoi | one-night | 10.7% | 0.39 | 67 ms | 100% | 0.09 | 0.0105 | 0% | no |
| g01-hex-grid | one-night | 13.8% | 0.11 | 500 ms | 75% | 0.33 | 0.0011 | 0% | no |
| g02-moire | one-night | 14.5% | 0.56 | 67 ms | 100% | 0.28 | 0.0095 | 0% | no |
| g03-starfield | one-night | 2.4% | 0.39 | 83 ms | 100% | 0.64 | 0.0004 | 0% | no |
| g04-tesseract | one-night | 16.7% | 0.16 | 100 ms | 100% | 0.22 | 0.0016 | 0% | no |
| g05-lattice | one-night | 13.5% | 0.52 | 67 ms | 75% | 0.36 | 0.0066 | 0% | no |
| g06-spiral | one-night | 11.7% | 0.66 | 200 ms | 75% | -0.25 | 0.0034 | 0% | no |
| g07-concentric | one-night | 14.6% | 0.11 | 500 ms | 75% | 0.29 | 0.0000 | 0% | no |
| g08-checker | one-night | 20.0% | 0.42 | 50 ms | 100% | 0.01 | 0.0135 | 0% | no |
| g09-triangles | one-night | 20.4% | 0.21 | 500 ms | 75% | 0.24 | 0.0022 | 0% | no |
| g10-wireframe | one-night | 1.2% | 0.42 | 50 ms | 75% | 0.52 | 0.0010 | 0% | no |
| t01-cells | one-night | 5.7% | 0.38 | 67 ms | 100% | 0.05 | 0.0005 | 0% | no |
| t02-coral | one-night | 8.5% | 0.56 | 50 ms | 100% | 0.11 | 0.0015 | 0% | no |
| t03-veins | one-night | 4.9% | 0.49 | 67 ms | 100% | 0.35 | 0.0006 | 0% | no |
| t04-moss | one-night | 8.4% | 0.44 | 67 ms | 100% | 0.22 | 0.0011 | 0% | no |
| t05-fluid | one-night | 9.9% | 0.55 | 50 ms | 100% | 0.26 | 0.0019 | 0% | no |
| t06-scanlines | one-night | 3.4% | 0.44 | 0 ms | 100% | 0.39 | 0.0137 | 0% | no |
| t07-rgb-shift | one-night | 2.0% | 0.53 | 33 ms | 100% | 0.00 | 0.0020 | 0% | no |
| t08-block-glitch | one-night | 5.7% | 0.33 | 67 ms | 75% | 0.11 | 0.0009 | 0% | no |
| t09-vhs | one-night | 7.7% | 0.50 | 33 ms | 100% | 0.39 | 0.0176 | 0% | no |
| t10-ghost | one-night | 0.8% | 0.46 | 50 ms | 100% | 0.25 | 0.0010 | 0% | no |

### Agudos

| Escena | Pista | Controlado | Real | Lag | Coverage | High corr | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| b01-noise | one-night | 6.6% | 0.28 | 117 ms | 100% | 0.32 | 0.0005 | 0% | no |
| b02-osc | one-night | 6.9% | 0.16 | 283 ms | 100% | 0.11 | 0.0009 | 0% | no |
| b03-gradient | one-night | 4.8% | 0.41 | 500 ms | 50% | 0.62 | 0.0006 | 0% | no |
| b04-shape | one-night | 18.8% | 0.10 | 67 ms | 100% | 0.20 | 0.0004 | 0% | no |
| b05-voronoi | one-night | 6.2% | 0.18 | 0 ms | 100% | 0.38 | 0.0002 | 0% | no |
| r01-pulse | one-night | 35.4% | 0.54 | 67 ms | 75% | 0.16 | 0.0000 | 0% | no |
| r02-bars | one-night | 2.0% | 0.39 | 83 ms | 100% | 0.21 | 0.0007 | 0% | no |
| r03-rings | one-night | 6.8% | 0.11 | 383 ms | 100% | 0.37 | 0.0000 | 2% | no |
| r04-spectrum | one-night | 3.7% | 0.52 | 67 ms | 75% | 0.55 | 0.0007 | 0% | no |
| r05-soft-pulse | one-night | 4.9% | 0.37 | 500 ms | 75% | 0.64 | 0.0002 | 0% | no |
| r06-frequency-palette | one-night | 10.6% | 0.39 | 500 ms | 75% | 0.66 | 0.0003 | 0% | no |
| r07-soft-rings | one-night | 1.6% | 0.38 | 333 ms | 100% | 0.23 | 0.0000 | 100% | no |
| esfera | one-night | 11.6% | 0.28 | 0 ms | 100% | 0.35 | 0.0507 | 0% | no |
| esfera-ameba | one-night | 5.3% | 0.56 | 117 ms | 75% | 0.12 | 0.0041 | 0% | no |
| zozobra | one-night | 1.2% | 0.81 | 67 ms | 75% | -0.07 | 0.0007 | 0% | no |
| sinestesia | one-night | 5.7% | 0.12 | 0 ms | 100% | 0.31 | 0.0012 | 2% | no |
| albedo | one-night | 2.3% | 0.31 | 0 ms | 100% | 0.24 | 0.0004 | 0% | no |
| sosiego | one-night | 0.6% | -0.10 | 33 ms | 50% | 0.44 | 0.0008 | 0% | no |
| anhedonia | one-night | 14.8% | 0.78 | 67 ms | 75% | 0.05 | 0.0019 | 0% | no |
| anhelo | one-night | 4.1% | 0.45 | 50 ms | 100% | 0.22 | 0.0012 | 0% | no |
| saudade | one-night | 13.3% | 0.39 | 33 ms | 50% | 0.73 | 0.1287 | 0% | no |
| quiasmo | one-night | 1.9% | 0.20 | 0 ms | 75% | 0.55 | 0.0070 | 0% | no |
| epitafio | one-night | 5.5% | 0.45 | 67 ms | 100% | 0.17 | 0.0036 | 0% | no |
| reducto | one-night | 2.6% | 0.80 | 50 ms | 75% | -0.08 | 0.0147 | 0% | no |
| anastrofe | one-night | 8.4% | 0.10 | 0 ms | 100% | 0.35 | 0.0119 | 0% | no |
| patxi | one-night | 5.2% | 0.24 | 67 ms | 100% | 0.19 | 0.0009 | 0% | no |
| nebulosa-i | one-night | 16.3% | 0.42 | 50 ms | 75% | 0.59 | 0.0143 | 0% | no |
| nebulosa-ii | one-night | 7.3% | 0.35 | 67 ms | 100% | 0.15 | 0.0006 | 0% | no |
| nebulosa-iii | one-night | 1.8% | 0.62 | 83 ms | 100% | 0.26 | 0.0016 | 0% | no |
| hilos-de-seda | one-night | 3.9% | 0.44 | 0 ms | 75% | -0.09 | 0.0014 | 0% | no |
| vortice | one-night | 3.1% | 0.69 | 50 ms | 100% | 0.04 | 0.0009 | 0% | no |
| aurora | one-night | 13.4% | 0.58 | 67 ms | 100% | 0.00 | 0.0046 | 0% | no |
| vortice-de-sueno | one-night | 5.9% | 0.47 | 500 ms | 75% | 0.54 | 0.0023 | 0% | no |
| celulas-de-agua | one-night | 8.1% | 0.36 | 67 ms | 75% | 0.15 | 0.0006 | 0% | no |
| luz-polarizada | one-night | 5.5% | 0.53 | 33 ms | 100% | -0.03 | 0.0017 | 0% | no |
| eye-in-the-sky | one-night | 6.6% | 0.32 | 0 ms | 100% | 0.11 | 0.0010 | 0% | no |
| ee-1 | one-night | 6.4% | -0.18 | 67 ms | 25% | 0.67 | 0.0059 | 0% | no |
| onda-expansiva | one-night | 3.6% | 0.51 | 500 ms | 50% | 0.50 | 0.0311 | 0% | no |
| motivo-demoniaco | one-night | 18.7% | 0.64 | 50 ms | 100% | 0.31 | 0.0174 | 0% | no |
| noesis | one-night | 50.3% | 0.40 | 67 ms | 50% | -0.03 | 0.0001 | 0% | no |
| c02-chroma | one-night | 1.5% | 0.36 | 50 ms | 100% | 0.33 | 0.0002 | 0% | no |
| c03-tempo | one-night | 28.3% | 0.49 | 67 ms | 75% | 0.06 | 0.0002 | 0% | no |
| c04-synesthesia | one-night | 1.1% | 0.35 | 500 ms | 50% | 0.50 | 0.0002 | 0% | no |
| c05-spectrum-orbit | one-night | 6.1% | 0.46 | 50 ms | 75% | 0.54 | 0.0009 | 0% | no |
| c06-soft-bloom | one-night | 4.5% | 0.50 | 50 ms | 100% | 0.27 | 0.0001 | 0% | no |
| sh01-plasma | one-night | 5.7% | 0.51 | 17 ms | 75% | -0.15 | 0.0071 | 0% | no |
| sh02-tunnel | one-night | 24.0% | 0.52 | 50 ms | 75% | 0.19 | 0.0072 | 0% | no |
| sh03-julia | one-night | 10.5% | 0.64 | 83 ms | 100% | 0.05 | 0.0017 | 0% | no |
| sh04-metaballs | one-night | 5.9% | 0.09 | 83 ms | 75% | 0.41 | 0.0038 | 0% | no |
| sh05-fbm | one-night | 14.3% | 0.52 | 0 ms | 100% | 0.50 | 0.0046 | 0% | no |
| sh06-halftone | one-night | 5.7% | 0.74 | 50 ms | 100% | 0.07 | 0.0111 | 0% | no |
| sh07-mandelbrot | one-night | 4.4% | 0.34 | 17 ms | 100% | 0.31 | 0.0042 | 0% | no |
| sh08-raymarch | one-night | 2.1% | 0.23 | 17 ms | 75% | 0.59 | 0.0028 | 0% | no |
| sh09-kaleido | one-night | 8.4% | 0.45 | 33 ms | 75% | 0.45 | 0.0038 | 0% | no |
| sh10-voronoi | one-night | 9.3% | 0.49 | 67 ms | 100% | 0.08 | 0.0127 | 0% | no |
| g01-hex-grid | one-night | 13.1% | 0.25 | 50 ms | 100% | 0.21 | 0.0011 | 0% | no |
| g02-moire | one-night | 14.2% | 0.53 | 50 ms | 100% | -0.01 | 0.0096 | 0% | no |
| g03-starfield | one-night | 2.4% | 0.44 | 500 ms | 50% | 0.73 | 0.0003 | 0% | no |
| g04-tesseract | one-night | 18.6% | 0.17 | 250 ms | 100% | 0.16 | 0.0019 | 0% | no |
| g05-lattice | one-night | 14.0% | 0.47 | 50 ms | 75% | 0.67 | 0.0081 | 0% | no |
| g06-spiral | one-night | 11.0% | 0.14 | 350 ms | 75% | 0.35 | 0.0034 | 0% | no |
| g07-concentric | one-night | 15.2% | 0.14 | 483 ms | 100% | 0.14 | 0.0000 | 0% | no |
| g08-checker | one-night | 24.9% | 0.54 | 17 ms | 100% | 0.20 | 0.0162 | 0% | no |
| g09-triangles | one-night | 21.1% | 0.26 | 500 ms | 100% | 0.16 | 0.0022 | 0% | no |
| g10-wireframe | one-night | 1.6% | 0.57 | 0 ms | 50% | 0.47 | 0.0016 | 100% | no |
| t01-cells | one-night | 5.7% | 0.54 | 67 ms | 100% | 0.36 | 0.0005 | 0% | no |
| t02-coral | one-night | 8.9% | 0.58 | 0 ms | 100% | 0.33 | 0.0017 | 0% | no |
| t03-veins | one-night | 5.0% | 0.45 | 500 ms | 75% | 0.70 | 0.0006 | 0% | no |
| t04-moss | one-night | 8.5% | 0.38 | 50 ms | 75% | 0.62 | 0.0010 | 0% | no |
| t05-fluid | one-night | 8.3% | 0.48 | 50 ms | 100% | 0.51 | 0.0021 | 0% | no |
| t06-scanlines | one-night | 3.5% | 0.36 | 500 ms | 50% | 0.61 | 0.0130 | 0% | no |
| t07-rgb-shift | one-night | 1.8% | 0.26 | 0 ms | 75% | 0.55 | 0.0020 | 0% | no |
| t08-block-glitch | one-night | 4.8% | 0.52 | 33 ms | 100% | 0.03 | 0.0009 | 0% | no |
| t09-vhs | one-night | 5.6% | 0.43 | 500 ms | 75% | 0.77 | 0.0144 | 0% | no |
| t10-ghost | one-night | 1.0% | 0.04 | 33 ms | 75% | 0.44 | 0.0005 | 0% | no |

## Limitaciones

- La correlación en tiempo real es ruidosa: el movimiento de una escena incluye animación propia (`time`, `osc`, feedback) que no depende del bajo. Por eso la aceptación principal usa la prueba controlada, que inyecta la envolvente real del stem a 60 Hz.
- La prueba controlada no reproduce el audio dentro del navegador: usa la verdad del stem y el mismo objeto `ENGINE` que ve la UI. La prueba en tiempo real sí reproduce el mix real y mide latencia/cobertura.
- SwiftShader y la lectura del canvas pueden introducir un frame de retraso; se descarta el primer frame y se busca el mejor lag de 0–500 ms.
- Demucs puede dejar bleed del bajo en la mezcla; la correlación del motor con el stem aislado no es 1.0.
- Los valores absolutos dependen de la pista, la ventana y la máquina. El baseline se guarda para detectar regresiones relativas.

## Archivos

- `tools/backtest-scenes-sync.js` — pipeline.
- `docs/scene-benchmark/results.json` — resultados completos.
- `docs/scene-benchmark/results.csv` — tabla plana.
- `test/fixtures/scene-benchmark-baseline.json` — baseline de regresión.
- `test/scene-benchmark.test.js` — test de regresión.

