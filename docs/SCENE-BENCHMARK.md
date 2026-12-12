# Scene ↔ audio sync benchmark

Generado: 2026-12-12T12:46:11.418Z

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
| Graves mejora la respuesta controlada al bajo | 0.0703 vs 0.0670 | PASS |
| Agudos mejora la respuesta a agudos | 0.33 vs 0.21 | PASS |
| Jitter estático bajo (< 0.02) | 0.0062 | PASS |
| Latencia mediana < 150 ms | 83 ms | PASS |
| Motor sigue la envolvente de bajo (r ≥ 0.75) | 0.841 | PASS |

## Resumen por preset

| Preset | Controlado positivo | Real positivo | Bass corr real | Bass coverage | High step | High corr | Jitter estático | Fades | Latencia mediana | Motor (env.) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Equilibrado | 97.3% | 93.3% | 0.40 | 89.3% | 0.0626 | 0.21 | 0.0063 | 0 | 83 ms | 0.812 |
| Graves | 94.7% | 88.0% | 0.38 | 88.3% | 0.0682 | 0.31 | 0.0063 | 0 | 67 ms | 0.864 |
| Agudos | 96.0% | 96.0% | 0.41 | 83.3% | 0.0543 | 0.33 | 0.0061 | 0 | 67 ms | 0.847 |

## Antes / después (escenas medidas en ambos backtests)

El “antes” usa la métrica antigua (correlación solo con envolvente y jitter sin normalizar). El “después” usa la correlación con envolvente+onsets y la prueba controlada.

| Escena | Preset | Bass antes | Bass después | Jitter antes | Jitter después (estático) | Lag después |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| b03-gradient | Equilibrado | 0.24 | 0.48 | 0.020 | 0.001 | 33 ms |
| b03-gradient | Graves | -0.01 | 0.21 | 0.027 | 0.000 | 67 ms |
| r01-pulse | Equilibrado | 0.28 | 0.47 | 1.248 | 0.000 | 67 ms |
| r01-pulse | Graves | 0.39 | 0.38 | 1.465 | 0.000 | 67 ms |
| esfera | Equilibrado | 0.13 | 0.19 | 0.428 | 0.048 | 450 ms |
| esfera | Graves | 0.00 | 0.06 | 0.249 | 0.048 | 267 ms |
| sinestesia | Equilibrado | 0.35 | 0.42 | 0.542 | 0.003 | 0 ms |
| sinestesia | Graves | 0.23 | 0.28 | 0.611 | 0.002 | 33 ms |
| saudade | Equilibrado | 0.38 | 0.57 | 0.053 | 0.123 | 183 ms |
| saudade | Graves | 0.16 | 0.57 | 0.066 | 0.130 | 67 ms |
| noesis | Equilibrado | 0.51 | 0.36 | 0.312 | 0.000 | 83 ms |
| noesis | Graves | 0.50 | 0.40 | 0.475 | 0.000 | 83 ms |
| c03-tempo | Equilibrado | 0.30 | 0.48 | 2.585 | 0.000 | 83 ms |
| c03-tempo | Graves | 0.27 | 0.52 | 4.238 | 0.000 | 83 ms |
| c06-soft-bloom | Equilibrado | 0.02 | 0.30 | 0.261 | 0.000 | 0 ms |
| c06-soft-bloom | Graves | 0.16 | 0.44 | 0.239 | 0.000 | 0 ms |

## Peores escenas (respuesta controlada media)

| Escena | Carpeta | Controlado | Real | Coverage | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Sosiego (sosiego) | songs | 0.4% | 0.20 | 33% | 0.0003 | 0% | no |
| Nebulosa III (nebulosa-iii) | basics | 0.7% | 0.68 | 92% | 0.0024 | 0% | no |
| Zozobra (zozobra) | spheres | 1.1% | 0.44 | 92% | 0.0011 | 0% | no |
| Malla de alambre (g10-wireframe) | geometry | 1.2% | 0.52 | 75% | 0.0020 | 67% | no |
| Estela fantasma (t10-ghost) | textures | 1.4% | 0.41 | 75% | 0.0011 | 0% | no |
| Reducto (reducto) | songs | 1.4% | 0.46 | 75% | 0.0086 | 0% | no |
| Quiasmo (quiasmo) | songs | 1.6% | 0.19 | 58% | 0.0052 | 30% | no |
| Anillos suaves (r07-soft-rings) | rhythm | 1.6% | 0.36 | 92% | 0.0001 | 100% | no |
| Croma (c02-chroma) | complete | 1.7% | 0.28 | 100% | 0.0002 | 0% | no |
| Sinestesia viva (c04-synesthesia) | complete | 1.8% | 0.29 | 75% | 0.0002 | 0% | no |

## Mejores escenas

| Escena | Carpeta | Controlado | Real | Coverage |
| --- | --- | ---: | ---: | ---: |
| Noesis (CQT + wavelet) (noesis) | complete | 58.7% | 0.49 | 92% |
| Pulso (r01-pulse) | rhythm | 35.4% | 0.57 | 92% |
| Tempo (c03-tempo) | complete | 28.9% | 0.50 | 75% |
| Anhelo (anhelo) | songs | 25.6% | 0.48 | 83% |
| Tablero (g08-checker) | geometry | 24.7% | 0.38 | 100% |
| Túnel GLSL (sh02-tunnel) | shaders | 24.1% | 0.48 | 100% |
| Triángulos (g09-triangles) | geometry | 21.1% | 0.19 | 92% |
| Esfera (esfera) | spheres | 20.1% | 0.30 | 83% |
| Nebulosa I (nebulosa-i) | basics | 18.5% | 0.49 | 83% |
| Forma (b04-shape) | basics | 17.7% | 0.25 | 100% |

## Detalle por escena y preset

### Equilibrado

| Escena | Pista | Controlado | Real | Lag | Coverage | High corr | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| b01-noise | one-night | 8.2% | 0.24 | 50 ms | 75% | 0.22 | 0.0004 | 0% | no |
| b02-osc | one-night | 5.6% | 0.37 | 367 ms | 100% | 0.33 | 0.0009 | 0% | no |
| b03-gradient | one-night | 4.0% | 0.48 | 33 ms | 50% | -0.02 | 0.0009 | 0% | no |
| b04-shape | one-night | 16.5% | 0.24 | 17 ms | 100% | 0.17 | 0.0004 | 0% | no |
| b05-voronoi | one-night | 6.7% | 0.34 | 100 ms | 100% | 0.07 | 0.0002 | 0% | no |
| r01-pulse | one-night | 35.4% | 0.63 | 67 ms | 100% | 0.12 | 0.0000 | 0% | no |
| r02-bars | one-night | 3.3% | 0.44 | 100 ms | 100% | 0.03 | 0.0007 | 0% | no |
| r03-rings | one-night | 6.8% | 0.21 | 167 ms | 100% | 0.18 | 0.0000 | 13% | no |
| r04-spectrum | one-night | 2.8% | 0.49 | 83 ms | 100% | 0.02 | 0.0006 | 0% | no |
| r05-soft-pulse | one-night | 4.2% | 0.40 | 83 ms | 100% | 0.24 | 0.0002 | 0% | no |
| r06-frequency-palette | one-night | 12.1% | 0.54 | 83 ms | 100% | 0.37 | 0.0003 | 0% | no |
| r07-soft-rings | one-night | 1.7% | 0.24 | 0 ms | 100% | 0.17 | 0.0001 | 100% | no |
| esfera | one-night | 26.7% | 0.31 | 450 ms | 75% | 0.25 | 0.0483 | 0% | no |
| esfera-ameba | one-night | 4.9% | 0.07 | 183 ms | 25% | 0.47 | 0.0113 | 0% | no |
| zozobra | one-night | 1.3% | 0.37 | 500 ms | 100% | 0.35 | 0.0018 | 0% | no |
| sinestesia | one-night | 10.6% | 0.42 | 0 ms | 75% | 0.09 | 0.0027 | 0% | no |
| albedo | one-night | 2.4% | 0.23 | 233 ms | 100% | 0.25 | 0.0005 | 0% | no |
| sosiego | one-night | 0.4% | 0.14 | 200 ms | 25% | 0.48 | 0.0000 | 0% | no |
| anhedonia | one-night | 15.7% | 0.52 | 100 ms | 100% | 0.20 | 0.0016 | 0% | no |
| anhelo | one-night | 22.2% | 0.40 | 117 ms | 100% | 0.05 | 0.0028 | 0% | no |
| saudade | one-night | 13.6% | 0.57 | 183 ms | 100% | -0.20 | 0.1228 | 0% | no |
| quiasmo | one-night | 1.7% | 0.63 | 500 ms | 50% | 0.41 | 0.0043 | 90% | no |
| epitafio | one-night | 5.6% | 0.70 | 150 ms | 100% | -0.18 | 0.0039 | 0% | no |
| reducto | one-night | 1.1% | 0.46 | 450 ms | 100% | 0.39 | 0.0072 | 0% | no |
| anastrofe | one-night | 3.4% | 0.47 | 0 ms | 100% | -0.07 | 0.0088 | 0% | no |
| patxi | one-night | 2.8% | -0.03 | 500 ms | 25% | 0.88 | 0.0000 | 0% | no |
| nebulosa-i | one-night | 15.3% | 0.50 | 117 ms | 100% | 0.31 | 0.0163 | 0% | no |
| nebulosa-ii | one-night | 10.1% | 0.48 | 117 ms | 75% | 0.07 | 0.0011 | 0% | no |
| nebulosa-iii | one-night | 0.5% | 0.62 | 17 ms | 100% | 0.24 | 0.0023 | 0% | no |
| hilos-de-seda | one-night | 4.1% | 0.48 | 100 ms | 75% | 0.26 | 0.0048 | 0% | no |
| vortice | one-night | 1.6% | 0.44 | 367 ms | 100% | 0.41 | 0.0019 | 0% | no |
| aurora | one-night | 1.1% | 0.69 | 117 ms | 100% | 0.19 | 0.0036 | 0% | no |
| vortice-de-sueno | one-night | 4.6% | 0.31 | 450 ms | 100% | 0.58 | 0.0020 | 0% | no |
| celulas-de-agua | one-night | 7.4% | 0.43 | 33 ms | 100% | -0.03 | 0.0007 | 0% | no |
| luz-polarizada | one-night | 3.6% | 0.35 | 83 ms | 75% | 0.26 | 0.0018 | 0% | no |
| eye-in-the-sky | one-night | 6.4% | 0.26 | 50 ms | 100% | 0.18 | 0.0010 | 0% | no |
| ee-1 | one-night | 9.2% | 0.76 | 500 ms | 50% | 0.12 | 0.0149 | 0% | no |
| onda-expansiva | one-night | 7.0% | 0.49 | 0 ms | 75% | -0.16 | 0.0426 | 0% | no |
| motivo-demoniaco | one-night | 6.3% | 0.44 | 117 ms | 100% | 0.32 | 0.0024 | 0% | no |
| noesis | one-night | 64.5% | 0.48 | 83 ms | 100% | 0.17 | 0.0001 | 0% | no |
| c02-chroma | one-night | 1.8% | 0.17 | 83 ms | 100% | 0.32 | 0.0003 | 0% | no |
| c03-tempo | one-night | 32.4% | 0.51 | 83 ms | 75% | 0.11 | 0.0003 | 0% | no |
| c04-synesthesia | one-night | 1.8% | -0.01 | 0 ms | 75% | 0.32 | 0.0002 | 0% | no |
| c05-spectrum-orbit | one-night | 6.0% | 0.44 | 100 ms | 100% | 0.14 | 0.0009 | 0% | no |
| c06-soft-bloom | one-night | 5.4% | 0.30 | 0 ms | 100% | 0.15 | 0.0001 | 0% | no |
| sh01-plasma | one-night | 5.0% | 0.29 | 0 ms | 100% | 0.36 | 0.0072 | 0% | no |
| sh02-tunnel | one-night | 24.0% | 0.50 | 83 ms | 100% | 0.12 | 0.0071 | 0% | no |
| sh03-julia | one-night | 9.6% | 0.45 | 83 ms | 100% | 0.08 | 0.0005 | 0% | no |
| sh04-metaballs | one-night | 2.0% | 0.56 | 50 ms | 100% | 0.44 | 0.0023 | 0% | no |
| sh05-fbm | one-night | 14.7% | 0.40 | 50 ms | 75% | 0.10 | 0.0039 | 0% | no |
| sh06-halftone | one-night | 7.3% | 0.46 | 483 ms | 100% | 0.16 | 0.0118 | 0% | no |
| sh07-mandelbrot | one-night | 4.6% | 0.39 | 0 ms | 100% | -0.06 | 0.0027 | 0% | no |
| sh08-raymarch | one-night | 2.7% | 0.60 | 0 ms | 100% | 0.13 | 0.0031 | 0% | no |
| sh09-kaleido | one-night | 6.5% | 0.27 | 100 ms | 75% | 0.30 | 0.0056 | 0% | no |
| sh10-voronoi | one-night | 10.3% | 0.15 | 100 ms | 100% | 0.33 | 0.0181 | 0% | no |
| g01-hex-grid | one-night | 13.3% | 0.20 | 0 ms | 100% | 0.23 | 0.0019 | 0% | no |
| g02-moire | one-night | 14.6% | 0.64 | 117 ms | 100% | 0.33 | 0.0136 | 0% | no |
| g03-starfield | one-night | 2.5% | 0.20 | 50 ms | 100% | 0.59 | 0.0004 | 0% | no |
| g04-tesseract | one-night | 17.3% | 0.25 | 0 ms | 100% | 0.03 | 0.0022 | 0% | no |
| g05-lattice | one-night | 13.2% | 0.46 | 50 ms | 100% | 0.33 | 0.0092 | 0% | no |
| g06-spiral | one-night | 8.4% | 0.22 | 500 ms | 75% | 0.65 | 0.0053 | 0% | no |
| g07-concentric | one-night | 14.5% | 0.53 | 100 ms | 75% | -0.01 | 0.0000 | 0% | no |
| g08-checker | one-night | 19.9% | 0.26 | 50 ms | 100% | 0.07 | 0.0141 | 0% | no |
| g09-triangles | one-night | 20.7% | 0.12 | 417 ms | 100% | 0.19 | 0.0024 | 0% | no |
| g10-wireframe | one-night | 1.0% | 0.70 | 50 ms | 75% | 0.42 | 0.0022 | 100% | no |
| t01-cells | one-night | 5.6% | 0.37 | 100 ms | 75% | -0.08 | 0.0006 | 0% | no |
| t02-coral | one-night | 8.0% | 0.43 | 117 ms | 100% | 0.17 | 0.0018 | 0% | no |
| t03-veins | one-night | 4.9% | 0.45 | 117 ms | 100% | 0.28 | 0.0006 | 0% | no |
| t04-moss | one-night | 8.5% | 0.35 | 100 ms | 100% | 0.34 | 0.0013 | 0% | no |
| t05-fluid | one-night | 8.3% | 0.51 | 50 ms | 100% | 0.14 | 0.0022 | 0% | no |
| t06-scanlines | one-night | 3.9% | 0.35 | 483 ms | 100% | 0.37 | 0.0135 | 0% | no |
| t07-rgb-shift | one-night | 2.0% | 0.27 | 0 ms | 75% | 0.27 | 0.0019 | 0% | no |
| t08-block-glitch | one-night | 5.9% | 0.42 | 33 ms | 100% | 0.08 | 0.0012 | 0% | no |
| t09-vhs | one-night | 7.7% | 0.60 | 67 ms | 100% | 0.31 | 0.0197 | 0% | no |
| t10-ghost | one-night | 1.0% | 0.84 | 67 ms | 75% | 0.13 | 0.0013 | 0% | no |

### Graves

| Escena | Pista | Controlado | Real | Lag | Coverage | High corr | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| b01-noise | one-night | 8.2% | 0.26 | 0 ms | 100% | 0.30 | 0.0004 | 0% | no |
| b02-osc | one-night | 5.0% | 0.13 | 50 ms | 100% | 0.19 | 0.0009 | 0% | no |
| b03-gradient | one-night | 4.7% | 0.32 | 67 ms | 75% | 0.54 | 0.0004 | 0% | no |
| b04-shape | one-night | 17.9% | 0.33 | 50 ms | 100% | 0.15 | 0.0004 | 0% | no |
| b05-voronoi | one-night | 6.5% | 0.19 | 33 ms | 100% | 0.14 | 0.0002 | 0% | no |
| r01-pulse | one-night | 35.4% | 0.54 | 67 ms | 100% | 0.30 | 0.0000 | 0% | no |
| r02-bars | one-night | 3.5% | 0.42 | 100 ms | 75% | 0.15 | 0.0009 | 0% | no |
| r03-rings | one-night | 6.8% | 0.21 | 83 ms | 100% | 0.19 | 0.0000 | 9% | no |
| r04-spectrum | one-night | 3.5% | 0.43 | 83 ms | 75% | 0.01 | 0.0007 | 0% | no |
| r05-soft-pulse | one-night | 4.5% | 0.35 | 67 ms | 75% | 0.47 | 0.0002 | 0% | no |
| r06-frequency-palette | one-night | 16.6% | 0.46 | 50 ms | 100% | 0.40 | 0.0003 | 0% | no |
| r07-soft-rings | one-night | 1.4% | 0.51 | 17 ms | 100% | 0.33 | 0.0001 | 100% | no |
| esfera | one-night | 19.5% | 0.24 | 267 ms | 75% | 0.42 | 0.0479 | 0% | no |
| esfera-ameba | one-night | 12.5% | -0.27 | 17 ms | 25% | 0.73 | 0.0142 | 0% | no |
| zozobra | one-night | 0.9% | 0.13 | 0 ms | 100% | 0.36 | 0.0008 | 0% | no |
| sinestesia | one-night | 8.1% | 0.28 | 33 ms | 100% | 0.20 | 0.0020 | 6% | no |
| albedo | one-night | 2.4% | 0.35 | 500 ms | 50% | 0.40 | 0.0006 | 0% | no |
| sosiego | one-night | 0.4% | 0.51 | 50 ms | 0% | 0.00 | 0.0000 | 0% | no |
| anhedonia | one-night | 14.7% | 0.66 | 83 ms | 100% | 0.36 | 0.0020 | 0% | no |
| anhelo | one-night | 51.1% | 0.49 | 100 ms | 75% | -0.01 | 0.0045 | 0% | no |
| saudade | one-night | 14.6% | 0.57 | 67 ms | 50% | 0.59 | 0.1300 | 0% | no |
| quiasmo | one-night | 1.6% | -0.02 | 0 ms | 75% | 0.66 | 0.0050 | 0% | no |
| epitafio | one-night | 5.9% | 0.48 | 500 ms | 50% | 0.64 | 0.0041 | 0% | no |
| reducto | one-night | 0.5% | 0.17 | 0 ms | 75% | 0.25 | 0.0045 | 0% | no |
| anastrofe | one-night | 4.1% | 0.02 | 317 ms | 25% | 0.53 | 0.0043 | 0% | no |
| patxi | one-night | 4.7% | 0.39 | 283 ms | 100% | 0.27 | 0.0000 | 0% | no |
| nebulosa-i | one-night | 23.8% | 0.61 | 33 ms | 75% | 0.50 | 0.0193 | 0% | no |
| nebulosa-ii | one-night | 5.6% | 0.66 | 100 ms | 100% | 0.26 | 0.0012 | 0% | no |
| nebulosa-iii | one-night | 0.9% | 0.61 | 83 ms | 100% | 0.33 | 0.0027 | 0% | no |
| hilos-de-seda | one-night | 7.4% | 0.49 | 83 ms | 75% | 0.36 | 0.0035 | 0% | no |
| vortice | one-night | 2.5% | 0.35 | 0 ms | 100% | 0.35 | 0.0025 | 0% | no |
| aurora | one-night | 2.2% | 0.49 | 117 ms | 100% | 0.39 | 0.0037 | 0% | no |
| vortice-de-sueno | one-night | 6.0% | 0.42 | 67 ms | 100% | 0.53 | 0.0032 | 0% | no |
| celulas-de-agua | one-night | 8.3% | 0.26 | 500 ms | 75% | 0.40 | 0.0007 | 0% | no |
| luz-polarizada | one-night | 5.4% | 0.54 | 100 ms | 100% | 0.12 | 0.0020 | 0% | no |
| eye-in-the-sky | one-night | 6.3% | 0.19 | 0 ms | 100% | 0.33 | 0.0010 | 0% | no |
| ee-1 | one-night | 4.9% | 0.79 | 400 ms | 50% | 0.14 | 0.0131 | 56% | no |
| onda-expansiva | one-night | 6.3% | 0.66 | 67 ms | 100% | 0.21 | 0.0405 | 0% | no |
| motivo-demoniaco | one-night | 6.0% | 0.13 | 100 ms | 75% | 0.35 | 0.0016 | 0% | no |
| noesis | one-night | 58.3% | 0.54 | 83 ms | 100% | 0.20 | 0.0001 | 0% | no |
| c02-chroma | one-night | 1.7% | 0.41 | 50 ms | 100% | 0.25 | 0.0002 | 0% | no |
| c03-tempo | one-night | 23.5% | 0.56 | 83 ms | 75% | -0.03 | 0.0002 | 35% | no |
| c04-synesthesia | one-night | 1.9% | 0.57 | 83 ms | 100% | 0.10 | 0.0002 | 0% | no |
| c05-spectrum-orbit | one-night | 6.2% | 0.41 | 67 ms | 100% | 0.16 | 0.0009 | 0% | no |
| c06-soft-bloom | one-night | 5.1% | 0.44 | 0 ms | 100% | 0.25 | 0.0002 | 0% | no |
| sh01-plasma | one-night | 5.4% | 0.55 | 0 ms | 100% | 0.16 | 0.0071 | 0% | no |
| sh02-tunnel | one-night | 24.0% | 0.46 | 67 ms | 100% | 0.36 | 0.0071 | 0% | no |
| sh03-julia | one-night | 7.6% | 0.49 | 67 ms | 100% | 0.26 | 0.0009 | 0% | no |
| sh04-metaballs | one-night | 5.7% | 0.56 | 100 ms | 100% | 0.38 | 0.0031 | 0% | no |
| sh05-fbm | one-night | 15.6% | 0.44 | 0 ms | 100% | 0.25 | 0.0032 | 0% | no |
| sh06-halftone | one-night | 5.3% | 0.24 | 467 ms | 100% | 0.25 | 0.0062 | 0% | no |
| sh07-mandelbrot | one-night | 3.5% | 0.63 | 100 ms | 100% | 0.23 | 0.0035 | 0% | no |
| sh08-raymarch | one-night | 2.3% | 0.14 | 50 ms | 75% | 0.48 | 0.0027 | 0% | no |
| sh09-kaleido | one-night | 8.3% | 0.48 | 83 ms | 100% | 0.12 | 0.0048 | 0% | no |
| sh10-voronoi | one-night | 9.6% | 0.36 | 0 ms | 75% | 0.33 | 0.0163 | 0% | no |
| g01-hex-grid | one-night | 13.7% | 0.25 | 317 ms | 100% | 0.17 | 0.0016 | 0% | no |
| g02-moire | one-night | 14.2% | 0.39 | 17 ms | 100% | 0.04 | 0.0120 | 0% | no |
| g03-starfield | one-night | 2.4% | 0.30 | 500 ms | 100% | 0.68 | 0.0005 | 0% | no |
| g04-tesseract | one-night | 16.5% | 0.03 | 500 ms | 100% | 0.23 | 0.0018 | 0% | no |
| g05-lattice | one-night | 13.0% | 0.43 | 33 ms | 100% | 0.58 | 0.0132 | 0% | no |
| g06-spiral | one-night | 10.6% | 0.29 | 117 ms | 100% | 0.16 | 0.0052 | 0% | no |
| g07-concentric | one-night | 15.1% | 0.18 | 467 ms | 100% | 0.27 | 0.0000 | 0% | no |
| g08-checker | one-night | 26.4% | 0.35 | 50 ms | 100% | 0.25 | 0.0162 | 0% | no |
| g09-triangles | one-night | 21.0% | 0.13 | 0 ms | 100% | 0.11 | 0.0026 | 0% | no |
| g10-wireframe | one-night | 1.3% | 0.42 | 50 ms | 100% | 0.38 | 0.0020 | 0% | no |
| t01-cells | one-night | 5.5% | 0.51 | 83 ms | 100% | 0.30 | 0.0006 | 0% | no |
| t02-coral | one-night | 7.8% | 0.61 | 100 ms | 100% | 0.34 | 0.0026 | 0% | no |
| t03-veins | one-night | 4.9% | 0.44 | 100 ms | 100% | 0.51 | 0.0007 | 0% | no |
| t04-moss | one-night | 8.4% | 0.43 | 0 ms | 100% | 0.27 | 0.0011 | 0% | no |
| t05-fluid | one-night | 8.3% | 0.45 | 67 ms | 100% | 0.36 | 0.0024 | 0% | no |
| t06-scanlines | one-night | 4.6% | 0.31 | 500 ms | 75% | 0.68 | 0.0132 | 0% | no |
| t07-rgb-shift | one-night | 1.8% | 0.43 | 67 ms | 100% | 0.19 | 0.0021 | 0% | no |
| t08-block-glitch | one-night | 4.5% | 0.24 | 100 ms | 100% | 0.12 | 0.0010 | 0% | no |
| t09-vhs | one-night | 5.2% | 0.22 | 83 ms | 100% | 0.55 | 0.0145 | 0% | no |
| t10-ghost | one-night | 2.5% | 0.15 | 67 ms | 75% | 0.45 | 0.0010 | 0% | no |

### Agudos

| Escena | Pista | Controlado | Real | Lag | Coverage | High corr | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| b01-noise | one-night | 7.3% | 0.16 | 483 ms | 100% | 0.33 | 0.0005 | 0% | no |
| b02-osc | one-night | 6.7% | 0.20 | 67 ms | 100% | 0.11 | 0.0009 | 0% | no |
| b03-gradient | one-night | 4.9% | 0.39 | 500 ms | 50% | 0.68 | 0.0004 | 0% | no |
| b04-shape | one-night | 18.7% | 0.18 | 0 ms | 100% | 0.10 | 0.0004 | 0% | no |
| b05-voronoi | one-night | 6.2% | 0.30 | 17 ms | 100% | 0.29 | 0.0002 | 0% | no |
| r01-pulse | one-night | 35.4% | 0.52 | 67 ms | 75% | 0.21 | 0.0000 | 0% | no |
| r02-bars | one-night | 2.1% | 0.30 | 17 ms | 75% | 0.28 | 0.0006 | 0% | no |
| r03-rings | one-night | 6.8% | 0.35 | 17 ms | 100% | 0.34 | 0.0000 | 9% | no |
| r04-spectrum | one-night | 3.7% | 0.49 | 50 ms | 75% | 0.60 | 0.0007 | 0% | no |
| r05-soft-pulse | one-night | 4.9% | 0.38 | 50 ms | 75% | 0.59 | 0.0002 | 0% | no |
| r06-frequency-palette | one-night | 10.6% | 0.38 | 500 ms | 75% | 0.61 | 0.0003 | 0% | no |
| r07-soft-rings | one-night | 1.7% | 0.34 | 467 ms | 75% | 0.45 | 0.0000 | 100% | no |
| esfera | one-night | 13.9% | 0.34 | 50 ms | 100% | 0.50 | 0.0480 | 0% | no |
| esfera-ameba | one-night | 5.2% | 0.63 | 450 ms | 50% | 0.51 | 0.0040 | 0% | no |
| zozobra | one-night | 1.2% | 0.81 | 200 ms | 75% | -0.03 | 0.0008 | 0% | no |
| sinestesia | one-night | 6.2% | 0.21 | 383 ms | 100% | 0.28 | 0.0015 | 0% | no |
| albedo | one-night | 2.3% | 0.09 | 217 ms | 75% | 0.10 | 0.0005 | 0% | no |
| sosiego | one-night | 0.4% | -0.05 | 50 ms | 75% | 0.44 | 0.0007 | 0% | no |
| anhedonia | one-night | 15.2% | 0.80 | 33 ms | 75% | 0.05 | 0.0021 | 0% | no |
| anhelo | one-night | 3.4% | 0.55 | 100 ms | 75% | 0.08 | 0.0015 | 0% | no |
| saudade | one-night | 14.8% | 0.42 | 33 ms | 75% | 0.47 | 0.1270 | 0% | no |
| quiasmo | one-night | 1.5% | -0.03 | 0 ms | 50% | 0.58 | 0.0063 | 0% | no |
| epitafio | one-night | 5.6% | 0.32 | 83 ms | 100% | 0.25 | 0.0042 | 0% | no |
| reducto | one-night | 2.5% | 0.74 | 417 ms | 50% | 0.07 | 0.0141 | 0% | no |
| anastrofe | one-night | 5.2% | 0.31 | 217 ms | 75% | 0.19 | 0.0032 | 0% | no |
| patxi | one-night | 4.7% | 0.29 | 67 ms | 100% | 0.23 | 0.0009 | 0% | no |
| nebulosa-i | one-night | 16.2% | 0.35 | 50 ms | 75% | 0.55 | 0.0127 | 0% | no |
| nebulosa-ii | one-night | 4.6% | 0.38 | 100 ms | 100% | 0.32 | 0.0004 | 0% | no |
| nebulosa-iii | one-night | 0.6% | 0.81 | 50 ms | 75% | 0.06 | 0.0022 | 0% | no |
| hilos-de-seda | one-night | 3.9% | 0.60 | 33 ms | 75% | -0.24 | 0.0019 | 0% | no |
| vortice | one-night | 2.8% | 0.59 | 50 ms | 100% | 0.26 | 0.0016 | 0% | no |
| aurora | one-night | 5.1% | 0.54 | 83 ms | 100% | -0.00 | 0.0043 | 0% | no |
| vortice-de-sueno | one-night | 6.0% | 0.38 | 67 ms | 75% | 0.63 | 0.0030 | 0% | no |
| celulas-de-agua | one-night | 8.1% | 0.35 | 200 ms | 100% | 0.27 | 0.0007 | 0% | no |
| luz-polarizada | one-night | 5.5% | 0.50 | 83 ms | 100% | 0.39 | 0.0019 | 0% | no |
| eye-in-the-sky | one-night | 6.4% | 0.35 | 467 ms | 100% | 0.22 | 0.0010 | 0% | no |
| ee-1 | one-night | 6.4% | 0.52 | 17 ms | 100% | 0.27 | 0.0122 | 0% | no |
| onda-expansiva | one-night | 4.1% | 0.63 | 33 ms | 75% | -0.15 | 0.0275 | 0% | no |
| motivo-demoniaco | one-night | 3.8% | 0.61 | 0 ms | 50% | 0.37 | 0.0047 | 74% | no |
| noesis | one-night | 53.2% | 0.45 | 100 ms | 75% | -0.08 | 0.0001 | 0% | no |
| c02-chroma | one-night | 1.8% | 0.26 | 67 ms | 100% | 0.36 | 0.0002 | 0% | no |
| c03-tempo | one-night | 30.9% | 0.41 | 67 ms | 75% | -0.01 | 0.0003 | 0% | no |
| c04-synesthesia | one-night | 1.6% | 0.29 | 500 ms | 50% | 0.56 | 0.0002 | 0% | no |
| c05-spectrum-orbit | one-night | 5.9% | 0.44 | 50 ms | 75% | 0.59 | 0.0009 | 0% | no |
| c06-soft-bloom | one-night | 4.9% | 0.43 | 0 ms | 100% | 0.25 | 0.0002 | 0% | no |
| sh01-plasma | one-night | 5.0% | 0.40 | 67 ms | 100% | -0.02 | 0.0071 | 0% | no |
| sh02-tunnel | one-night | 24.1% | 0.47 | 50 ms | 100% | 0.29 | 0.0073 | 0% | no |
| sh03-julia | one-night | 9.9% | 0.50 | 17 ms | 100% | -0.08 | 0.0017 | 0% | no |
| sh04-metaballs | one-night | 4.6% | 0.36 | 0 ms | 100% | 0.45 | 0.0020 | 0% | no |
| sh05-fbm | one-night | 14.2% | 0.39 | 67 ms | 75% | 0.71 | 0.0053 | 0% | no |
| sh06-halftone | one-night | 6.6% | 0.54 | 483 ms | 100% | 0.42 | 0.0066 | 0% | no |
| sh07-mandelbrot | one-night | 4.1% | 0.52 | 50 ms | 100% | 0.17 | 0.0035 | 0% | no |
| sh08-raymarch | one-night | 2.6% | 0.39 | 0 ms | 100% | 0.28 | 0.0027 | 0% | no |
| sh09-kaleido | one-night | 8.3% | 0.48 | 0 ms | 100% | 0.56 | 0.0064 | 0% | no |
| sh10-voronoi | one-night | 9.8% | 0.46 | 117 ms | 100% | 0.25 | 0.0193 | 0% | no |
| g01-hex-grid | one-night | 13.0% | 0.37 | 500 ms | 100% | 0.28 | 0.0012 | 0% | no |
| g02-moire | one-night | 14.9% | 0.57 | 117 ms | 100% | -0.01 | 0.0135 | 0% | no |
| g03-starfield | one-night | 2.5% | 0.36 | 67 ms | 50% | 0.73 | 0.0004 | 0% | no |
| g04-tesseract | one-night | 18.8% | 0.34 | 0 ms | 75% | -0.08 | 0.0029 | 0% | no |
| g05-lattice | one-night | 14.4% | 0.68 | 0 ms | 75% | 0.32 | 0.0100 | 0% | no |
| g06-spiral | one-night | 8.9% | 0.28 | 417 ms | 75% | 0.45 | 0.0056 | 0% | no |
| g07-concentric | one-night | 15.5% | 0.19 | 17 ms | 100% | 0.18 | 0.0000 | 0% | no |
| g08-checker | one-night | 27.9% | 0.54 | 33 ms | 100% | 0.41 | 0.0182 | 0% | no |
| g09-triangles | one-night | 21.7% | 0.31 | 417 ms | 75% | 0.24 | 0.0023 | 0% | no |
| g10-wireframe | one-night | 1.3% | 0.45 | 500 ms | 50% | 0.82 | 0.0018 | 100% | no |
| t01-cells | one-night | 5.6% | 0.48 | 100 ms | 100% | 0.22 | 0.0007 | 0% | no |
| t02-coral | one-night | 8.6% | 0.44 | 67 ms | 100% | 0.50 | 0.0020 | 0% | no |
| t03-veins | one-night | 6.0% | 0.41 | 67 ms | 100% | 0.67 | 0.0008 | 0% | no |
| t04-moss | one-night | 8.6% | 0.44 | 500 ms | 75% | 0.74 | 0.0012 | 0% | no |
| t05-fluid | one-night | 7.1% | 0.39 | 67 ms | 75% | 0.59 | 0.0025 | 0% | no |
| t06-scanlines | one-night | 3.9% | 0.40 | 500 ms | 50% | 0.71 | 0.0141 | 0% | no |
| t07-rgb-shift | one-night | 2.0% | 0.23 | 333 ms | 75% | 0.50 | 0.0020 | 0% | no |
| t08-block-glitch | one-night | 4.8% | 0.23 | 83 ms | 100% | 0.10 | 0.0011 | 0% | no |
| t09-vhs | one-night | 6.7% | 0.47 | 17 ms | 50% | 0.74 | 0.0169 | 0% | no |
| t10-ghost | one-night | 0.6% | 0.24 | 67 ms | 75% | 0.44 | 0.0010 | 0% | no |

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

