# Scene ↔ audio sync benchmark

Generado: 2026-12-12T16:54:42.801Z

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
| ≥80 % de escenas con respuesta clara al bajo (controlado) | 100.0% | PASS |
| Sin fades a negro permanentes | 0 | PASS |
| Graves mejora la respuesta controlada al bajo | 0.0819 vs 0.0729 | PASS |
| Agudos mejora la respuesta a agudos | 0.32 vs 0.20 | PASS |
| Jitter estático bajo (< 0.02) | 0.0067 | PASS |
| Latencia mediana < 150 ms | 83 ms | PASS |
| Motor sigue la envolvente de bajo (r ≥ 0.75) | 0.807 | PASS |

## Resumen por preset

| Preset | Controlado positivo | Real positivo | Bass corr real | Bass coverage | High step | High corr | Jitter estático | Fades | Latencia mediana | Motor (env.) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Equilibrado | 100.0% | 93.3% | 0.37 | 90.3% | 0.0643 | 0.20 | 0.0067 | 0 | 83 ms | 0.777 |
| Graves | 100.0% | 89.3% | 0.37 | 88.3% | 0.0736 | 0.29 | 0.0072 | 0 | 83 ms | 0.842 |
| Agudos | 100.0% | 92.0% | 0.40 | 86.0% | 0.0562 | 0.32 | 0.0062 | 0 | 75 ms | 0.801 |

## Antes / después (escenas medidas en ambos backtests)

El “antes” usa la métrica antigua (correlación solo con envolvente y jitter sin normalizar). El “después” usa la correlación con envolvente+onsets y la prueba controlada.

| Escena | Preset | Bass antes | Bass después | Jitter antes | Jitter después (estático) | Lag después |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| b03-gradient | Equilibrado | 0.24 | 0.07 | 0.020 | 0.001 | 150 ms |
| b03-gradient | Graves | -0.01 | 0.26 | 0.027 | 0.000 | 83 ms |
| r01-pulse | Equilibrado | 0.28 | 0.41 | 1.248 | 0.000 | 67 ms |
| r01-pulse | Graves | 0.39 | 0.35 | 1.465 | 0.000 | 67 ms |
| esfera | Equilibrado | 0.13 | 0.43 | 0.428 | 0.056 | 433 ms |
| esfera | Graves | 0.00 | 0.01 | 0.249 | 0.053 | 267 ms |
| sinestesia | Equilibrado | 0.35 | 0.47 | 0.542 | 0.003 | 67 ms |
| sinestesia | Graves | 0.23 | 0.60 | 0.611 | 0.002 | 217 ms |
| saudade | Equilibrado | 0.38 | 0.50 | 0.053 | 0.132 | 233 ms |
| saudade | Graves | 0.16 | 0.49 | 0.066 | 0.132 | 117 ms |
| noesis | Equilibrado | 0.51 | 0.43 | 0.312 | 0.000 | 100 ms |
| noesis | Graves | 0.50 | 0.48 | 0.475 | 0.000 | 83 ms |
| c03-tempo | Equilibrado | 0.30 | 0.58 | 2.585 | 0.000 | 50 ms |
| c03-tempo | Graves | 0.27 | 0.37 | 4.238 | 0.000 | 67 ms |
| c06-soft-bloom | Equilibrado | 0.02 | 0.36 | 0.261 | 0.000 | 17 ms |
| c06-soft-bloom | Graves | 0.16 | 0.42 | 0.239 | 0.000 | 133 ms |

## Peores escenas (respuesta controlada media)

| Escena | Carpeta | Controlado | Real | Coverage | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Anillos suaves (r07-soft-rings) | rhythm | 1.0% | 0.20 | 100% | 0.0001 | 0% | no |
| Malla de alambre (g10-wireframe) | geometry | 1.1% | 0.33 | 100% | 0.0011 | 0% | no |
| Desplazamiento RGB (t07-rgb-shift) | textures | 1.9% | 0.28 | 92% | 0.0020 | 0% | no |
| Albedo (albedo) | songs | 2.4% | 0.36 | 83% | 0.0005 | 0% | no |
| Campo de estrellas (g03-starfield) | geometry | 2.4% | 0.46 | 75% | 0.0003 | 0% | no |
| Raymarch GLSL (sh08-raymarch) | shaders | 2.6% | 0.25 | 83% | 0.0029 | 0% | no |
| Vórtice (vortice) | basics | 2.7% | 0.45 | 92% | 0.0011 | 0% | no |
| Barras de bajo (r02-bars) | rhythm | 2.9% | 0.39 | 92% | 0.0008 | 0% | no |
| Espectro (r04-spectrum) | rhythm | 3.3% | 0.47 | 92% | 0.0007 | 0% | no |
| Nebulosa III (nebulosa-iii) | basics | 3.7% | 0.67 | 92% | 0.0032 | 0% | no |

## Mejores escenas

| Escena | Carpeta | Controlado | Real | Coverage |
| --- | --- | ---: | ---: | ---: |
| Noesis (CQT + wavelet) (noesis) | complete | 51.5% | 0.54 | 83% |
| Pulso (r01-pulse) | rhythm | 35.4% | 0.53 | 92% |
| Tempo (c03-tempo) | complete | 26.5% | 0.55 | 75% |
| Anhelo (anhelo) | songs | 25.2% | 0.39 | 100% |
| Túnel GLSL (sh02-tunnel) | shaders | 23.8% | 0.46 | 100% |
| Tablero (g08-checker) | geometry | 21.3% | 0.40 | 100% |
| Triángulos (g09-triangles) | geometry | 21.0% | 0.34 | 100% |
| Esfera (esfera) | spheres | 20.7% | 0.32 | 92% |
| Motivo demoníaco (motivo-demoniaco) | basics | 19.8% | 0.38 | 92% |
| Nebulosa I (nebulosa-i) | basics | 18.3% | 0.49 | 92% |

## Detalle por escena y preset

### Equilibrado

| Escena | Pista | Controlado | Real | Lag | Coverage | High corr | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| b01-noise | one-night | 8.1% | 0.14 | 83 ms | 100% | 0.50 | 0.0004 | 0% | no |
| b02-osc | one-night | 5.3% | 0.27 | 450 ms | 100% | 0.25 | 0.0009 | 0% | no |
| b03-gradient | one-night | 4.1% | 0.16 | 150 ms | 100% | 0.15 | 0.0010 | 0% | no |
| b04-shape | one-night | 16.7% | 0.22 | 67 ms | 100% | 0.41 | 0.0005 | 0% | no |
| b05-voronoi | one-night | 6.7% | 0.24 | 50 ms | 100% | 0.17 | 0.0002 | 0% | no |
| r01-pulse | one-night | 35.4% | 0.54 | 67 ms | 100% | 0.26 | 0.0000 | 0% | no |
| r02-bars | one-night | 3.2% | 0.37 | 100 ms | 75% | -0.03 | 0.0008 | 0% | no |
| r03-rings | one-night | 4.4% | 0.38 | 17 ms | 100% | 0.09 | 0.0000 | 4% | no |
| r04-spectrum | one-night | 2.9% | 0.40 | 100 ms | 100% | -0.02 | 0.0006 | 0% | no |
| r05-soft-pulse | one-night | 4.0% | 0.33 | 83 ms | 75% | 0.29 | 0.0002 | 0% | no |
| r06-frequency-palette | one-night | 12.2% | 0.49 | 100 ms | 75% | 0.25 | 0.0004 | 0% | no |
| r07-soft-rings | one-night | 1.0% | 0.25 | 500 ms | 100% | 0.18 | 0.0000 | 0% | no |
| esfera | one-night | 18.9% | 0.43 | 433 ms | 100% | 0.16 | 0.0559 | 0% | no |
| esfera-ameba | one-night | 4.7% | 0.28 | 0 ms | 75% | 0.07 | 0.0159 | 0% | no |
| zozobra | one-night | 11.1% | 0.22 | 33 ms | 75% | 0.14 | 0.0012 | 0% | no |
| sinestesia | one-night | 12.3% | 0.47 | 67 ms | 100% | 0.36 | 0.0026 | 0% | no |
| albedo | one-night | 2.4% | 0.38 | 100 ms | 100% | 0.01 | 0.0006 | 0% | no |
| sosiego | one-night | 8.7% | 0.42 | 0 ms | 100% | -0.05 | 0.0032 | 0% | no |
| anhedonia | one-night | 15.2% | 0.45 | 100 ms | 100% | 0.13 | 0.0017 | 0% | no |
| anhelo | one-night | 18.7% | 0.29 | 17 ms | 100% | 0.12 | 0.0024 | 0% | no |
| saudade | one-night | 14.7% | 0.50 | 233 ms | 100% | 0.75 | 0.1318 | 0% | no |
| quiasmo | one-night | 9.7% | 0.51 | 0 ms | 75% | 0.13 | 0.0089 | 0% | no |
| epitafio | one-night | 5.8% | 0.14 | 0 ms | 75% | 0.56 | 0.0043 | 0% | no |
| reducto | one-night | 7.2% | 0.31 | 50 ms | 75% | 0.03 | 0.0045 | 0% | no |
| anastrofe | one-night | 17.6% | 0.16 | 183 ms | 75% | 0.37 | 0.0156 | 0% | no |
| patxi | one-night | 3.5% | 0.28 | 467 ms | 75% | 0.04 | 0.0001 | 0% | no |
| nebulosa-i | one-night | 19.8% | 0.69 | 67 ms | 100% | 0.29 | 0.0185 | 0% | no |
| nebulosa-ii | one-night | 9.5% | 0.51 | 117 ms | 75% | 0.09 | 0.0014 | 0% | no |
| nebulosa-iii | one-night | 3.9% | 0.65 | 33 ms | 100% | 0.27 | 0.0039 | 0% | no |
| hilos-de-seda | one-night | 10.6% | 0.39 | 133 ms | 100% | 0.17 | 0.0036 | 0% | no |
| vortice | one-night | 1.7% | 0.50 | 0 ms | 100% | 0.21 | 0.0012 | 0% | no |
| aurora | one-night | 5.6% | 0.36 | 83 ms | 100% | 0.17 | 0.0048 | 0% | no |
| vortice-de-sueno | one-night | 5.6% | 0.45 | 500 ms | 100% | 0.55 | 0.0037 | 0% | no |
| celulas-de-agua | one-night | 7.9% | 0.40 | 467 ms | 100% | 0.16 | 0.0009 | 0% | no |
| luz-polarizada | one-night | 4.8% | 0.57 | 67 ms | 75% | 0.28 | 0.0019 | 0% | no |
| eye-in-the-sky | one-night | 6.6% | 0.29 | 50 ms | 75% | 0.06 | 0.0011 | 0% | no |
| ee-1 | one-night | 4.8% | 0.20 | 500 ms | 50% | 0.77 | 0.0142 | 0% | no |
| onda-expansiva | one-night | 5.3% | 0.34 | 67 ms | 75% | -0.03 | 0.0430 | 0% | no |
| motivo-demoniaco | one-night | 14.3% | 0.50 | 150 ms | 100% | 0.24 | 0.0188 | 0% | no |
| noesis | one-night | 53.6% | 0.50 | 100 ms | 100% | 0.09 | 0.0001 | 0% | no |
| c02-chroma | one-night | 9.4% | 0.09 | 0 ms | 100% | 0.36 | 0.0004 | 0% | no |
| c03-tempo | one-night | 24.4% | 0.58 | 50 ms | 75% | 0.23 | 0.0003 | 0% | no |
| c04-synesthesia | one-night | 6.7% | 0.27 | 0 ms | 75% | 0.02 | 0.0003 | 0% | no |
| c05-spectrum-orbit | one-night | 5.9% | 0.42 | 100 ms | 100% | 0.04 | 0.0010 | 0% | no |
| c06-soft-bloom | one-night | 4.9% | 0.36 | 17 ms | 100% | 0.29 | 0.0002 | 0% | no |
| sh01-plasma | one-night | 5.5% | 0.27 | 50 ms | 100% | 0.34 | 0.0076 | 0% | no |
| sh02-tunnel | one-night | 23.9% | 0.42 | 117 ms | 100% | 0.16 | 0.0080 | 0% | no |
| sh03-julia | one-night | 8.7% | 0.18 | 100 ms | 100% | 0.34 | 0.0008 | 0% | no |
| sh04-metaballs | one-night | 5.2% | 0.35 | 117 ms | 100% | 0.47 | 0.0021 | 0% | no |
| sh05-fbm | one-night | 12.1% | 0.36 | 83 ms | 100% | 0.12 | 0.0026 | 0% | no |
| sh06-halftone | one-night | 4.9% | 0.31 | 0 ms | 100% | 0.17 | 0.0068 | 0% | no |
| sh07-mandelbrot | one-night | 3.4% | 0.56 | 67 ms | 75% | 0.09 | 0.0036 | 0% | no |
| sh08-raymarch | one-night | 2.3% | 0.26 | 50 ms | 100% | 0.25 | 0.0027 | 0% | no |
| sh09-kaleido | one-night | 8.4% | 0.38 | 83 ms | 100% | 0.05 | 0.0050 | 0% | no |
| sh10-voronoi | one-night | 9.6% | 0.40 | 117 ms | 100% | 0.12 | 0.0121 | 0% | no |
| g01-hex-grid | one-night | 13.7% | 0.30 | 417 ms | 75% | 0.15 | 0.0011 | 0% | no |
| g02-moire | one-night | 14.5% | 0.57 | 100 ms | 100% | 0.21 | 0.0094 | 0% | no |
| g03-starfield | one-night | 2.5% | 0.54 | 83 ms | 75% | 0.23 | 0.0003 | 0% | no |
| g04-tesseract | one-night | 17.9% | 0.13 | 0 ms | 100% | 0.28 | 0.0019 | 0% | no |
| g05-lattice | one-night | 13.2% | 0.47 | 33 ms | 75% | 0.15 | 0.0066 | 0% | no |
| g06-spiral | one-night | 11.6% | -0.08 | 83 ms | 75% | 0.25 | 0.0033 | 0% | no |
| g07-concentric | one-night | 14.2% | 0.40 | 0 ms | 75% | 0.03 | 0.0000 | 0% | no |
| g08-checker | one-night | 20.8% | 0.45 | 83 ms | 100% | 0.02 | 0.0106 | 0% | no |
| g09-triangles | one-night | 22.2% | 0.20 | 50 ms | 100% | 0.05 | 0.0026 | 0% | no |
| g10-wireframe | one-night | 1.0% | 0.64 | 100 ms | 100% | -0.02 | 0.0011 | 0% | no |
| t01-cells | one-night | 5.2% | 0.42 | 0 ms | 75% | -0.10 | 0.0006 | 0% | no |
| t02-coral | one-night | 5.0% | 0.37 | 100 ms | 100% | 0.28 | 0.0016 | 0% | no |
| t03-veins | one-night | 4.7% | 0.51 | 50 ms | 75% | 0.06 | 0.0008 | 0% | no |
| t04-moss | one-night | 8.7% | 0.29 | 133 ms | 100% | 0.43 | 0.0012 | 0% | no |
| t05-fluid | one-night | 8.4% | 0.56 | 50 ms | 100% | 0.19 | 0.0024 | 0% | no |
| t06-scanlines | one-night | 4.5% | 0.30 | 83 ms | 100% | 0.29 | 0.0136 | 0% | no |
| t07-rgb-shift | one-night | 2.0% | 0.20 | 0 ms | 100% | 0.43 | 0.0020 | 0% | no |
| t08-block-glitch | one-night | 6.4% | 0.56 | 33 ms | 75% | 0.00 | 0.0015 | 0% | no |
| t09-vhs | one-night | 6.6% | 0.39 | 17 ms | 100% | 0.21 | 0.0158 | 0% | no |
| t10-ghost | one-night | 10.0% | 0.51 | 467 ms | 50% | 0.25 | 0.0028 | 0% | no |

### Graves

| Escena | Pista | Controlado | Real | Lag | Coverage | High corr | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| b01-noise | one-night | 8.1% | 0.21 | 500 ms | 75% | 0.40 | 0.0006 | 0% | no |
| b02-osc | one-night | 5.2% | 0.15 | 67 ms | 100% | 0.18 | 0.0009 | 0% | no |
| b03-gradient | one-night | 4.8% | 0.38 | 83 ms | 75% | 0.58 | 0.0004 | 0% | no |
| b04-shape | one-night | 18.1% | 0.13 | 0 ms | 100% | 0.24 | 0.0004 | 0% | no |
| b05-voronoi | one-night | 6.4% | 0.26 | 83 ms | 100% | 0.11 | 0.0002 | 0% | no |
| r01-pulse | one-night | 35.4% | 0.49 | 67 ms | 100% | 0.28 | 0.0000 | 0% | no |
| r02-bars | one-night | 3.4% | 0.39 | 83 ms | 100% | 0.14 | 0.0010 | 0% | no |
| r03-rings | one-night | 4.4% | 0.40 | 0 ms | 100% | 0.06 | 0.0000 | 2% | no |
| r04-spectrum | one-night | 3.5% | 0.58 | 50 ms | 100% | 0.12 | 0.0007 | 0% | no |
| r05-soft-pulse | one-night | 4.5% | 0.34 | 67 ms | 100% | 0.49 | 0.0002 | 0% | no |
| r06-frequency-palette | one-night | 11.4% | 0.42 | 83 ms | 100% | 0.45 | 0.0003 | 0% | no |
| r07-soft-rings | one-night | 1.0% | 0.17 | 0 ms | 100% | 0.17 | 0.0001 | 0% | no |
| esfera | one-night | 31.7% | 0.28 | 267 ms | 75% | 0.46 | 0.0528 | 0% | no |
| esfera-ameba | one-night | 11.1% | 0.55 | 500 ms | 50% | 0.67 | 0.0098 | 0% | no |
| zozobra | one-night | 14.9% | 0.19 | 500 ms | 75% | 0.24 | 0.0007 | 0% | no |
| sinestesia | one-night | 7.8% | 0.60 | 217 ms | 100% | 0.13 | 0.0017 | 0% | no |
| albedo | one-night | 2.4% | 0.36 | 500 ms | 50% | 0.24 | 0.0005 | 0% | no |
| sosiego | one-night | 8.2% | 0.32 | 500 ms | 25% | 0.46 | 0.0009 | 0% | no |
| anhedonia | one-night | 15.4% | 0.64 | 83 ms | 100% | 0.33 | 0.0019 | 0% | no |
| anhelo | one-night | 53.4% | 0.39 | 0 ms | 100% | 0.15 | 0.0040 | 0% | no |
| saudade | one-night | 14.0% | 0.49 | 117 ms | 100% | 0.34 | 0.1315 | 0% | no |
| quiasmo | one-night | 12.2% | 0.40 | 500 ms | 25% | 0.44 | 0.0093 | 0% | no |
| epitafio | one-night | 6.2% | 0.21 | 50 ms | 75% | 0.44 | 0.0041 | 0% | no |
| reducto | one-night | 8.3% | 0.56 | 500 ms | 50% | 0.74 | 0.0068 | 0% | no |
| anastrofe | one-night | 9.3% | 0.47 | 0 ms | 100% | 0.18 | 0.0314 | 0% | no |
| patxi | one-night | 3.5% | -0.09 | 17 ms | 50% | 0.24 | 0.0000 | 0% | no |
| nebulosa-i | one-night | 17.4% | 0.32 | 67 ms | 100% | 0.43 | 0.0187 | 0% | no |
| nebulosa-ii | one-night | 5.7% | 0.56 | 117 ms | 100% | 0.26 | 0.0012 | 0% | no |
| nebulosa-iii | one-night | 3.8% | 0.62 | 100 ms | 100% | 0.52 | 0.0028 | 0% | no |
| hilos-de-seda | one-night | 3.5% | 0.47 | 67 ms | 100% | 0.34 | 0.0028 | 0% | no |
| vortice | one-night | 3.8% | 0.32 | 50 ms | 75% | 0.43 | 0.0011 | 0% | no |
| aurora | one-night | 5.8% | 0.54 | 117 ms | 100% | 0.50 | 0.0047 | 0% | no |
| vortice-de-sueno | one-night | 5.8% | 0.36 | 83 ms | 75% | 0.55 | 0.0039 | 0% | no |
| celulas-de-agua | one-night | 8.3% | 0.24 | 500 ms | 100% | 0.24 | 0.0009 | 0% | no |
| luz-polarizada | one-night | 5.1% | 0.46 | 33 ms | 100% | -0.06 | 0.0018 | 0% | no |
| eye-in-the-sky | one-night | 5.9% | 0.03 | 267 ms | 100% | 0.27 | 0.0011 | 0% | no |
| ee-1 | one-night | 5.9% | -0.23 | 500 ms | 50% | 0.66 | 0.0196 | 0% | no |
| onda-expansiva | one-night | 5.3% | 0.63 | 83 ms | 100% | 0.39 | 0.0358 | 0% | no |
| motivo-demoniaco | one-night | 26.1% | 0.56 | 17 ms | 100% | -0.08 | 0.0432 | 0% | no |
| noesis | one-night | 50.3% | 0.59 | 83 ms | 75% | 0.03 | 0.0002 | 0% | no |
| c02-chroma | one-night | 9.7% | 0.21 | 500 ms | 75% | 0.30 | 0.0004 | 0% | no |
| c03-tempo | one-night | 23.5% | 0.37 | 67 ms | 75% | -0.12 | 0.0003 | 0% | no |
| c04-synesthesia | one-night | 6.6% | 0.16 | 50 ms | 75% | 0.37 | 0.0004 | 0% | no |
| c05-spectrum-orbit | one-night | 6.1% | 0.53 | 100 ms | 100% | 0.26 | 0.0011 | 0% | no |
| c06-soft-bloom | one-night | 4.6% | 0.43 | 133 ms | 75% | 0.15 | 0.0001 | 0% | no |
| sh01-plasma | one-night | 5.1% | 0.49 | 0 ms | 100% | 0.04 | 0.0070 | 0% | no |
| sh02-tunnel | one-night | 23.8% | 0.49 | 67 ms | 100% | 0.25 | 0.0076 | 0% | no |
| sh03-julia | one-night | 8.6% | 0.54 | 150 ms | 100% | -0.10 | 0.0019 | 0% | no |
| sh04-metaballs | one-night | 3.0% | 0.17 | 50 ms | 100% | 0.42 | 0.0025 | 0% | no |
| sh05-fbm | one-night | 18.4% | 0.50 | 50 ms | 100% | 0.27 | 0.0046 | 0% | no |
| sh06-halftone | one-night | 6.7% | 0.55 | 0 ms | 100% | -0.07 | 0.0051 | 0% | no |
| sh07-mandelbrot | one-night | 4.1% | 0.46 | 50 ms | 100% | -0.00 | 0.0041 | 0% | no |
| sh08-raymarch | one-night | 2.7% | 0.06 | 0 ms | 50% | 0.37 | 0.0028 | 0% | no |
| sh09-kaleido | one-night | 8.5% | 0.42 | 500 ms | 75% | 0.48 | 0.0038 | 0% | no |
| sh10-voronoi | one-night | 10.7% | 0.33 | 33 ms | 100% | 0.15 | 0.0123 | 0% | no |
| g01-hex-grid | one-night | 17.9% | 0.23 | 500 ms | 100% | 0.24 | 0.0011 | 0% | no |
| g02-moire | one-night | 14.3% | 0.72 | 83 ms | 100% | 0.22 | 0.0096 | 0% | no |
| g03-starfield | one-night | 2.4% | 0.36 | 133 ms | 100% | 0.61 | 0.0004 | 0% | no |
| g04-tesseract | one-night | 16.5% | 0.11 | 500 ms | 100% | 0.28 | 0.0014 | 0% | no |
| g05-lattice | one-night | 13.7% | 0.55 | 83 ms | 100% | 0.34 | 0.0083 | 0% | no |
| g06-spiral | one-night | 15.5% | 0.31 | 0 ms | 100% | 0.34 | 0.0036 | 0% | no |
| g07-concentric | one-night | 14.7% | -0.11 | 467 ms | 75% | 0.53 | 0.0000 | 0% | no |
| g08-checker | one-night | 20.4% | 0.29 | 0 ms | 100% | 0.16 | 0.0151 | 0% | no |
| g09-triangles | one-night | 20.0% | 0.20 | 0 ms | 100% | 0.19 | 0.0023 | 0% | no |
| g10-wireframe | one-night | 1.0% | 0.12 | 0 ms | 100% | 0.34 | 0.0012 | 0% | no |
| t01-cells | one-night | 5.7% | 0.41 | 100 ms | 100% | 0.15 | 0.0006 | 0% | no |
| t02-coral | one-night | 8.4% | 0.51 | 83 ms | 100% | 0.29 | 0.0017 | 0% | no |
| t03-veins | one-night | 4.9% | 0.55 | 83 ms | 100% | 0.38 | 0.0007 | 0% | no |
| t04-moss | one-night | 8.5% | 0.52 | 67 ms | 100% | 0.31 | 0.0014 | 0% | no |
| t05-fluid | one-night | 8.3% | 0.48 | 83 ms | 100% | 0.30 | 0.0024 | 0% | no |
| t06-scanlines | one-night | 3.8% | 0.39 | 0 ms | 100% | 0.73 | 0.0143 | 0% | no |
| t07-rgb-shift | one-night | 2.0% | 0.26 | 17 ms | 75% | 0.13 | 0.0020 | 0% | no |
| t08-block-glitch | one-night | 5.8% | 0.22 | 67 ms | 75% | 0.24 | 0.0011 | 0% | no |
| t09-vhs | one-night | 7.6% | 0.60 | 17 ms | 100% | 0.36 | 0.0180 | 0% | no |
| t10-ghost | one-night | 16.3% | 0.34 | 0 ms | 75% | -0.13 | 0.0025 | 0% | no |

### Agudos

| Escena | Pista | Controlado | Real | Lag | Coverage | High corr | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| b01-noise | one-night | 6.6% | 0.30 | 367 ms | 100% | 0.35 | 0.0005 | 0% | no |
| b02-osc | one-night | 6.8% | 0.28 | 0 ms | 100% | 0.37 | 0.0009 | 0% | no |
| b03-gradient | one-night | 4.9% | 0.41 | 500 ms | 50% | 0.78 | 0.0006 | 0% | no |
| b04-shape | one-night | 18.8% | 0.26 | 50 ms | 100% | 0.23 | 0.0004 | 0% | no |
| b05-voronoi | one-night | 6.2% | 0.32 | 500 ms | 100% | 0.10 | 0.0002 | 0% | no |
| r01-pulse | one-night | 35.4% | 0.56 | 50 ms | 75% | 0.13 | 0.0000 | 0% | no |
| r02-bars | one-night | 2.0% | 0.39 | 50 ms | 100% | 0.21 | 0.0007 | 0% | no |
| r03-rings | one-night | 4.4% | 0.13 | 0 ms | 100% | 0.38 | 0.0000 | 2% | no |
| r04-spectrum | one-night | 3.7% | 0.44 | 50 ms | 75% | 0.37 | 0.0007 | 0% | no |
| r05-soft-pulse | one-night | 4.9% | 0.38 | 67 ms | 75% | 0.65 | 0.0002 | 0% | no |
| r06-frequency-palette | one-night | 10.6% | 0.36 | 500 ms | 75% | 0.61 | 0.0003 | 0% | no |
| r07-soft-rings | one-night | 1.1% | 0.18 | 83 ms | 100% | 0.28 | 0.0001 | 0% | no |
| esfera | one-night | 11.4% | 0.24 | 0 ms | 100% | 0.48 | 0.0533 | 0% | no |
| esfera-ameba | one-night | 5.3% | 0.33 | 0 ms | 75% | 0.40 | 0.0042 | 0% | no |
| zozobra | one-night | 15.0% | 0.45 | 467 ms | 75% | 0.20 | 0.0009 | 0% | no |
| sinestesia | one-night | 5.5% | 0.45 | 0 ms | 100% | 0.04 | 0.0015 | 2% | no |
| albedo | one-night | 2.3% | 0.34 | 500 ms | 100% | 0.13 | 0.0005 | 0% | no |
| sosiego | one-night | 11.8% | 0.19 | 50 ms | 100% | 0.24 | 0.0044 | 0% | no |
| anhedonia | one-night | 14.6% | 0.82 | 67 ms | 75% | -0.05 | 0.0022 | 0% | no |
| anhelo | one-night | 3.4% | 0.50 | 100 ms | 100% | -0.01 | 0.0014 | 0% | no |
| saudade | one-night | 13.9% | 0.73 | 83 ms | 75% | 0.38 | 0.1293 | 0% | no |
| quiasmo | one-night | 10.9% | 0.00 | 350 ms | 50% | 0.57 | 0.0118 | 0% | no |
| epitafio | one-night | 5.2% | 0.42 | 117 ms | 100% | 0.28 | 0.0051 | 0% | no |
| reducto | one-night | 7.4% | 0.32 | 0 ms | 75% | 0.21 | 0.0167 | 0% | no |
| anastrofe | one-night | 7.3% | 0.03 | 0 ms | 75% | 0.32 | 0.0055 | 0% | no |
| patxi | one-night | 5.4% | 0.04 | 0 ms | 100% | 0.23 | 0.0010 | 0% | no |
| nebulosa-i | one-night | 17.6% | 0.46 | 500 ms | 75% | 0.68 | 0.0173 | 0% | no |
| nebulosa-ii | one-night | 5.7% | 0.47 | 100 ms | 100% | 0.32 | 0.0008 | 0% | no |
| nebulosa-iii | one-night | 3.5% | 0.74 | 33 ms | 75% | 0.13 | 0.0030 | 0% | no |
| hilos-de-seda | one-night | 3.5% | 0.36 | 50 ms | 100% | -0.08 | 0.0016 | 0% | no |
| vortice | one-night | 2.7% | 0.52 | 83 ms | 100% | 0.33 | 0.0012 | 0% | no |
| aurora | one-night | 13.1% | 0.60 | 100 ms | 100% | 0.01 | 0.0049 | 0% | no |
| vortice-de-sueno | one-night | 6.7% | 0.48 | 500 ms | 50% | 0.79 | 0.0031 | 0% | no |
| celulas-de-agua | one-night | 8.1% | 0.23 | 0 ms | 100% | 0.27 | 0.0007 | 0% | no |
| luz-polarizada | one-night | 5.0% | 0.43 | 17 ms | 75% | -0.02 | 0.0016 | 0% | no |
| eye-in-the-sky | one-night | 6.6% | 0.23 | 0 ms | 100% | 0.47 | 0.0011 | 0% | no |
| ee-1 | one-night | 5.9% | 0.03 | 500 ms | 25% | 0.68 | 0.0048 | 0% | no |
| onda-expansiva | one-night | 3.3% | 0.65 | 67 ms | 75% | -0.21 | 0.0215 | 0% | no |
| motivo-demoniaco | one-night | 19.1% | 0.08 | 117 ms | 75% | 0.36 | 0.0151 | 0% | no |
| noesis | one-night | 50.6% | 0.55 | 133 ms | 75% | 0.01 | 0.0002 | 0% | no |
| c02-chroma | one-night | 9.9% | 0.50 | 467 ms | 25% | 0.18 | 0.0003 | 0% | no |
| c03-tempo | one-night | 31.5% | 0.70 | 50 ms | 75% | 0.07 | 0.0003 | 0% | no |
| c04-synesthesia | one-night | 6.3% | 0.48 | 217 ms | 100% | 0.40 | 0.0003 | 0% | no |
| c05-spectrum-orbit | one-night | 6.0% | 0.33 | 67 ms | 75% | 0.64 | 0.0010 | 0% | no |
| c06-soft-bloom | one-night | 4.5% | 0.42 | 50 ms | 100% | 0.17 | 0.0002 | 0% | no |
| sh01-plasma | one-night | 5.2% | 0.31 | 33 ms | 100% | 0.03 | 0.0070 | 0% | no |
| sh02-tunnel | one-night | 23.7% | 0.45 | 83 ms | 100% | 0.16 | 0.0088 | 0% | no |
| sh03-julia | one-night | 9.4% | 0.35 | 100 ms | 100% | 0.08 | 0.0013 | 0% | no |
| sh04-metaballs | one-night | 4.3% | 0.82 | 33 ms | 75% | 0.15 | 0.0034 | 0% | no |
| sh05-fbm | one-night | 17.2% | 0.36 | 500 ms | 75% | 0.64 | 0.0033 | 0% | no |
| sh06-halftone | one-night | 6.4% | 0.58 | 0 ms | 100% | 0.14 | 0.0117 | 0% | no |
| sh07-mandelbrot | one-night | 4.3% | 0.42 | 50 ms | 100% | 0.19 | 0.0042 | 0% | no |
| sh08-raymarch | one-night | 2.7% | 0.44 | 50 ms | 100% | 0.36 | 0.0031 | 0% | no |
| sh09-kaleido | one-night | 8.3% | 0.44 | 50 ms | 100% | 0.46 | 0.0038 | 0% | no |
| sh10-voronoi | one-night | 10.2% | 0.51 | 83 ms | 100% | 0.34 | 0.0121 | 0% | no |
| g01-hex-grid | one-night | 12.9% | 0.27 | 267 ms | 100% | 0.20 | 0.0011 | 0% | no |
| g02-moire | one-night | 14.3% | 0.52 | 67 ms | 100% | 0.08 | 0.0099 | 0% | no |
| g03-starfield | one-night | 2.5% | 0.49 | 500 ms | 50% | 0.75 | 0.0003 | 0% | no |
| g04-tesseract | one-night | 18.5% | 0.20 | 33 ms | 100% | 0.09 | 0.0020 | 0% | no |
| g05-lattice | one-night | 13.2% | 0.41 | 67 ms | 100% | 0.63 | 0.0083 | 0% | no |
| g06-spiral | one-night | 12.0% | 0.25 | 333 ms | 75% | 0.38 | 0.0034 | 0% | no |
| g07-concentric | one-night | 15.3% | 0.34 | 150 ms | 100% | 0.19 | 0.0000 | 0% | no |
| g08-checker | one-night | 22.7% | 0.45 | 33 ms | 100% | 0.08 | 0.0178 | 0% | no |
| g09-triangles | one-night | 20.8% | 0.62 | 183 ms | 100% | 0.33 | 0.0023 | 0% | no |
| g10-wireframe | one-night | 1.4% | 0.22 | 500 ms | 100% | 0.47 | 0.0012 | 0% | no |
| t01-cells | one-night | 5.8% | 0.43 | 83 ms | 100% | 0.28 | 0.0006 | 0% | no |
| t02-coral | one-night | 8.3% | 0.55 | 67 ms | 100% | 0.34 | 0.0019 | 0% | no |
| t03-veins | one-night | 4.9% | 0.43 | 83 ms | 100% | 0.71 | 0.0007 | 0% | no |
| t04-moss | one-night | 8.3% | 0.44 | 500 ms | 75% | 0.69 | 0.0012 | 0% | no |
| t05-fluid | one-night | 8.4% | 0.47 | 83 ms | 75% | 0.58 | 0.0025 | 0% | no |
| t06-scanlines | one-night | 3.9% | 0.36 | 500 ms | 50% | 0.63 | 0.0142 | 0% | no |
| t07-rgb-shift | one-night | 1.8% | 0.37 | 17 ms | 100% | 0.41 | 0.0021 | 0% | no |
| t08-block-glitch | one-night | 4.6% | 0.34 | 67 ms | 100% | -0.05 | 0.0009 | 0% | no |
| t09-vhs | one-night | 5.6% | 0.44 | 500 ms | 50% | 0.77 | 0.0141 | 0% | no |
| t10-ghost | one-night | 13.3% | 0.30 | 467 ms | 75% | 0.52 | 0.0023 | 0% | no |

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

