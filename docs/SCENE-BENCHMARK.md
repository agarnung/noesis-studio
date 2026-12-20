# Scene ↔ audio sync benchmark

Generado: 2026-12-12T20:46:00.428Z

Pistas: silent-tears, distant-memory, one-night · 2s · offset 20s · presets: Equilibrado, Graves, Agudos · escenas: 75.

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

## Criterios de aceptación (pista de referencia: one-night)

| Criterio | Resultado | Estado |
| --- | --- | :---: |
| ≥80 % de escenas con respuesta clara al bajo (controlado) | 100.0% | PASS |
| Sin fades a negro permanentes | 0 | PASS |
| Graves mejora la respuesta controlada al bajo | 0.0839 vs 0.0772 | PASS |
| Agudos mejora la respuesta a agudos | 0.29 vs 0.22 | PASS |
| Jitter estático bajo (< 0.02) | 0.0069 | PASS |
| Latencia mediana < 150 ms | 83 ms | PASS |
| Motor sigue la envolvente de bajo (r ≥ 0.75) | 0.775 | PASS |

## Cobertura multipista

| Pista | Escenas | Controlado | Real | Coverage | Negro | Fades | Latencia | Motor (env.) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| silent-tears | 75 | 10.4% | 47.3% | 88.4% | 0% | 0 | 200 ms | 0.335 |
| distant-memory | 75 | 10.6% | 50.1% | 81.8% | 0% | 0 | 167 ms | 0.837 |
| one-night | 75 | 10.5% | 39.8% | 89.1% | 0% | 0 | 83 ms | 0.775 |

## Resumen por preset

| Preset | Controlado positivo | Real positivo | Bass corr real | Bass coverage | High step | High corr | Jitter estático | Fades | Latencia mediana | Motor (env.) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Equilibrado | 100.0% | 92.0% | 0.40 | 91.7% | 0.0675 | 0.22 | 0.0075 | 0 | 100 ms | 0.748 |
| Graves | 100.0% | 89.3% | 0.40 | 90.0% | 0.0662 | 0.27 | 0.0067 | 0 | 83 ms | 0.810 |
| Agudos | 100.0% | 90.7% | 0.39 | 85.7% | 0.0631 | 0.29 | 0.0066 | 0 | 83 ms | 0.767 |

## Antes / después (escenas medidas en ambos backtests)

El “antes” usa la métrica antigua (correlación solo con envolvente y jitter sin normalizar). El “después” usa la correlación con envolvente+onsets y la prueba controlada.

| Escena | Preset | Bass antes | Bass después | Jitter antes | Jitter después (estático) | Lag después |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| b03-gradient | Equilibrado | 0.24 | 0.20 | 0.020 | 0.000 | 50 ms |
| b03-gradient | Graves | -0.01 | 0.34 | 0.027 | 0.000 | 83 ms |
| r01-pulse | Equilibrado | 0.28 | 0.45 | 1.248 | 0.000 | 133 ms |
| r01-pulse | Graves | 0.39 | 0.37 | 1.465 | 0.000 | 83 ms |
| esfera | Equilibrado | 0.13 | -0.01 | 0.428 | 0.056 | 433 ms |
| esfera | Graves | 0.00 | 0.30 | 0.249 | 0.056 | 0 ms |
| sinestesia | Equilibrado | 0.35 | 0.65 | 0.542 | 0.002 | 233 ms |
| sinestesia | Graves | 0.23 | 0.42 | 0.611 | 0.001 | 0 ms |
| saudade | Equilibrado | 0.38 | 0.52 | 0.053 | 0.137 | 150 ms |
| saudade | Graves | 0.16 | 0.72 | 0.066 | 0.132 | 183 ms |
| noesis | Equilibrado | 0.51 | 0.49 | 0.312 | 0.000 | 117 ms |
| noesis | Graves | 0.50 | 0.47 | 0.475 | 0.000 | 117 ms |
| c03-tempo | Equilibrado | 0.30 | 0.31 | 2.585 | 0.000 | 33 ms |
| c03-tempo | Graves | 0.27 | 0.48 | 4.238 | 0.000 | 33 ms |
| c06-soft-bloom | Equilibrado | 0.02 | 0.41 | 0.261 | 0.000 | 117 ms |
| c06-soft-bloom | Graves | 0.16 | 0.31 | 0.239 | 0.000 | 150 ms |

## Peores escenas (respuesta controlada media)

| Escena | Carpeta | Controlado | Real | Coverage | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Anillos suaves (r07-soft-rings) | rhythm | 1.4% | 0.20 | 92% | 0.0001 | 0% | no |
| Gradiente (b03-gradient) | basics | 2.2% | 0.22 | 83% | 0.0002 | 0% | no |
| Raymarch GLSL (sh08-raymarch) | shaders | 2.6% | 0.34 | 92% | 0.0032 | 0% | no |
| Campo de estrellas (g03-starfield) | geometry | 2.6% | 0.43 | 83% | 0.0005 | 0% | no |
| Barras de bajo (r02-bars) | rhythm | 2.9% | 0.52 | 92% | 0.0008 | 0% | no |
| Onda expansiva (onda-expansiva) | basics | 2.9% | 0.51 | 83% | 0.0230 | 0% | no |
| Vórtice (vortice) | basics | 3.0% | 0.55 | 83% | 0.0012 | 0% | no |
| Espectro (r04-spectrum) | rhythm | 3.6% | 0.54 | 100% | 0.0008 | 0% | no |
| Glitch de bloques (t08-block-glitch) | textures | 3.7% | 0.40 | 92% | 0.0010 | 0% | no |
| Metaballs GLSL (sh04-metaballs) | shaders | 3.9% | 0.39 | 83% | 0.0033 | 0% | no |

## Mejores escenas

| Escena | Carpeta | Controlado | Real | Coverage |
| --- | --- | ---: | ---: | ---: |
| Noesis (CQT + wavelet) (noesis) | complete | 53.4% | 0.56 | 83% |
| Pulso (r01-pulse) | rhythm | 35.4% | 0.55 | 92% |
| Anhelo (anhelo) | songs | 30.2% | 0.42 | 92% |
| Esfera (esfera) | spheres | 26.1% | 0.40 | 67% |
| Tempo (c03-tempo) | complete | 25.2% | 0.52 | 75% |
| Túnel GLSL (sh02-tunnel) | shaders | 24.0% | 0.53 | 100% |
| Motivo demoníaco (motivo-demoniaco) | basics | 21.9% | 0.23 | 92% |
| Triángulos (g09-triangles) | geometry | 21.3% | 0.24 | 92% |
| Tablero (g08-checker) | geometry | 21.1% | 0.43 | 100% |
| Tesseracto (g04-tesseract) | geometry | 18.3% | 0.24 | 92% |

## Detalle por escena y preset

### Equilibrado

| Escena | Pista | Controlado | Real | Lag | Coverage | High corr | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| b01-noise | silent-tears | 8.4% | 0.50 | 467 ms | 0% | 0.09 | 0.0005 | 0% | no |
| b02-osc | silent-tears | 5.2% | 0.51 | 233 ms | 100% | 0.40 | 0.0010 | 0% | no |
| b03-gradient | silent-tears | 4.2% | 0.56 | 300 ms | 100% | 0.56 | 0.0008 | 0% | no |
| b04-shape | silent-tears | 16.8% | 0.35 | 500 ms | 100% | 0.44 | 0.0005 | 0% | no |
| b05-voronoi | silent-tears | 7.1% | 0.40 | 200 ms | 100% | 0.08 | 0.0002 | 0% | no |
| r01-pulse | silent-tears | 35.4% | 0.38 | 483 ms | 100% | 0.29 | 0.0000 | 0% | no |
| r02-bars | silent-tears | 3.2% | 0.54 | 233 ms | 100% | 0.15 | 0.0010 | 0% | no |
| r03-rings | silent-tears | 4.4% | 0.28 | 100 ms | 100% | 0.15 | 0.0000 | 0% | no |
| r04-spectrum | silent-tears | 2.9% | 0.48 | 200 ms | 100% | 0.28 | 0.0007 | 0% | no |
| r05-soft-pulse | silent-tears | 4.1% | 0.75 | 500 ms | 100% | 0.44 | 0.0002 | 0% | no |
| r06-frequency-palette | silent-tears | 12.0% | 0.42 | 200 ms | 100% | 0.44 | 0.0004 | 0% | no |
| r07-soft-rings | silent-tears | 1.2% | 0.63 | 500 ms | 100% | 0.33 | 0.0001 | 0% | no |
| esfera | silent-tears | 28.9% | 0.71 | 400 ms | 100% | 0.40 | 0.0609 | 0% | no |
| esfera-ameba | silent-tears | 10.8% | 0.85 | 283 ms | 100% | 0.16 | 0.0151 | 0% | no |
| zozobra | silent-tears | 15.2% | 0.22 | 500 ms | 0% | -0.21 | 0.0010 | 0% | no |
| sinestesia | silent-tears | 8.5% | 0.48 | 117 ms | 100% | 0.33 | 0.0025 | 0% | no |
| albedo | silent-tears | 10.5% | 0.43 | 150 ms | 100% | 0.66 | 0.0007 | 0% | no |
| sosiego | silent-tears | 8.7% | 0.35 | 350 ms | 100% | 0.40 | 0.0027 | 0% | no |
| anhedonia | silent-tears | 15.1% | 0.54 | 267 ms | 100% | 0.48 | 0.0026 | 0% | no |
| anhelo | silent-tears | 20.6% | 0.19 | 500 ms | 0% | -0.05 | 0.0088 | 0% | no |
| saudade | silent-tears | 13.7% | 0.86 | 250 ms | 0% | -0.12 | 0.1322 | 0% | no |
| quiasmo | silent-tears | 11.5% | 0.54 | 350 ms | 100% | 0.48 | 0.0087 | 0% | no |
| epitafio | silent-tears | 5.0% | 0.31 | 367 ms | 100% | 0.51 | 0.0054 | 0% | no |
| reducto | silent-tears | 7.0% | 0.64 | 250 ms | 100% | 0.53 | 0.0133 | 0% | no |
| anastrofe | silent-tears | 9.6% | 0.71 | 183 ms | 100% | 0.50 | 0.0183 | 0% | no |
| patxi | silent-tears | 4.5% | 0.52 | 333 ms | 100% | 0.39 | 0.0000 | 0% | no |
| nebulosa-i | silent-tears | 16.8% | 0.45 | 217 ms | 100% | 0.33 | 0.0183 | 0% | no |
| nebulosa-ii | silent-tears | 15.1% | 0.14 | 133 ms | 100% | 0.24 | 0.0023 | 0% | no |
| nebulosa-iii | silent-tears | 3.6% | 0.56 | 150 ms | 100% | 0.27 | 0.0036 | 0% | no |
| hilos-de-seda | silent-tears | 2.2% | 0.86 | 267 ms | 100% | 0.30 | 0.0016 | 0% | no |
| vortice | silent-tears | 2.6% | 0.50 | 100 ms | 100% | 0.30 | 0.0012 | 0% | no |
| aurora | silent-tears | 6.8% | 0.81 | 217 ms | 100% | 0.29 | 0.0048 | 0% | no |
| vortice-de-sueno | silent-tears | 6.5% | 0.57 | 250 ms | 100% | 0.43 | 0.0029 | 0% | no |
| celulas-de-agua | silent-tears | 8.2% | 0.32 | 117 ms | 100% | 0.22 | 0.0010 | 0% | no |
| luz-polarizada | silent-tears | 4.8% | 0.75 | 183 ms | 100% | 0.44 | 0.0025 | 0% | no |
| eye-in-the-sky | silent-tears | 6.5% | 0.53 | 183 ms | 100% | 0.18 | 0.0013 | 0% | no |
| ee-1 | silent-tears | 4.0% | 0.81 | 433 ms | 0% | 0.31 | 0.0103 | 0% | no |
| onda-expansiva | silent-tears | 3.1% | 0.58 | 233 ms | 0% | -0.27 | 0.0173 | 0% | no |
| motivo-demoniaco | silent-tears | 15.6% | 0.45 | 383 ms | 100% | 0.33 | 0.0106 | 0% | no |
| noesis | silent-tears | 51.7% | 0.17 | 217 ms | 0% | 0.27 | 0.0002 | 0% | no |
| c02-chroma | silent-tears | 8.9% | 0.29 | 150 ms | 100% | 0.30 | 0.0003 | 0% | no |
| c03-tempo | silent-tears | 22.0% | 0.22 | 433 ms | 0% | 0.21 | 0.0003 | 0% | no |
| c04-synesthesia | silent-tears | 7.7% | 0.28 | 217 ms | 100% | 0.20 | 0.0004 | 0% | no |
| c05-spectrum-orbit | silent-tears | 5.9% | 0.23 | 217 ms | 100% | 0.55 | 0.0013 | 0% | no |
| c06-soft-bloom | silent-tears | 6.7% | 0.31 | 500 ms | 100% | 0.21 | 0.0001 | 0% | no |
| sh01-plasma | silent-tears | 5.4% | 0.41 | 100 ms | 100% | 0.32 | 0.0094 | 0% | no |
| sh02-tunnel | silent-tears | 24.1% | 0.19 | 50 ms | 100% | 0.51 | 0.0092 | 0% | no |
| sh03-julia | silent-tears | 8.1% | 0.43 | 217 ms | 100% | 0.43 | 0.0006 | 0% | no |
| sh04-metaballs | silent-tears | 4.4% | 0.52 | 150 ms | 100% | 0.18 | 0.0049 | 0% | no |
| sh05-fbm | silent-tears | 15.0% | 0.21 | 200 ms | 100% | 0.49 | 0.0064 | 0% | no |
| sh06-halftone | silent-tears | 6.3% | 0.51 | 100 ms | 100% | 0.45 | 0.0048 | 0% | no |
| sh07-mandelbrot | silent-tears | 5.0% | 0.40 | 183 ms | 100% | 0.17 | 0.0054 | 0% | no |
| sh08-raymarch | silent-tears | 2.1% | 0.86 | 300 ms | 100% | 0.32 | 0.0040 | 0% | no |
| sh09-kaleido | silent-tears | 8.9% | 0.36 | 233 ms | 100% | 0.30 | 0.0049 | 0% | no |
| sh10-voronoi | silent-tears | 10.0% | 0.51 | 167 ms | 100% | 0.43 | 0.0145 | 0% | no |
| g01-hex-grid | silent-tears | 13.6% | 0.25 | 50 ms | 100% | 0.28 | 0.0015 | 0% | no |
| g02-moire | silent-tears | 14.3% | 0.31 | 100 ms | 100% | 0.21 | 0.0136 | 0% | no |
| g03-starfield | silent-tears | 2.6% | 0.46 | 167 ms | 100% | 0.38 | 0.0008 | 0% | no |
| g04-tesseract | silent-tears | 17.0% | 0.55 | 267 ms | 100% | 0.39 | 0.0022 | 0% | no |
| g05-lattice | silent-tears | 12.7% | 0.40 | 250 ms | 100% | 0.44 | 0.0107 | 0% | no |
| g06-spiral | silent-tears | 11.0% | 0.49 | 233 ms | 100% | 0.43 | 0.0043 | 0% | no |
| g07-concentric | silent-tears | 16.6% | 0.25 | 167 ms | 100% | 0.20 | 0.0000 | 0% | no |
| g08-checker | silent-tears | 20.7% | 0.33 | 250 ms | 100% | 0.34 | 0.0160 | 0% | no |
| g09-triangles | silent-tears | 21.3% | 0.48 | 200 ms | 100% | 0.46 | 0.0030 | 0% | no |
| g10-wireframe | silent-tears | 16.3% | 0.27 | 100 ms | 100% | 0.18 | 0.0017 | 0% | no |
| t01-cells | silent-tears | 3.6% | 0.56 | 283 ms | 100% | 0.44 | 0.0009 | 0% | no |
| t02-coral | silent-tears | 6.8% | 0.52 | 233 ms | 100% | 0.36 | 0.0016 | 0% | no |
| t03-veins | silent-tears | 4.2% | 0.39 | 250 ms | 100% | 0.43 | 0.0006 | 0% | no |
| t04-moss | silent-tears | 8.7% | 0.36 | 283 ms | 100% | 0.30 | 0.0016 | 0% | no |
| t05-fluid | silent-tears | 6.4% | 0.41 | 350 ms | 100% | 0.07 | 0.0036 | 0% | no |
| t06-scanlines | silent-tears | 5.3% | 0.79 | 317 ms | 100% | 0.11 | 0.0206 | 0% | no |
| t07-rgb-shift | silent-tears | 5.3% | 0.32 | 150 ms | 100% | 0.40 | 0.0028 | 0% | no |
| t08-block-glitch | silent-tears | 3.7% | 0.73 | 317 ms | 100% | 0.32 | 0.0013 | 0% | no |
| t09-vhs | silent-tears | 7.1% | 0.43 | 100 ms | 0% | 0.25 | 0.0217 | 0% | no |
| t10-ghost | silent-tears | 8.3% | 0.29 | 500 ms | 100% | -0.03 | 0.0040 | 0% | no |
| b01-noise | distant-memory | 5.6% | 0.64 | 117 ms | 100% | 0.44 | 0.0006 | 0% | no |
| b02-osc | distant-memory | 6.3% | -0.11 | 500 ms | 0% | 0.06 | 0.0012 | 0% | no |
| b03-gradient | distant-memory | 3.2% | 0.02 | 500 ms | 0% | 0.23 | 0.0011 | 0% | no |
| b04-shape | distant-memory | 18.3% | 0.30 | 133 ms | 100% | 0.11 | 0.0005 | 0% | no |
| b05-voronoi | distant-memory | 6.4% | 0.07 | 217 ms | 100% | -0.07 | 0.0002 | 0% | no |
| r01-pulse | distant-memory | 35.4% | 0.83 | 133 ms | 100% | 0.46 | 0.0000 | 0% | no |
| r02-bars | distant-memory | 2.6% | 0.71 | 167 ms | 100% | 0.38 | 0.0006 | 0% | no |
| r03-rings | distant-memory | 4.4% | 0.48 | 117 ms | 100% | 0.54 | 0.0000 | 2% | no |
| r04-spectrum | distant-memory | 1.7% | 0.51 | 233 ms | 100% | 0.35 | 0.0007 | 0% | no |
| r05-soft-pulse | distant-memory | 4.3% | 0.30 | 183 ms | 100% | 0.44 | 0.0002 | 0% | no |
| r06-frequency-palette | distant-memory | 8.0% | 0.49 | 133 ms | 100% | 0.51 | 0.0004 | 0% | no |
| r07-soft-rings | distant-memory | 0.9% | 0.72 | 150 ms | 100% | 0.64 | 0.0001 | 0% | no |
| esfera | distant-memory | 13.2% | 0.35 | 300 ms | 100% | 0.23 | 0.0931 | 0% | no |
| esfera-ameba | distant-memory | 4.0% | 0.83 | 350 ms | 100% | 0.68 | 0.0057 | 0% | no |
| zozobra | distant-memory | 14.9% | 0.19 | 183 ms | 100% | 0.10 | 0.0016 | 0% | no |
| sinestesia | distant-memory | 9.6% | 0.44 | 117 ms | 100% | 0.46 | 0.0023 | 0% | no |
| albedo | distant-memory | 8.6% | 0.16 | 317 ms | 100% | 0.11 | 0.0005 | 0% | no |
| sosiego | distant-memory | 9.6% | 0.78 | 167 ms | 100% | 0.39 | 0.0010 | 0% | no |
| anhedonia | distant-memory | 16.9% | 0.84 | 483 ms | 100% | 0.58 | 0.0026 | 0% | no |
| anhelo | distant-memory | 25.0% | 0.82 | 300 ms | 100% | 0.47 | 0.0089 | 0% | no |
| saudade | distant-memory | 13.4% | 0.83 | 300 ms | 100% | 0.72 | 0.1261 | 0% | no |
| quiasmo | distant-memory | 12.3% | -0.03 | 200 ms | 100% | 0.02 | 0.0138 | 0% | no |
| epitafio | distant-memory | 5.9% | 0.60 | 367 ms | 0% | 0.33 | 0.0084 | 0% | no |
| reducto | distant-memory | 7.2% | 0.63 | 183 ms | 100% | 0.33 | 0.0194 | 0% | no |
| anastrofe | distant-memory | 12.0% | 0.48 | 283 ms | 100% | 0.18 | 0.0390 | 0% | no |
| patxi | distant-memory | 3.7% | 0.83 | 233 ms | 100% | 0.45 | 0.0000 | 0% | no |
| nebulosa-i | distant-memory | 13.3% | 0.63 | 200 ms | 100% | 0.50 | 0.0136 | 0% | no |
| nebulosa-ii | distant-memory | 13.5% | 0.80 | 283 ms | 100% | 0.33 | 0.0038 | 0% | no |
| nebulosa-iii | distant-memory | 3.5% | 0.85 | 233 ms | 100% | 0.74 | 0.0039 | 0% | no |
| hilos-de-seda | distant-memory | 17.2% | 0.85 | 217 ms | 100% | 0.55 | 0.0055 | 0% | no |
| vortice | distant-memory | 2.6% | 0.32 | 483 ms | 100% | 0.17 | 0.0011 | 0% | no |
| aurora | distant-memory | 7.1% | 0.90 | 183 ms | 100% | 0.58 | 0.0047 | 0% | no |
| vortice-de-sueno | distant-memory | 5.7% | 0.61 | 300 ms | 100% | 0.64 | 0.0027 | 0% | no |
| celulas-de-agua | distant-memory | 7.6% | -0.30 | 250 ms | 0% | -0.30 | 0.0017 | 0% | no |
| luz-polarizada | distant-memory | 5.5% | 0.83 | 200 ms | 100% | 0.57 | 0.0028 | 0% | no |
| eye-in-the-sky | distant-memory | 6.9% | 0.26 | 167 ms | 100% | 0.12 | 0.0014 | 0% | no |
| ee-1 | distant-memory | 4.0% | 0.78 | 133 ms | 100% | 0.66 | 0.0073 | 0% | no |
| onda-expansiva | distant-memory | 7.5% | 0.02 | 500 ms | 0% | 0.03 | 0.0381 | 0% | no |
| motivo-demoniaco | distant-memory | 13.0% | 0.18 | 250 ms | 100% | 0.01 | 0.0133 | 0% | no |
| noesis | distant-memory | 53.2% | 0.88 | 133 ms | 100% | 0.52 | 0.0002 | 0% | no |
| c02-chroma | distant-memory | 8.8% | 0.29 | 117 ms | 100% | 0.30 | 0.0004 | 0% | no |
| c03-tempo | distant-memory | 27.7% | 0.45 | 267 ms | 0% | 0.61 | 0.0003 | 0% | no |
| c04-synesthesia | distant-memory | 8.5% | 0.25 | 167 ms | 100% | 0.24 | 0.0005 | 0% | no |
| c05-spectrum-orbit | distant-memory | 6.4% | 0.77 | 133 ms | 100% | 0.57 | 0.0011 | 0% | no |
| c06-soft-bloom | distant-memory | 5.1% | 0.50 | 200 ms | 100% | 0.66 | 0.0001 | 0% | no |
| sh01-plasma | distant-memory | 5.1% | 0.62 | 83 ms | 100% | 0.50 | 0.0085 | 0% | no |
| sh02-tunnel | distant-memory | 23.8% | 0.61 | 183 ms | 100% | 0.38 | 0.0085 | 0% | no |
| sh03-julia | distant-memory | 8.6% | 0.43 | 167 ms | 100% | 0.21 | 0.0020 | 0% | no |
| sh04-metaballs | distant-memory | 3.7% | 0.55 | 150 ms | 100% | 0.24 | 0.0033 | 0% | no |
| sh05-fbm | distant-memory | 13.3% | 0.73 | 67 ms | 100% | 0.41 | 0.0062 | 0% | no |
| sh06-halftone | distant-memory | 6.8% | 0.21 | 450 ms | 100% | 0.13 | 0.0064 | 0% | no |
| sh07-mandelbrot | distant-memory | 3.8% | 0.72 | 233 ms | 100% | 0.37 | 0.0045 | 0% | no |
| sh08-raymarch | distant-memory | 3.0% | 0.44 | 133 ms | 100% | 0.21 | 0.0035 | 0% | no |
| sh09-kaleido | distant-memory | 9.0% | 0.71 | 117 ms | 100% | 0.45 | 0.0050 | 0% | no |
| sh10-voronoi | distant-memory | 10.6% | 0.49 | 250 ms | 100% | 0.39 | 0.0163 | 0% | no |
| g01-hex-grid | distant-memory | 14.0% | 0.45 | 417 ms | 100% | 0.40 | 0.0013 | 0% | no |
| g02-moire | distant-memory | 13.9% | 0.69 | 117 ms | 100% | 0.51 | 0.0117 | 0% | no |
| g03-starfield | distant-memory | 2.5% | 0.42 | 117 ms | 100% | 0.52 | 0.0006 | 0% | no |
| g04-tesseract | distant-memory | 19.4% | 0.04 | 450 ms | 100% | 0.07 | 0.0023 | 0% | no |
| g05-lattice | distant-memory | 13.4% | 0.58 | 167 ms | 100% | 0.46 | 0.0087 | 0% | no |
| g06-spiral | distant-memory | 14.7% | -0.09 | 133 ms | 100% | -0.25 | 0.0036 | 0% | no |
| g07-concentric | distant-memory | 14.3% | 0.12 | 183 ms | 100% | 0.14 | 0.0000 | 0% | no |
| g08-checker | distant-memory | 27.2% | 0.73 | 133 ms | 100% | 0.48 | 0.0191 | 0% | no |
| g09-triangles | distant-memory | 20.9% | 0.20 | 150 ms | 100% | 0.19 | 0.0026 | 0% | no |
| g10-wireframe | distant-memory | 16.6% | 0.22 | 383 ms | 0% | 0.28 | 0.0017 | 0% | no |
| t01-cells | distant-memory | 6.0% | 0.68 | 150 ms | 100% | 0.44 | 0.0008 | 0% | no |
| t02-coral | distant-memory | 7.3% | 0.45 | 150 ms | 100% | 0.34 | 0.0017 | 0% | no |
| t03-veins | distant-memory | 4.3% | 0.79 | 167 ms | 100% | 0.47 | 0.0009 | 0% | no |
| t04-moss | distant-memory | 9.1% | 0.64 | 250 ms | 100% | 0.40 | 0.0016 | 0% | no |
| t05-fluid | distant-memory | 8.8% | 0.67 | 133 ms | 100% | 0.64 | 0.0034 | 0% | no |
| t06-scanlines | distant-memory | 4.6% | 0.55 | 200 ms | 100% | 0.24 | 0.0160 | 0% | no |
| t07-rgb-shift | distant-memory | 3.7% | 0.18 | 150 ms | 100% | 0.19 | 0.0025 | 0% | no |
| t08-block-glitch | distant-memory | 4.1% | -0.07 | 133 ms | 100% | -0.20 | 0.0016 | 0% | no |
| t09-vhs | distant-memory | 7.0% | 0.89 | 150 ms | 100% | 0.60 | 0.0223 | 0% | no |
| t10-ghost | distant-memory | 10.0% | 0.08 | 200 ms | 100% | 0.09 | 0.0030 | 0% | no |
| b01-noise | one-night | 8.6% | 0.42 | 383 ms | 75% | 0.14 | 0.0008 | 0% | no |
| b02-osc | one-night | 4.2% | 0.18 | 450 ms | 100% | 0.12 | 0.0011 | 0% | no |
| b03-gradient | one-night | 2.6% | 0.20 | 50 ms | 75% | 0.05 | 0.0003 | 0% | no |
| b04-shape | one-night | 18.2% | 0.40 | 83 ms | 100% | 0.16 | 0.0005 | 0% | no |
| b05-voronoi | one-night | 5.7% | 0.40 | 83 ms | 100% | 0.23 | 0.0002 | 0% | no |
| r01-pulse | one-night | 35.4% | 0.56 | 133 ms | 100% | 0.38 | 0.0000 | 0% | no |
| r02-bars | one-night | 2.3% | 0.54 | 67 ms | 100% | -0.06 | 0.0007 | 0% | no |
| r03-rings | one-night | 4.4% | 0.36 | 317 ms | 100% | 0.19 | 0.0000 | 8% | no |
| r04-spectrum | one-night | 3.5% | 0.60 | 67 ms | 100% | 0.33 | 0.0009 | 0% | no |
| r05-soft-pulse | one-night | 4.8% | 0.31 | 83 ms | 100% | 0.17 | 0.0001 | 0% | no |
| r06-frequency-palette | one-night | 6.8% | 0.48 | 67 ms | 100% | 0.31 | 0.0003 | 0% | no |
| r07-soft-rings | one-night | 1.4% | 0.25 | 367 ms | 100% | 0.22 | 0.0001 | 0% | no |
| esfera | one-night | 20.1% | 0.38 | 433 ms | 50% | 0.33 | 0.0564 | 0% | no |
| esfera-ameba | one-night | 6.2% | 0.04 | 0 ms | 75% | 0.64 | 0.0043 | 0% | no |
| zozobra | one-night | 14.9% | 0.46 | 383 ms | 75% | -0.06 | 0.0010 | 0% | no |
| sinestesia | one-night | 7.6% | 0.65 | 233 ms | 75% | -0.07 | 0.0020 | 0% | no |
| albedo | one-night | 9.9% | 0.36 | 167 ms | 100% | 0.35 | 0.0008 | 0% | no |
| sosiego | one-night | 8.8% | 0.46 | 0 ms | 100% | 0.06 | 0.0031 | 0% | no |
| anhedonia | one-night | 15.8% | 0.56 | 67 ms | 100% | 0.20 | 0.0023 | 0% | no |
| anhelo | one-night | 31.2% | 0.40 | 117 ms | 100% | -0.00 | 0.0039 | 0% | no |
| saudade | one-night | 14.3% | 0.52 | 150 ms | 100% | -0.06 | 0.1365 | 0% | no |
| quiasmo | one-night | 11.7% | 0.36 | 0 ms | 75% | 0.18 | 0.0121 | 0% | no |
| epitafio | one-night | 5.9% | 0.01 | 0 ms | 75% | 0.66 | 0.0051 | 0% | no |
| reducto | one-night | 7.2% | 0.69 | 83 ms | 100% | 0.29 | 0.0155 | 0% | no |
| anastrofe | one-night | 13.6% | 0.70 | 100 ms | 100% | 0.37 | 0.0391 | 0% | no |
| patxi | one-night | 3.2% | 0.12 | 133 ms | 25% | 0.46 | 0.0000 | 0% | no |
| nebulosa-i | one-night | 19.1% | 0.45 | 150 ms | 100% | 0.36 | 0.0139 | 0% | no |
| nebulosa-ii | one-night | 6.2% | 0.61 | 83 ms | 75% | 0.12 | 0.0033 | 0% | no |
| nebulosa-iii | one-night | 3.9% | 0.76 | 83 ms | 100% | 0.08 | 0.0029 | 0% | no |
| hilos-de-seda | one-night | 1.5% | -0.00 | 100 ms | 75% | 0.36 | 0.0016 | 0% | no |
| vortice | one-night | 2.3% | 0.46 | 17 ms | 100% | 0.12 | 0.0012 | 0% | no |
| aurora | one-night | 6.7% | 0.24 | 150 ms | 100% | 0.49 | 0.0047 | 0% | no |
| vortice-de-sueno | one-night | 4.8% | 0.41 | 500 ms | 75% | 0.70 | 0.0028 | 0% | no |
| celulas-de-agua | one-night | 7.5% | 0.41 | 500 ms | 75% | 0.43 | 0.0008 | 0% | no |
| luz-polarizada | one-night | 5.9% | 0.40 | 100 ms | 100% | 0.16 | 0.0019 | 0% | no |
| eye-in-the-sky | one-night | 7.0% | 0.14 | 50 ms | 100% | 0.13 | 0.0013 | 0% | no |
| ee-1 | one-night | 7.7% | 0.36 | 133 ms | 100% | 0.41 | 0.0135 | 0% | no |
| onda-expansiva | one-night | 2.4% | 0.12 | 0 ms | 75% | 0.37 | 0.0267 | 0% | no |
| motivo-demoniaco | one-night | 30.7% | 0.55 | 500 ms | 100% | 0.29 | 0.0325 | 0% | no |
| noesis | one-night | 55.5% | 0.56 | 117 ms | 100% | 0.42 | 0.0002 | 0% | no |
| c02-chroma | one-night | 9.5% | 0.34 | 200 ms | 100% | 0.13 | 0.0003 | 0% | no |
| c03-tempo | one-night | 25.4% | 0.31 | 33 ms | 75% | 0.17 | 0.0003 | 0% | no |
| c04-synesthesia | one-night | 8.5% | 0.32 | 500 ms | 100% | 0.12 | 0.0005 | 0% | no |
| c05-spectrum-orbit | one-night | 6.3% | 0.39 | 100 ms | 100% | 0.13 | 0.0011 | 0% | no |
| c06-soft-bloom | one-night | 5.9% | 0.44 | 117 ms | 100% | 0.09 | 0.0002 | 0% | no |
| sh01-plasma | one-night | 5.2% | 0.34 | 500 ms | 100% | 0.36 | 0.0078 | 0% | no |
| sh02-tunnel | one-night | 23.9% | 0.47 | 117 ms | 100% | 0.20 | 0.0086 | 0% | no |
| sh03-julia | one-night | 8.1% | 0.45 | 33 ms | 100% | -0.05 | 0.0012 | 0% | no |
| sh04-metaballs | one-night | 3.4% | 0.69 | 83 ms | 100% | 0.26 | 0.0036 | 0% | no |
| sh05-fbm | one-night | 16.5% | 0.43 | 100 ms | 100% | -0.01 | 0.0052 | 0% | no |
| sh06-halftone | one-night | 7.2% | 0.40 | 67 ms | 100% | 0.19 | 0.0140 | 0% | no |
| sh07-mandelbrot | one-night | 3.8% | 0.43 | 33 ms | 100% | 0.30 | 0.0040 | 0% | no |
| sh08-raymarch | one-night | 2.8% | 0.50 | 33 ms | 100% | 0.41 | 0.0036 | 0% | no |
| sh09-kaleido | one-night | 8.7% | 0.45 | 50 ms | 100% | 0.22 | 0.0042 | 0% | no |
| sh10-voronoi | one-night | 10.5% | 0.55 | 0 ms | 75% | -0.09 | 0.0133 | 0% | no |
| g01-hex-grid | one-night | 13.4% | 0.35 | 400 ms | 75% | 0.34 | 0.0011 | 0% | no |
| g02-moire | one-night | 14.2% | 0.55 | 100 ms | 100% | 0.27 | 0.0115 | 0% | no |
| g03-starfield | one-night | 2.6% | 0.49 | 50 ms | 100% | 0.43 | 0.0005 | 0% | no |
| g04-tesseract | one-night | 18.5% | 0.20 | 67 ms | 100% | 0.31 | 0.0023 | 0% | no |
| g05-lattice | one-night | 13.5% | 0.35 | 117 ms | 100% | 0.36 | 0.0087 | 0% | no |
| g06-spiral | one-night | 9.6% | 0.21 | 433 ms | 50% | 0.46 | 0.0037 | 0% | no |
| g07-concentric | one-night | 16.8% | 0.23 | 67 ms | 100% | 0.02 | 0.0000 | 0% | no |
| g08-checker | one-night | 21.7% | 0.33 | 67 ms | 100% | 0.12 | 0.0196 | 0% | no |
| g09-triangles | one-night | 20.0% | 0.17 | 383 ms | 75% | 0.21 | 0.0027 | 0% | no |
| g10-wireframe | one-night | 16.7% | 0.36 | 300 ms | 100% | 0.22 | 0.0012 | 0% | no |
| t01-cells | one-night | 5.8% | 0.35 | 0 ms | 100% | -0.06 | 0.0008 | 0% | no |
| t02-coral | one-night | 7.4% | 0.49 | 67 ms | 100% | 0.30 | 0.0020 | 0% | no |
| t03-veins | one-night | 5.5% | 0.48 | 100 ms | 100% | 0.31 | 0.0011 | 0% | no |
| t04-moss | one-night | 8.1% | 0.46 | 117 ms | 100% | 0.30 | 0.0015 | 0% | no |
| t05-fluid | one-night | 9.0% | 0.46 | 133 ms | 100% | 0.12 | 0.0033 | 0% | no |
| t06-scanlines | one-night | 4.2% | 0.41 | 100 ms | 100% | 0.40 | 0.0163 | 0% | no |
| t07-rgb-shift | one-night | 4.4% | 0.48 | 100 ms | 100% | 0.18 | 0.0022 | 0% | no |
| t08-block-glitch | one-night | 3.9% | 0.30 | 0 ms | 75% | -0.03 | 0.0009 | 0% | no |
| t09-vhs | one-night | 6.5% | 0.51 | 100 ms | 100% | -0.02 | 0.0182 | 0% | no |
| t10-ghost | one-night | 9.6% | 0.37 | 467 ms | 75% | 0.14 | 0.0025 | 0% | no |

### Graves

| Escena | Pista | Controlado | Real | Lag | Coverage | High corr | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| b01-noise | silent-tears | 8.1% | 0.46 | 283 ms | 100% | 0.21 | 0.0007 | 0% | no |
| b02-osc | silent-tears | 5.4% | 0.56 | 167 ms | 100% | 0.58 | 0.0010 | 0% | no |
| b03-gradient | silent-tears | 4.9% | 0.64 | 500 ms | 100% | 0.54 | 0.0003 | 0% | no |
| b04-shape | silent-tears | 18.3% | 0.53 | 183 ms | 100% | 0.49 | 0.0005 | 0% | no |
| b05-voronoi | silent-tears | 6.3% | 0.35 | 217 ms | 100% | 0.17 | 0.0002 | 0% | no |
| r01-pulse | silent-tears | 35.4% | 0.50 | 433 ms | 100% | 0.29 | 0.0000 | 0% | no |
| r02-bars | silent-tears | 3.3% | 0.33 | 500 ms | 100% | 0.41 | 0.0012 | 0% | no |
| r03-rings | silent-tears | 4.4% | 0.21 | 467 ms | 0% | -0.05 | 0.0000 | 3% | no |
| r04-spectrum | silent-tears | 3.3% | 0.28 | 483 ms | 100% | 0.35 | 0.0007 | 0% | no |
| r05-soft-pulse | silent-tears | 4.6% | 0.59 | 500 ms | 100% | 0.51 | 0.0002 | 0% | no |
| r06-frequency-palette | silent-tears | 11.2% | 0.47 | 500 ms | 100% | 0.41 | 0.0004 | 0% | no |
| r07-soft-rings | silent-tears | 1.5% | 0.26 | 483 ms | 0% | 0.02 | 0.0001 | 0% | no |
| esfera | silent-tears | 20.4% | 0.36 | 83 ms | 100% | 0.19 | 0.0603 | 0% | no |
| esfera-ameba | silent-tears | 10.2% | 0.64 | 183 ms | 0% | 0.25 | 0.0048 | 0% | no |
| zozobra | silent-tears | 15.7% | 0.62 | 500 ms | 0% | 0.41 | 0.0011 | 0% | no |
| sinestesia | silent-tears | 6.5% | 0.43 | 150 ms | 100% | 0.16 | 0.0019 | 0% | no |
| albedo | silent-tears | 10.3% | 0.36 | 500 ms | 0% | 0.50 | 0.0007 | 0% | no |
| sosiego | silent-tears | 8.3% | 0.62 | 233 ms | 100% | 0.55 | 0.0012 | 0% | no |
| anhedonia | silent-tears | 14.8% | 0.65 | 500 ms | 100% | 0.54 | 0.0027 | 0% | no |
| anhelo | silent-tears | 41.8% | 0.24 | 450 ms | 100% | 0.12 | 0.0051 | 0% | no |
| saudade | silent-tears | 13.5% | 0.83 | 133 ms | 0% | 0.03 | 0.1309 | 0% | no |
| quiasmo | silent-tears | 10.6% | 0.72 | 233 ms | 100% | 0.34 | 0.0141 | 0% | no |
| epitafio | silent-tears | 6.3% | 0.66 | 500 ms | 100% | 0.41 | 0.0055 | 0% | no |
| reducto | silent-tears | 7.6% | 0.74 | 133 ms | 100% | 0.50 | 0.0191 | 0% | no |
| anastrofe | silent-tears | 11.8% | 0.30 | 33 ms | 0% | 0.22 | 0.0111 | 0% | no |
| patxi | silent-tears | 3.2% | 0.72 | 500 ms | 100% | 0.52 | 0.0000 | 0% | no |
| nebulosa-i | silent-tears | 20.6% | 0.28 | 33 ms | 100% | 0.17 | 0.0122 | 0% | no |
| nebulosa-ii | silent-tears | 8.4% | 0.58 | 167 ms | 100% | 0.34 | 0.0020 | 0% | no |
| nebulosa-iii | silent-tears | 3.7% | 0.62 | 83 ms | 100% | 0.62 | 0.0037 | 0% | no |
| hilos-de-seda | silent-tears | 1.7% | 0.55 | 500 ms | 100% | 0.62 | 0.0019 | 0% | no |
| vortice | silent-tears | 2.1% | 0.44 | 50 ms | 100% | 0.43 | 0.0012 | 0% | no |
| aurora | silent-tears | 5.7% | 0.84 | 67 ms | 100% | 0.46 | 0.0050 | 0% | no |
| vortice-de-sueno | silent-tears | 5.6% | 0.51 | 150 ms | 100% | 0.58 | 0.0030 | 0% | no |
| celulas-de-agua | silent-tears | 8.1% | 0.45 | 200 ms | 100% | 0.30 | 0.0010 | 0% | no |
| luz-polarizada | silent-tears | 5.9% | 0.39 | 183 ms | 100% | 0.35 | 0.0025 | 0% | no |
| eye-in-the-sky | silent-tears | 6.3% | 0.38 | 167 ms | 100% | 0.38 | 0.0013 | 0% | no |
| ee-1 | silent-tears | 7.8% | 0.70 | 267 ms | 100% | 0.54 | 0.0072 | 0% | no |
| onda-expansiva | silent-tears | 2.9% | 0.52 | 117 ms | 100% | 0.24 | 0.0282 | 0% | no |
| motivo-demoniaco | silent-tears | 19.2% | 0.47 | 200 ms | 100% | 0.32 | 0.0153 | 0% | no |
| noesis | silent-tears | 53.6% | 0.55 | 500 ms | 0% | 0.42 | 0.0002 | 0% | no |
| c02-chroma | silent-tears | 9.2% | 0.57 | 200 ms | 100% | 0.30 | 0.0003 | 0% | no |
| c03-tempo | silent-tears | 28.5% | 0.18 | 50 ms | 100% | 0.05 | 0.0003 | 0% | no |
| c04-synesthesia | silent-tears | 7.1% | 0.62 | 417 ms | 0% | 0.31 | 0.0005 | 0% | no |
| c05-spectrum-orbit | silent-tears | 6.5% | 0.25 | 500 ms | 100% | 0.46 | 0.0014 | 0% | no |
| c06-soft-bloom | silent-tears | 7.0% | 0.47 | 150 ms | 100% | 0.35 | 0.0001 | 0% | no |
| sh01-plasma | silent-tears | 5.4% | 0.49 | 50 ms | 100% | 0.35 | 0.0088 | 0% | no |
| sh02-tunnel | silent-tears | 24.0% | 0.40 | 500 ms | 100% | 0.49 | 0.0091 | 0% | no |
| sh03-julia | silent-tears | 8.7% | 0.62 | 217 ms | 100% | 0.41 | 0.0020 | 0% | no |
| sh04-metaballs | silent-tears | 5.4% | 0.40 | 67 ms | 100% | 0.34 | 0.0030 | 0% | no |
| sh05-fbm | silent-tears | 14.9% | 0.44 | 150 ms | 100% | 0.42 | 0.0045 | 0% | no |
| sh06-halftone | silent-tears | 5.5% | 0.49 | 67 ms | 100% | 0.32 | 0.0169 | 0% | no |
| sh07-mandelbrot | silent-tears | 3.9% | 0.45 | 500 ms | 100% | 0.42 | 0.0069 | 0% | no |
| sh08-raymarch | silent-tears | 2.8% | 0.38 | 33 ms | 100% | 0.32 | 0.0036 | 0% | no |
| sh09-kaleido | silent-tears | 7.5% | 0.64 | 100 ms | 100% | 0.50 | 0.0043 | 0% | no |
| sh10-voronoi | silent-tears | 9.6% | 0.57 | 100 ms | 100% | 0.26 | 0.0148 | 0% | no |
| g01-hex-grid | silent-tears | 13.7% | 0.51 | 217 ms | 100% | 0.54 | 0.0013 | 0% | no |
| g02-moire | silent-tears | 14.2% | 0.44 | 67 ms | 100% | 0.46 | 0.0152 | 0% | no |
| g03-starfield | silent-tears | 2.7% | 0.59 | 500 ms | 100% | 0.32 | 0.0005 | 0% | no |
| g04-tesseract | silent-tears | 16.7% | 0.61 | 233 ms | 100% | 0.38 | 0.0026 | 0% | no |
| g05-lattice | silent-tears | 13.4% | 0.34 | 33 ms | 100% | 0.18 | 0.0104 | 0% | no |
| g06-spiral | silent-tears | 7.9% | 0.76 | 500 ms | 100% | 0.46 | 0.0041 | 0% | no |
| g07-concentric | silent-tears | 16.5% | 0.30 | 150 ms | 100% | 0.49 | 0.0000 | 0% | no |
| g08-checker | silent-tears | 27.2% | 0.45 | 500 ms | 100% | 0.49 | 0.0224 | 0% | no |
| g09-triangles | silent-tears | 21.5% | 0.40 | 183 ms | 100% | 0.41 | 0.0031 | 0% | no |
| g10-wireframe | silent-tears | 16.4% | 0.44 | 217 ms | 100% | 0.39 | 0.0019 | 0% | no |
| t01-cells | silent-tears | 5.2% | 0.50 | 483 ms | 100% | 0.44 | 0.0008 | 0% | no |
| t02-coral | silent-tears | 7.6% | 0.23 | 67 ms | 100% | 0.13 | 0.0018 | 0% | no |
| t03-veins | silent-tears | 4.5% | 0.26 | 500 ms | 100% | 0.22 | 0.0007 | 0% | no |
| t04-moss | silent-tears | 7.9% | 0.45 | 150 ms | 100% | 0.38 | 0.0013 | 0% | no |
| t05-fluid | silent-tears | 7.9% | 0.43 | 217 ms | 100% | 0.22 | 0.0043 | 0% | no |
| t06-scanlines | silent-tears | 6.3% | 0.65 | 100 ms | 100% | 0.26 | 0.0184 | 0% | no |
| t07-rgb-shift | silent-tears | 4.1% | 0.61 | 500 ms | 100% | 0.50 | 0.0029 | 0% | no |
| t08-block-glitch | silent-tears | 4.6% | 0.67 | 500 ms | 100% | 0.47 | 0.0010 | 0% | no |
| t09-vhs | silent-tears | 6.7% | 0.32 | 83 ms | 0% | 0.40 | 0.0273 | 0% | no |
| t10-ghost | silent-tears | 12.5% | 0.66 | 333 ms | 100% | 0.18 | 0.0030 | 0% | no |
| b01-noise | distant-memory | 4.6% | 0.54 | 400 ms | 0% | 0.18 | 0.0007 | 0% | no |
| b02-osc | distant-memory | 5.6% | 0.21 | 467 ms | 0% | 0.24 | 0.0010 | 0% | no |
| b03-gradient | distant-memory | 2.6% | 0.32 | 50 ms | 100% | 0.33 | 0.0005 | 0% | no |
| b04-shape | distant-memory | 18.8% | 0.65 | 83 ms | 100% | 0.48 | 0.0006 | 0% | no |
| b05-voronoi | distant-memory | 6.3% | 0.24 | 383 ms | 100% | -0.02 | 0.0002 | 0% | no |
| r01-pulse | distant-memory | 35.4% | 0.85 | 150 ms | 100% | 0.59 | 0.0000 | 0% | no |
| r02-bars | distant-memory | 3.5% | 0.78 | 67 ms | 100% | 0.52 | 0.0010 | 0% | no |
| r03-rings | distant-memory | 4.4% | 0.17 | 400 ms | 0% | 0.01 | 0.0000 | 6% | no |
| r04-spectrum | distant-memory | 2.5% | 0.80 | 200 ms | 100% | 0.42 | 0.0008 | 0% | no |
| r05-soft-pulse | distant-memory | 4.3% | 0.60 | 100 ms | 100% | 0.42 | 0.0002 | 0% | no |
| r06-frequency-palette | distant-memory | 8.8% | 0.65 | 100 ms | 100% | 0.43 | 0.0003 | 0% | no |
| r07-soft-rings | distant-memory | 0.9% | 0.22 | 467 ms | 0% | 0.10 | 0.0001 | 0% | no |
| esfera | distant-memory | 36.5% | 0.62 | 200 ms | 100% | 0.48 | 0.0766 | 0% | no |
| esfera-ameba | distant-memory | 10.3% | 0.09 | 233 ms | 100% | 0.07 | 0.0170 | 0% | no |
| zozobra | distant-memory | 14.5% | 0.69 | 183 ms | 100% | 0.43 | 0.0025 | 0% | no |
| sinestesia | distant-memory | 9.5% | 0.21 | 400 ms | 0% | 0.08 | 0.0020 | 0% | no |
| albedo | distant-memory | 8.1% | 0.25 | 450 ms | 0% | 0.13 | 0.0005 | 0% | no |
| sosiego | distant-memory | 8.0% | 0.78 | 83 ms | 100% | 0.40 | 0.0037 | 0% | no |
| anhedonia | distant-memory | 15.8% | 0.81 | 483 ms | 100% | 0.69 | 0.0032 | 0% | no |
| anhelo | distant-memory | 55.8% | 0.75 | 183 ms | 100% | 0.38 | 0.0038 | 0% | no |
| saudade | distant-memory | 13.7% | 0.70 | 200 ms | 0% | 0.52 | 0.1253 | 0% | no |
| quiasmo | distant-memory | 12.8% | 0.31 | 400 ms | 0% | 0.11 | 0.0107 | 0% | no |
| epitafio | distant-memory | 6.1% | 0.83 | 200 ms | 100% | 0.48 | 0.0100 | 0% | no |
| reducto | distant-memory | 7.7% | 0.72 | 450 ms | 0% | 0.45 | 0.0194 | 0% | no |
| anastrofe | distant-memory | 11.2% | 0.28 | 500 ms | 100% | 0.20 | 0.0087 | 0% | no |
| patxi | distant-memory | 5.9% | -0.14 | 467 ms | 0% | -0.22 | 0.0000 | 0% | no |
| nebulosa-i | distant-memory | 19.7% | 0.16 | 133 ms | 100% | 0.12 | 0.0159 | 0% | no |
| nebulosa-ii | distant-memory | 12.3% | 0.77 | 150 ms | 100% | 0.34 | 0.0035 | 0% | no |
| nebulosa-iii | distant-memory | 4.1% | 0.85 | 183 ms | 100% | 0.51 | 0.0047 | 0% | no |
| hilos-de-seda | distant-memory | 12.6% | 0.87 | 117 ms | 100% | 0.63 | 0.0055 | 0% | no |
| vortice | distant-memory | 2.3% | 0.77 | 100 ms | 100% | 0.43 | 0.0013 | 0% | no |
| aurora | distant-memory | 7.9% | 0.83 | 200 ms | 100% | 0.52 | 0.0047 | 0% | no |
| vortice-de-sueno | distant-memory | 5.7% | 0.79 | 117 ms | 100% | 0.41 | 0.0058 | 0% | no |
| celulas-de-agua | distant-memory | 6.9% | 0.74 | 250 ms | 100% | 0.49 | 0.0018 | 0% | no |
| luz-polarizada | distant-memory | 6.5% | 0.91 | 217 ms | 100% | 0.68 | 0.0024 | 0% | no |
| eye-in-the-sky | distant-memory | 6.2% | 0.54 | 483 ms | 100% | 0.27 | 0.0013 | 0% | no |
| ee-1 | distant-memory | 7.3% | -0.20 | 83 ms | 100% | -0.21 | 0.0158 | 0% | no |
| onda-expansiva | distant-memory | 4.5% | 0.81 | 133 ms | 100% | 0.66 | 0.0332 | 0% | no |
| motivo-demoniaco | distant-memory | 14.5% | 0.48 | 450 ms | 0% | 0.21 | 0.0202 | 0% | no |
| noesis | distant-memory | 55.4% | 0.87 | 117 ms | 100% | 0.58 | 0.0002 | 0% | no |
| c02-chroma | distant-memory | 8.3% | 0.69 | 483 ms | 0% | 0.33 | 0.0003 | 0% | no |
| c03-tempo | distant-memory | 23.8% | -0.30 | 133 ms | 0% | -0.35 | 0.0003 | 0% | no |
| c04-synesthesia | distant-memory | 8.4% | 0.32 | 483 ms | 0% | 0.16 | 0.0004 | 0% | no |
| c05-spectrum-orbit | distant-memory | 6.5% | 0.76 | 467 ms | 100% | 0.58 | 0.0013 | 0% | no |
| c06-soft-bloom | distant-memory | 6.0% | 0.57 | 117 ms | 100% | 0.43 | 0.0002 | 0% | no |
| sh01-plasma | distant-memory | 5.4% | 0.42 | 217 ms | 100% | 0.24 | 0.0084 | 0% | no |
| sh02-tunnel | distant-memory | 23.8% | 0.75 | 83 ms | 100% | 0.57 | 0.0083 | 0% | no |
| sh03-julia | distant-memory | 9.5% | 0.85 | 83 ms | 100% | 0.53 | 0.0015 | 0% | no |
| sh04-metaballs | distant-memory | 5.3% | 0.48 | 117 ms | 100% | 0.19 | 0.0045 | 0% | no |
| sh05-fbm | distant-memory | 12.9% | 0.80 | 100 ms | 100% | 0.63 | 0.0041 | 0% | no |
| sh06-halftone | distant-memory | 6.9% | -0.04 | 67 ms | 100% | -0.16 | 0.0138 | 0% | no |
| sh07-mandelbrot | distant-memory | 4.5% | 0.57 | 133 ms | 100% | 0.21 | 0.0047 | 0% | no |
| sh08-raymarch | distant-memory | 2.8% | 0.57 | 133 ms | 100% | 0.23 | 0.0037 | 0% | no |
| sh09-kaleido | distant-memory | 8.4% | 0.73 | 67 ms | 100% | 0.41 | 0.0038 | 0% | no |
| sh10-voronoi | distant-memory | 10.0% | 0.54 | 450 ms | 100% | 0.44 | 0.0133 | 0% | no |
| g01-hex-grid | distant-memory | 13.0% | 0.33 | 383 ms | 0% | 0.29 | 0.0014 | 0% | no |
| g02-moire | distant-memory | 14.1% | 0.71 | 100 ms | 100% | 0.49 | 0.0126 | 0% | no |
| g03-starfield | distant-memory | 2.5% | 0.50 | 433 ms | 0% | 0.59 | 0.0006 | 0% | no |
| g04-tesseract | distant-memory | 18.0% | 0.39 | 433 ms | 0% | 0.20 | 0.0025 | 0% | no |
| g05-lattice | distant-memory | 13.3% | 0.41 | 83 ms | 100% | 0.46 | 0.0086 | 0% | no |
| g06-spiral | distant-memory | 8.8% | 0.72 | 317 ms | 100% | 0.56 | 0.0043 | 0% | no |
| g07-concentric | distant-memory | 14.4% | 0.55 | 400 ms | 100% | 0.35 | 0.0000 | 0% | no |
| g08-checker | distant-memory | 22.4% | 0.75 | 100 ms | 100% | 0.44 | 0.0192 | 0% | no |
| g09-triangles | distant-memory | 20.0% | 0.31 | 217 ms | 100% | 0.04 | 0.0031 | 0% | no |
| g10-wireframe | distant-memory | 16.7% | 0.32 | 383 ms | 0% | 0.25 | 0.0019 | 0% | no |
| t01-cells | distant-memory | 5.5% | 0.70 | 133 ms | 100% | 0.42 | 0.0008 | 0% | no |
| t02-coral | distant-memory | 6.7% | 0.80 | 100 ms | 100% | 0.57 | 0.0016 | 0% | no |
| t03-veins | distant-memory | 5.8% | 0.84 | 433 ms | 100% | 0.57 | 0.0010 | 0% | no |
| t04-moss | distant-memory | 8.9% | 0.83 | 417 ms | 100% | 0.66 | 0.0013 | 0% | no |
| t05-fluid | distant-memory | 7.2% | 0.83 | 117 ms | 100% | 0.61 | 0.0033 | 0% | no |
| t06-scanlines | distant-memory | 4.5% | 0.68 | 100 ms | 100% | 0.57 | 0.0177 | 0% | no |
| t07-rgb-shift | distant-memory | 5.2% | 0.45 | 450 ms | 0% | 0.22 | 0.0023 | 0% | no |
| t08-block-glitch | distant-memory | 4.2% | 0.66 | 467 ms | 0% | 0.35 | 0.0014 | 0% | no |
| t09-vhs | distant-memory | 6.6% | 0.68 | 133 ms | 100% | 0.35 | 0.0218 | 0% | no |
| t10-ghost | distant-memory | 9.5% | 0.43 | 400 ms | 0% | 0.12 | 0.0030 | 0% | no |
| b01-noise | one-night | 8.5% | 0.18 | 0 ms | 100% | 0.32 | 0.0007 | 0% | no |
| b02-osc | one-night | 5.4% | 0.51 | 100 ms | 100% | -0.01 | 0.0013 | 0% | no |
| b03-gradient | one-night | 2.2% | 0.34 | 83 ms | 100% | -0.04 | 0.0003 | 0% | no |
| b04-shape | one-night | 17.6% | 0.43 | 0 ms | 100% | 0.22 | 0.0003 | 0% | no |
| b05-voronoi | one-night | 5.7% | 0.58 | 17 ms | 75% | -0.04 | 0.0002 | 0% | no |
| r01-pulse | one-night | 35.4% | 0.46 | 83 ms | 100% | 0.33 | 0.0000 | 0% | no |
| r02-bars | one-night | 2.3% | 0.53 | 0 ms | 75% | 0.09 | 0.0009 | 0% | no |
| r03-rings | one-night | 4.4% | 0.46 | 483 ms | 100% | 0.16 | 0.0000 | 2% | no |
| r04-spectrum | one-night | 3.2% | 0.45 | 50 ms | 100% | 0.29 | 0.0009 | 0% | no |
| r05-soft-pulse | one-night | 4.7% | 0.41 | 83 ms | 100% | 0.29 | 0.0001 | 0% | no |
| r06-frequency-palette | one-night | 6.9% | 0.46 | 150 ms | 100% | 0.51 | 0.0003 | 0% | no |
| r07-soft-rings | one-night | 1.3% | 0.30 | 17 ms | 75% | 0.28 | 0.0001 | 0% | no |
| esfera | one-night | 26.3% | 0.30 | 0 ms | 100% | 0.53 | 0.0561 | 0% | no |
| esfera-ameba | one-night | 7.3% | 0.14 | 167 ms | 75% | 0.25 | 0.0136 | 0% | no |
| zozobra | one-night | 14.9% | 0.19 | 483 ms | 75% | 0.22 | 0.0015 | 0% | no |
| sinestesia | one-night | 7.4% | 0.42 | 0 ms | 100% | -0.05 | 0.0013 | 0% | no |
| albedo | one-night | 10.4% | 0.12 | 333 ms | 100% | 0.30 | 0.0007 | 0% | no |
| sosiego | one-night | 8.1% | 0.12 | 117 ms | 25% | 0.46 | 0.0009 | 0% | no |
| anhedonia | one-night | 16.8% | 0.58 | 133 ms | 100% | 0.20 | 0.0022 | 0% | no |
| anhelo | one-night | 56.7% | 0.37 | 100 ms | 75% | 0.22 | 0.0115 | 0% | no |
| saudade | one-night | 14.1% | 0.72 | 183 ms | 75% | -0.13 | 0.1317 | 0% | no |
| quiasmo | one-night | 12.5% | 0.14 | 383 ms | 100% | 0.20 | 0.0076 | 0% | no |
| epitafio | one-night | 6.2% | 0.29 | 83 ms | 100% | 0.53 | 0.0039 | 0% | no |
| reducto | one-night | 7.5% | 0.66 | 33 ms | 75% | 0.03 | 0.0188 | 0% | no |
| anastrofe | one-night | 5.7% | -0.17 | 500 ms | 25% | 0.72 | 0.0109 | 0% | no |
| patxi | one-night | 5.3% | 0.83 | 467 ms | 50% | 0.03 | 0.0000 | 0% | no |
| nebulosa-i | one-night | 18.1% | 0.55 | 67 ms | 100% | 0.36 | 0.0144 | 0% | no |
| nebulosa-ii | one-night | 13.2% | 0.43 | 100 ms | 100% | 0.43 | 0.0019 | 0% | no |
| nebulosa-iii | one-night | 4.2% | 0.63 | 133 ms | 100% | 0.53 | 0.0025 | 0% | no |
| hilos-de-seda | one-night | 2.6% | 0.58 | 83 ms | 100% | 0.31 | 0.0015 | 0% | no |
| vortice | one-night | 3.7% | 0.56 | 50 ms | 100% | 0.30 | 0.0012 | 0% | no |
| aurora | one-night | 9.0% | 0.44 | 183 ms | 100% | 0.42 | 0.0044 | 0% | no |
| vortice-de-sueno | one-night | 6.5% | 0.33 | 117 ms | 100% | 0.64 | 0.0032 | 0% | no |
| celulas-de-agua | one-night | 7.8% | 0.28 | 0 ms | 100% | 0.07 | 0.0010 | 0% | no |
| luz-polarizada | one-night | 9.3% | 0.43 | 117 ms | 75% | 0.07 | 0.0024 | 0% | no |
| eye-in-the-sky | one-night | 6.7% | 0.12 | 83 ms | 100% | 0.33 | 0.0012 | 0% | no |
| ee-1 | one-night | 3.6% | 0.18 | 0 ms | 75% | 0.39 | 0.0159 | 0% | no |
| onda-expansiva | one-night | 2.8% | 0.68 | 83 ms | 100% | 0.46 | 0.0195 | 0% | no |
| motivo-demoniaco | one-night | 24.6% | -0.07 | 500 ms | 75% | 0.37 | 0.0133 | 0% | no |
| noesis | one-night | 52.8% | 0.55 | 117 ms | 75% | 0.10 | 0.0002 | 0% | no |
| c02-chroma | one-night | 9.7% | 0.27 | 267 ms | 100% | 0.23 | 0.0003 | 0% | no |
| c03-tempo | one-night | 20.2% | 0.48 | 33 ms | 75% | 0.47 | 0.0003 | 0% | no |
| c04-synesthesia | one-night | 7.0% | 0.57 | 33 ms | 75% | -0.04 | 0.0005 | 0% | no |
| c05-spectrum-orbit | one-night | 5.7% | 0.48 | 83 ms | 100% | 0.20 | 0.0010 | 0% | no |
| c06-soft-bloom | one-night | 5.6% | 0.41 | 150 ms | 100% | 0.17 | 0.0002 | 0% | no |
| sh01-plasma | one-night | 5.4% | 0.42 | 0 ms | 100% | -0.12 | 0.0087 | 0% | no |
| sh02-tunnel | one-night | 24.0% | 0.60 | 117 ms | 100% | 0.12 | 0.0078 | 0% | no |
| sh03-julia | one-night | 8.2% | 0.38 | 17 ms | 100% | 0.14 | 0.0006 | 0% | no |
| sh04-metaballs | one-night | 5.1% | 0.73 | 67 ms | 75% | 0.17 | 0.0042 | 0% | no |
| sh05-fbm | one-night | 17.3% | 0.57 | 83 ms | 100% | 0.14 | 0.0036 | 0% | no |
| sh06-halftone | one-night | 5.8% | 0.35 | 500 ms | 100% | 0.25 | 0.0057 | 0% | no |
| sh07-mandelbrot | one-night | 5.2% | 0.17 | 500 ms | 100% | 0.48 | 0.0031 | 0% | no |
| sh08-raymarch | one-night | 2.7% | 0.34 | 33 ms | 100% | 0.42 | 0.0029 | 0% | no |
| sh09-kaleido | one-night | 7.0% | 0.34 | 150 ms | 100% | 0.36 | 0.0047 | 0% | no |
| sh10-voronoi | one-night | 10.0% | 0.54 | 400 ms | 100% | 0.21 | 0.0151 | 0% | no |
| g01-hex-grid | one-night | 12.7% | 0.18 | 50 ms | 100% | 0.43 | 0.0014 | 0% | no |
| g02-moire | one-night | 13.8% | 0.51 | 100 ms | 100% | 0.45 | 0.0121 | 0% | no |
| g03-starfield | one-night | 2.6% | 0.31 | 0 ms | 100% | 0.44 | 0.0005 | 0% | no |
| g04-tesseract | one-night | 18.2% | 0.22 | 0 ms | 75% | 0.28 | 0.0021 | 0% | no |
| g05-lattice | one-night | 13.5% | 0.67 | 83 ms | 100% | 0.32 | 0.0107 | 0% | no |
| g06-spiral | one-night | 13.6% | 0.30 | 483 ms | 75% | 0.39 | 0.0040 | 0% | no |
| g07-concentric | one-night | 17.1% | 0.11 | 50 ms | 100% | 0.18 | 0.0000 | 0% | no |
| g08-checker | one-night | 22.0% | 0.44 | 100 ms | 100% | 0.14 | 0.0155 | 0% | no |
| g09-triangles | one-night | 22.2% | 0.22 | 67 ms | 100% | 0.25 | 0.0026 | 0% | no |
| g10-wireframe | one-night | 16.6% | 0.20 | 500 ms | 100% | 0.36 | 0.0015 | 0% | no |
| t01-cells | one-night | 4.9% | 0.44 | 117 ms | 100% | 0.31 | 0.0008 | 0% | no |
| t02-coral | one-night | 7.0% | 0.54 | 67 ms | 100% | 0.40 | 0.0021 | 0% | no |
| t03-veins | one-night | 5.9% | 0.44 | 150 ms | 100% | 0.27 | 0.0009 | 0% | no |
| t04-moss | one-night | 7.8% | 0.55 | 100 ms | 100% | 0.46 | 0.0014 | 0% | no |
| t05-fluid | one-night | 7.8% | 0.54 | 100 ms | 100% | 0.32 | 0.0029 | 0% | no |
| t06-scanlines | one-night | 3.9% | 0.49 | 33 ms | 50% | 0.59 | 0.0159 | 0% | no |
| t07-rgb-shift | one-night | 5.4% | 0.17 | 500 ms | 50% | 0.27 | 0.0022 | 0% | no |
| t08-block-glitch | one-night | 3.6% | 0.51 | 417 ms | 100% | -0.07 | 0.0008 | 0% | no |
| t09-vhs | one-night | 6.5% | 0.51 | 67 ms | 100% | 0.63 | 0.0181 | 0% | no |
| t10-ghost | one-night | 15.8% | 0.59 | 0 ms | 75% | -0.09 | 0.0025 | 0% | no |

### Agudos

| Escena | Pista | Controlado | Real | Lag | Coverage | High corr | Jitter estático | Negro | Fade |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| b01-noise | silent-tears | 6.2% | 0.34 | 117 ms | 100% | 0.42 | 0.0006 | 0% | no |
| b02-osc | silent-tears | 6.8% | 0.35 | 450 ms | 100% | 0.13 | 0.0011 | 0% | no |
| b03-gradient | silent-tears | 4.8% | 0.54 | 500 ms | 100% | 0.63 | 0.0007 | 0% | no |
| b04-shape | silent-tears | 18.8% | 0.47 | 483 ms | 100% | 0.53 | 0.0005 | 0% | no |
| b05-voronoi | silent-tears | 6.2% | 0.25 | 17 ms | 100% | 0.15 | 0.0002 | 0% | no |
| r01-pulse | silent-tears | 35.4% | 0.57 | 150 ms | 100% | 0.30 | 0.0000 | 0% | no |
| r02-bars | silent-tears | 2.0% | 0.40 | 500 ms | 100% | 0.55 | 0.0007 | 0% | no |
| r03-rings | silent-tears | 4.4% | 0.35 | 50 ms | 100% | 0.18 | 0.0000 | 0% | no |
| r04-spectrum | silent-tears | 3.7% | 0.24 | 0 ms | 100% | 0.36 | 0.0009 | 0% | no |
| r05-soft-pulse | silent-tears | 4.9% | 0.68 | 500 ms | 100% | 0.52 | 0.0002 | 0% | no |
| r06-frequency-palette | silent-tears | 10.5% | 0.54 | 500 ms | 100% | 0.52 | 0.0004 | 0% | no |
| r07-soft-rings | silent-tears | 1.4% | 0.48 | 17 ms | 100% | 0.48 | 0.0001 | 0% | no |
| esfera | silent-tears | 32.3% | 0.44 | 167 ms | 100% | 0.11 | 0.0673 | 0% | no |
| esfera-ameba | silent-tears | 6.1% | 0.61 | 117 ms | 0% | 0.13 | 0.0156 | 0% | no |
| zozobra | silent-tears | 14.8% | 0.17 | 100 ms | 0% | 0.17 | 0.0008 | 0% | no |
| sinestesia | silent-tears | 8.0% | 0.53 | 417 ms | 100% | 0.09 | 0.0016 | 0% | no |
| albedo | silent-tears | 10.4% | 0.27 | 33 ms | 100% | 0.22 | 0.0007 | 0% | no |
| sosiego | silent-tears | 5.8% | 0.77 | 133 ms | 100% | 0.50 | 0.0043 | 0% | no |
| anhedonia | silent-tears | 15.6% | 0.51 | 467 ms | 100% | 0.45 | 0.0023 | 0% | no |
| anhelo | silent-tears | 2.2% | 0.37 | 150 ms | 100% | 0.34 | 0.0009 | 0% | no |
| saudade | silent-tears | 14.5% | 0.82 | 117 ms | 0% | -0.18 | 0.1276 | 0% | no |
| quiasmo | silent-tears | 11.6% | 0.58 | 133 ms | 100% | 0.49 | 0.0101 | 0% | no |
| epitafio | silent-tears | 6.0% | 0.52 | 200 ms | 100% | 0.36 | 0.0050 | 0% | no |
| reducto | silent-tears | 7.2% | 0.58 | 83 ms | 100% | 0.31 | 0.0237 | 0% | no |
| anastrofe | silent-tears | 14.4% | 0.45 | 83 ms | 100% | -0.24 | 0.0346 | 0% | no |
| patxi | silent-tears | 4.2% | 0.59 | 233 ms | 100% | 0.42 | 0.0073 | 0% | no |
| nebulosa-i | silent-tears | 16.0% | 0.56 | 133 ms | 100% | 0.38 | 0.0162 | 0% | no |
| nebulosa-ii | silent-tears | 5.3% | 0.25 | 50 ms | 0% | 0.15 | 0.0033 | 0% | no |
| nebulosa-iii | silent-tears | 3.3% | 0.56 | 467 ms | 0% | 0.26 | 0.0037 | 0% | no |
| hilos-de-seda | silent-tears | 6.5% | 0.80 | 400 ms | 100% | 0.45 | 0.0031 | 0% | no |
| vortice | silent-tears | 2.4% | 0.26 | 167 ms | 100% | 0.10 | 0.0012 | 0% | no |
| aurora | silent-tears | 6.6% | 0.34 | 500 ms | 100% | 0.42 | 0.0051 | 0% | no |
| vortice-de-sueno | silent-tears | 5.9% | 0.68 | 450 ms | 100% | 0.69 | 0.0036 | 0% | no |
| celulas-de-agua | silent-tears | 7.2% | 0.33 | 83 ms | 100% | 0.54 | 0.0011 | 0% | no |
| luz-polarizada | silent-tears | 4.8% | 0.41 | 67 ms | 100% | 0.59 | 0.0024 | 0% | no |
| eye-in-the-sky | silent-tears | 6.6% | 0.17 | 500 ms | 100% | 0.09 | 0.0014 | 0% | no |
| ee-1 | silent-tears | 8.1% | 0.33 | 67 ms | 100% | -0.27 | 0.0161 | 0% | no |
| onda-expansiva | silent-tears | 5.7% | 0.43 | 100 ms | 0% | -0.28 | 0.0325 | 0% | no |
| motivo-demoniaco | silent-tears | 13.4% | 0.45 | 217 ms | 100% | 0.46 | 0.0233 | 0% | no |
| noesis | silent-tears | 58.2% | 0.76 | 233 ms | 100% | 0.27 | 0.0002 | 0% | no |
| c02-chroma | silent-tears | 9.3% | 0.30 | 417 ms | 100% | 0.42 | 0.0003 | 0% | no |
| c03-tempo | silent-tears | 26.8% | 0.23 | 100 ms | 100% | 0.01 | 0.0003 | 0% | no |
| c04-synesthesia | silent-tears | 6.6% | 0.17 | 100 ms | 100% | 0.15 | 0.0003 | 0% | no |
| c05-spectrum-orbit | silent-tears | 6.9% | 0.32 | 500 ms | 100% | 0.38 | 0.0013 | 0% | no |
| c06-soft-bloom | silent-tears | 7.0% | 0.33 | 167 ms | 100% | 0.49 | 0.0002 | 0% | no |
| sh01-plasma | silent-tears | 4.8% | 0.57 | 133 ms | 100% | 0.50 | 0.0083 | 0% | no |
| sh02-tunnel | silent-tears | 24.0% | 0.21 | 0 ms | 100% | 0.40 | 0.0096 | 0% | no |
| sh03-julia | silent-tears | 9.2% | 0.41 | 500 ms | 100% | 0.43 | 0.0020 | 0% | no |
| sh04-metaballs | silent-tears | 4.1% | 0.62 | 83 ms | 100% | -0.05 | 0.0035 | 0% | no |
| sh05-fbm | silent-tears | 18.3% | 0.40 | 150 ms | 100% | 0.41 | 0.0043 | 0% | no |
| sh06-halftone | silent-tears | 7.2% | 0.61 | 67 ms | 100% | 0.29 | 0.0141 | 0% | no |
| sh07-mandelbrot | silent-tears | 4.4% | 0.58 | 83 ms | 0% | 0.37 | 0.0061 | 0% | no |
| sh08-raymarch | silent-tears | 3.1% | 0.70 | 83 ms | 100% | 0.34 | 0.0035 | 0% | no |
| sh09-kaleido | silent-tears | 8.2% | 0.43 | 133 ms | 100% | 0.43 | 0.0053 | 0% | no |
| sh10-voronoi | silent-tears | 10.3% | 0.44 | 83 ms | 100% | 0.31 | 0.0162 | 0% | no |
| g01-hex-grid | silent-tears | 13.4% | 0.21 | 433 ms | 100% | 0.30 | 0.0014 | 0% | no |
| g02-moire | silent-tears | 14.3% | 0.41 | 133 ms | 100% | 0.53 | 0.0144 | 0% | no |
| g03-starfield | silent-tears | 2.6% | 0.36 | 67 ms | 100% | 0.40 | 0.0006 | 0% | no |
| g04-tesseract | silent-tears | 17.3% | 0.52 | 400 ms | 100% | 0.23 | 0.0027 | 0% | no |
| g05-lattice | silent-tears | 13.9% | 0.53 | 167 ms | 100% | 0.53 | 0.0111 | 0% | no |
| g06-spiral | silent-tears | 10.0% | 0.65 | 117 ms | 100% | 0.41 | 0.0047 | 0% | no |
| g07-concentric | silent-tears | 16.5% | 0.25 | 133 ms | 100% | 0.16 | 0.0000 | 0% | no |
| g08-checker | silent-tears | 22.8% | 0.42 | 133 ms | 100% | 0.47 | 0.0212 | 0% | no |
| g09-triangles | silent-tears | 21.7% | 0.28 | 500 ms | 100% | 0.15 | 0.0032 | 0% | no |
| g10-wireframe | silent-tears | 16.7% | 0.71 | 300 ms | 100% | 0.48 | 0.0014 | 0% | no |
| t01-cells | silent-tears | 5.9% | 0.47 | 167 ms | 100% | 0.40 | 0.0009 | 0% | no |
| t02-coral | silent-tears | 7.8% | 0.48 | 167 ms | 100% | 0.43 | 0.0017 | 0% | no |
| t03-veins | silent-tears | 4.7% | 0.38 | 150 ms | 100% | 0.45 | 0.0009 | 0% | no |
| t04-moss | silent-tears | 8.6% | 0.46 | 133 ms | 100% | 0.30 | 0.0020 | 0% | no |
| t05-fluid | silent-tears | 7.9% | 0.75 | 150 ms | 100% | 0.33 | 0.0039 | 0% | no |
| t06-scanlines | silent-tears | 4.9% | 0.65 | 100 ms | 100% | 0.43 | 0.0197 | 0% | no |
| t07-rgb-shift | silent-tears | 5.0% | 0.49 | 33 ms | 100% | 0.57 | 0.0027 | 0% | no |
| t08-block-glitch | silent-tears | 2.9% | 0.50 | 483 ms | 100% | 0.51 | 0.0008 | 0% | no |
| t09-vhs | silent-tears | 6.5% | 0.73 | 100 ms | 100% | 0.55 | 0.0199 | 0% | no |
| t10-ghost | silent-tears | 8.5% | 0.25 | 83 ms | 100% | 0.33 | 0.0039 | 0% | no |
| b01-noise | distant-memory | 6.5% | -0.10 | 183 ms | 100% | -0.20 | 0.0006 | 0% | no |
| b02-osc | distant-memory | 5.0% | 0.37 | 300 ms | 100% | 0.42 | 0.0010 | 0% | no |
| b03-gradient | distant-memory | 2.0% | 0.19 | 133 ms | 100% | 0.04 | 0.0002 | 0% | no |
| b04-shape | distant-memory | 18.1% | 0.13 | 400 ms | 0% | 0.19 | 0.0005 | 0% | no |
| b05-voronoi | distant-memory | 7.2% | 0.25 | 450 ms | 0% | 0.48 | 0.0002 | 0% | no |
| r01-pulse | distant-memory | 35.4% | 0.00 | 0 ms | 0% | 0.00 | 0.0000 | 0% | no |
| r02-bars | distant-memory | 2.0% | 0.89 | 117 ms | 100% | 0.61 | 0.0008 | 0% | no |
| r03-rings | distant-memory | 4.4% | 0.18 | 483 ms | 100% | 0.13 | 0.0000 | 6% | no |
| r04-spectrum | distant-memory | 3.0% | 0.53 | 133 ms | 100% | 0.40 | 0.0008 | 0% | no |
| r05-soft-pulse | distant-memory | 4.2% | 0.41 | 383 ms | 100% | 0.66 | 0.0001 | 0% | no |
| r06-frequency-palette | distant-memory | 9.5% | 0.34 | 500 ms | 0% | 0.63 | 0.0004 | 0% | no |
| r07-soft-rings | distant-memory | 1.1% | 0.36 | 150 ms | 100% | 0.32 | 0.0000 | 0% | no |
| esfera | distant-memory | 38.9% | 0.35 | 150 ms | 100% | 0.18 | 0.0777 | 0% | no |
| esfera-ameba | distant-memory | 6.8% | 0.70 | 350 ms | 0% | 0.70 | 0.0047 | 0% | no |
| zozobra | distant-memory | 14.5% | 0.18 | 500 ms | 0% | 0.06 | 0.0014 | 0% | no |
| sinestesia | distant-memory | 6.2% | 0.08 | 83 ms | 0% | 0.02 | 0.0025 | 3% | no |
| albedo | distant-memory | 8.2% | 0.40 | 150 ms | 100% | 0.18 | 0.0006 | 0% | no |
| sosiego | distant-memory | 5.4% | 0.72 | 83 ms | 100% | 0.36 | 0.0041 | 0% | no |
| anhedonia | distant-memory | 14.8% | 0.76 | 117 ms | 100% | 0.48 | 0.0026 | 0% | no |
| anhelo | distant-memory | 1.2% | 0.87 | 150 ms | 100% | 0.52 | 0.0013 | 0% | no |
| saudade | distant-memory | 13.7% | 0.68 | 217 ms | 100% | 0.63 | 0.1271 | 0% | no |
| quiasmo | distant-memory | 11.0% | 0.52 | 150 ms | 100% | 0.34 | 0.0124 | 0% | no |
| epitafio | distant-memory | 6.5% | 0.84 | 183 ms | 100% | 0.51 | 0.0079 | 0% | no |
| reducto | distant-memory | 7.2% | 0.50 | 150 ms | 100% | 0.33 | 0.0214 | 0% | no |
| anastrofe | distant-memory | 9.7% | -0.41 | 500 ms | 0% | -0.44 | 0.0329 | 0% | no |
| patxi | distant-memory | 7.3% | 0.04 | 150 ms | 100% | -0.18 | 0.0014 | 0% | no |
| nebulosa-i | distant-memory | 21.8% | 0.50 | 500 ms | 100% | 0.50 | 0.0255 | 0% | no |
| nebulosa-ii | distant-memory | 11.6% | 0.81 | 233 ms | 100% | 0.49 | 0.0032 | 0% | no |
| nebulosa-iii | distant-memory | 3.7% | 0.83 | 317 ms | 100% | 0.61 | 0.0045 | 0% | no |
| hilos-de-seda | distant-memory | 9.9% | 0.79 | 267 ms | 100% | 0.53 | 0.0033 | 0% | no |
| vortice | distant-memory | 2.2% | -0.00 | 400 ms | 0% | -0.10 | 0.0013 | 0% | no |
| aurora | distant-memory | 12.9% | 0.79 | 167 ms | 100% | 0.54 | 0.0050 | 0% | no |
| vortice-de-sueno | distant-memory | 6.4% | 0.83 | 100 ms | 100% | 0.68 | 0.0043 | 0% | no |
| celulas-de-agua | distant-memory | 6.9% | 0.15 | 500 ms | 100% | 0.25 | 0.0018 | 0% | no |
| luz-polarizada | distant-memory | 4.8% | 0.61 | 150 ms | 100% | 0.26 | 0.0029 | 0% | no |
| eye-in-the-sky | distant-memory | 7.1% | 0.53 | 500 ms | 100% | 0.63 | 0.0014 | 0% | no |
| ee-1 | distant-memory | 6.0% | 0.90 | 117 ms | 100% | 0.70 | 0.0142 | 0% | no |
| onda-expansiva | distant-memory | 2.5% | 0.18 | 133 ms | 100% | -0.02 | 0.0166 | 0% | no |
| motivo-demoniaco | distant-memory | 14.1% | 0.50 | 167 ms | 100% | 0.40 | 0.0131 | 0% | no |
| noesis | distant-memory | 63.1% | 0.23 | 100 ms | 100% | 0.32 | 0.0002 | 0% | no |
| c02-chroma | distant-memory | 7.3% | 0.13 | 417 ms | 100% | 0.26 | 0.0003 | 0% | no |
| c03-tempo | distant-memory | 23.8% | -0.19 | 500 ms | 0% | -0.30 | 0.0003 | 0% | no |
| c04-synesthesia | distant-memory | 8.1% | 0.05 | 400 ms | 100% | 0.12 | 0.0004 | 0% | no |
| c05-spectrum-orbit | distant-memory | 7.0% | 0.72 | 133 ms | 100% | 0.56 | 0.0011 | 0% | no |
| c06-soft-bloom | distant-memory | 5.8% | 0.52 | 50 ms | 100% | 0.46 | 0.0001 | 0% | no |
| sh01-plasma | distant-memory | 5.4% | 0.42 | 83 ms | 100% | 0.33 | 0.0086 | 0% | no |
| sh02-tunnel | distant-memory | 23.7% | 0.75 | 133 ms | 100% | 0.55 | 0.0088 | 0% | no |
| sh03-julia | distant-memory | 8.1% | 0.82 | 100 ms | 100% | 0.56 | 0.0006 | 0% | no |
| sh04-metaballs | distant-memory | 5.5% | 0.83 | 133 ms | 100% | 0.52 | 0.0041 | 0% | no |
| sh05-fbm | distant-memory | 14.1% | 0.72 | 83 ms | 100% | 0.66 | 0.0037 | 0% | no |
| sh06-halftone | distant-memory | 5.4% | 0.46 | 67 ms | 100% | 0.30 | 0.0080 | 0% | no |
| sh07-mandelbrot | distant-memory | 4.3% | 0.78 | 167 ms | 100% | 0.54 | 0.0036 | 0% | no |
| sh08-raymarch | distant-memory | 2.3% | 0.83 | 100 ms | 100% | 0.60 | 0.0031 | 0% | no |
| sh09-kaleido | distant-memory | 6.1% | 0.34 | 67 ms | 100% | 0.44 | 0.0048 | 0% | no |
| sh10-voronoi | distant-memory | 10.4% | 0.65 | 83 ms | 100% | 0.40 | 0.0175 | 0% | no |
| g01-hex-grid | distant-memory | 12.2% | 0.18 | 483 ms | 100% | 0.11 | 0.0015 | 0% | no |
| g02-moire | distant-memory | 13.6% | 0.83 | 117 ms | 100% | 0.51 | 0.0126 | 0% | no |
| g03-starfield | distant-memory | 2.5% | 0.75 | 133 ms | 100% | 0.66 | 0.0007 | 0% | no |
| g04-tesseract | distant-memory | 17.3% | 0.24 | 133 ms | 100% | 0.23 | 0.0022 | 0% | no |
| g05-lattice | distant-memory | 14.1% | 0.57 | 350 ms | 100% | 0.69 | 0.0115 | 0% | no |
| g06-spiral | distant-memory | 12.3% | 0.53 | 167 ms | 100% | 0.29 | 0.0039 | 0% | no |
| g07-concentric | distant-memory | 15.1% | 0.28 | 367 ms | 0% | 0.26 | 0.0000 | 0% | no |
| g08-checker | distant-memory | 22.4% | 0.80 | 133 ms | 100% | 0.54 | 0.0175 | 0% | no |
| g09-triangles | distant-memory | 22.1% | 0.26 | 67 ms | 100% | 0.44 | 0.0029 | 0% | no |
| g10-wireframe | distant-memory | 16.6% | 0.15 | 383 ms | 0% | 0.38 | 0.0014 | 0% | no |
| t01-cells | distant-memory | 5.2% | 0.51 | 83 ms | 100% | 0.58 | 0.0008 | 0% | no |
| t02-coral | distant-memory | 9.1% | 0.64 | 167 ms | 100% | 0.67 | 0.0017 | 0% | no |
| t03-veins | distant-memory | 6.4% | 0.65 | 167 ms | 100% | 0.71 | 0.0011 | 0% | no |
| t04-moss | distant-memory | 8.4% | 0.43 | 500 ms | 0% | 0.57 | 0.0012 | 0% | no |
| t05-fluid | distant-memory | 7.0% | 0.63 | 133 ms | 100% | 0.56 | 0.0027 | 0% | no |
| t06-scanlines | distant-memory | 4.7% | 0.39 | 500 ms | 100% | 0.54 | 0.0173 | 0% | no |
| t07-rgb-shift | distant-memory | 5.3% | 0.39 | 100 ms | 100% | 0.52 | 0.0028 | 0% | no |
| t08-block-glitch | distant-memory | 5.3% | 0.37 | 133 ms | 100% | 0.18 | 0.0014 | 0% | no |
| t09-vhs | distant-memory | 7.8% | 0.59 | 100 ms | 100% | 0.52 | 0.0231 | 0% | no |
| t10-ghost | distant-memory | 9.8% | 0.30 | 133 ms | 100% | -0.05 | 0.0032 | 0% | no |
| b01-noise | one-night | 6.7% | 0.47 | 167 ms | 100% | 0.54 | 0.0008 | 0% | no |
| b02-osc | one-night | 6.7% | 0.32 | 167 ms | 100% | 0.36 | 0.0012 | 0% | no |
| b03-gradient | one-night | 1.8% | 0.11 | 0 ms | 75% | 0.22 | 0.0001 | 0% | no |
| b04-shape | one-night | 16.7% | 0.18 | 0 ms | 100% | 0.27 | 0.0005 | 0% | no |
| b05-voronoi | one-night | 5.7% | 0.57 | 50 ms | 75% | -0.02 | 0.0002 | 0% | no |
| r01-pulse | one-night | 35.4% | 0.61 | 83 ms | 75% | 0.13 | 0.0000 | 0% | no |
| r02-bars | one-night | 4.0% | 0.49 | 83 ms | 100% | -0.01 | 0.0007 | 0% | no |
| r03-rings | one-night | 4.4% | 0.41 | 183 ms | 100% | 0.33 | 0.0000 | 5% | no |
| r04-spectrum | one-night | 4.0% | 0.56 | 83 ms | 100% | 0.37 | 0.0007 | 0% | no |
| r05-soft-pulse | one-night | 4.5% | 0.29 | 500 ms | 75% | 0.54 | 0.0001 | 0% | no |
| r06-frequency-palette | one-night | 6.7% | 0.41 | 500 ms | 75% | 0.73 | 0.0003 | 0% | no |
| r07-soft-rings | one-night | 1.5% | 0.05 | 117 ms | 100% | 0.28 | 0.0001 | 0% | no |
| esfera | one-night | 32.0% | 0.53 | 450 ms | 50% | 0.49 | 0.0502 | 0% | no |
| esfera-ameba | one-night | 11.9% | -0.24 | 0 ms | 75% | 0.66 | 0.0134 | 0% | no |
| zozobra | one-night | 15.1% | 0.36 | 33 ms | 75% | 0.00 | 0.0018 | 0% | no |
| sinestesia | one-night | 5.6% | 0.50 | 67 ms | 100% | 0.14 | 0.0011 | 0% | no |
| albedo | one-night | 10.6% | 0.28 | 83 ms | 75% | 0.18 | 0.0006 | 0% | no |
| sosiego | one-night | 5.8% | 0.10 | 0 ms | 100% | 0.24 | 0.0037 | 0% | no |
| anhedonia | one-night | 14.3% | 0.77 | 33 ms | 75% | -0.04 | 0.0021 | 0% | no |
| anhelo | one-night | 2.7% | 0.50 | 100 ms | 100% | 0.09 | 0.0011 | 0% | no |
| saudade | one-night | 14.3% | 0.55 | 83 ms | 50% | 0.62 | 0.1342 | 0% | no |
| quiasmo | one-night | 10.7% | 0.29 | 50 ms | 75% | 0.33 | 0.0080 | 0% | no |
| epitafio | one-night | 5.3% | 0.40 | 150 ms | 75% | 0.08 | 0.0053 | 0% | no |
| reducto | one-night | 7.7% | 0.25 | 0 ms | 75% | 0.26 | 0.0189 | 0% | no |
| anastrofe | one-night | 15.6% | 0.36 | 117 ms | 75% | 0.14 | 0.0207 | 0% | no |
| patxi | one-night | 3.8% | 0.12 | 0 ms | 100% | 0.18 | 0.0010 | 0% | no |
| nebulosa-i | one-night | 17.3% | 0.41 | 0 ms | 100% | 0.70 | 0.0096 | 0% | no |
| nebulosa-ii | one-night | 9.7% | 0.62 | 67 ms | 100% | 0.15 | 0.0028 | 0% | no |
| nebulosa-iii | one-night | 3.9% | 0.83 | 67 ms | 75% | 0.08 | 0.0031 | 0% | no |
| hilos-de-seda | one-night | 9.5% | 0.58 | 50 ms | 75% | 0.13 | 0.0030 | 0% | no |
| vortice | one-night | 3.1% | 0.61 | 33 ms | 50% | -0.13 | 0.0011 | 0% | no |
| aurora | one-night | 9.7% | 0.53 | 100 ms | 100% | 0.05 | 0.0051 | 0% | no |
| vortice-de-sueno | one-night | 5.6% | 0.36 | 67 ms | 100% | 0.70 | 0.0029 | 0% | no |
| celulas-de-agua | one-night | 7.9% | 0.20 | 0 ms | 100% | -0.08 | 0.0009 | 0% | no |
| luz-polarizada | one-night | 5.0% | 0.37 | 50 ms | 100% | 0.22 | 0.0021 | 0% | no |
| eye-in-the-sky | one-night | 7.3% | 0.46 | 483 ms | 50% | 0.12 | 0.0013 | 0% | no |
| ee-1 | one-night | 8.2% | 0.62 | 50 ms | 100% | 0.36 | 0.0199 | 0% | no |
| onda-expansiva | one-night | 3.5% | 0.72 | 67 ms | 75% | -0.08 | 0.0228 | 0% | no |
| motivo-demoniaco | one-night | 10.5% | 0.21 | 0 ms | 100% | 0.24 | 0.0035 | 0% | no |
| noesis | one-night | 51.9% | 0.55 | 0 ms | 75% | -0.03 | 0.0001 | 0% | no |
| c02-chroma | one-night | 9.7% | 0.43 | 400 ms | 50% | 0.20 | 0.0003 | 0% | no |
| c03-tempo | one-night | 30.1% | 0.76 | 100 ms | 75% | 0.12 | 0.0004 | 0% | no |
| c04-synesthesia | one-night | 8.2% | 0.38 | 217 ms | 75% | 0.03 | 0.0004 | 0% | no |
| c05-spectrum-orbit | one-night | 5.2% | 0.41 | 500 ms | 75% | 0.70 | 0.0010 | 0% | no |
| c06-soft-bloom | one-night | 5.6% | 0.49 | 83 ms | 100% | 0.34 | 0.0001 | 0% | no |
| sh01-plasma | one-night | 5.2% | 0.19 | 83 ms | 100% | 0.41 | 0.0082 | 0% | no |
| sh02-tunnel | one-night | 24.0% | 0.51 | 67 ms | 100% | 0.19 | 0.0072 | 0% | no |
| sh03-julia | one-night | 8.1% | 0.47 | 50 ms | 100% | 0.05 | 0.0015 | 0% | no |
| sh04-metaballs | one-night | 3.1% | -0.24 | 0 ms | 75% | 0.62 | 0.0020 | 0% | no |
| sh05-fbm | one-night | 11.9% | 0.39 | 67 ms | 75% | 0.57 | 0.0027 | 0% | no |
| sh06-halftone | one-night | 6.2% | 0.41 | 500 ms | 100% | 0.57 | 0.0076 | 0% | no |
| sh07-mandelbrot | one-night | 4.6% | 0.43 | 50 ms | 100% | 0.20 | 0.0028 | 0% | no |
| sh08-raymarch | one-night | 2.3% | 0.17 | 0 ms | 75% | 0.38 | 0.0030 | 0% | no |
| sh09-kaleido | one-night | 9.0% | 0.39 | 67 ms | 75% | 0.52 | 0.0050 | 0% | no |
| sh10-voronoi | one-night | 9.4% | 0.30 | 133 ms | 100% | 0.24 | 0.0127 | 0% | no |
| g01-hex-grid | one-night | 13.5% | 0.22 | 0 ms | 75% | 0.06 | 0.0013 | 0% | no |
| g02-moire | one-night | 13.9% | 0.43 | 100 ms | 100% | 0.10 | 0.0113 | 0% | no |
| g03-starfield | one-night | 2.7% | 0.47 | 500 ms | 50% | 0.74 | 0.0006 | 0% | no |
| g04-tesseract | one-night | 18.3% | 0.31 | 67 ms | 100% | 0.10 | 0.0023 | 0% | no |
| g05-lattice | one-night | 13.0% | 0.40 | 500 ms | 100% | 0.75 | 0.0076 | 0% | no |
| g06-spiral | one-night | 8.1% | 0.11 | 250 ms | 100% | 0.27 | 0.0036 | 0% | no |
| g07-concentric | one-night | 17.6% | 0.44 | 167 ms | 100% | 0.18 | 0.0000 | 0% | no |
| g08-checker | one-night | 19.7% | 0.51 | 100 ms | 100% | 0.05 | 0.0103 | 0% | no |
| g09-triangles | one-night | 21.7% | 0.32 | 83 ms | 100% | 0.32 | 0.0029 | 0% | no |
| g10-wireframe | one-night | 16.7% | 0.37 | 500 ms | 75% | 0.11 | 0.0017 | 0% | no |
| t01-cells | one-night | 5.1% | 0.49 | 117 ms | 100% | 0.25 | 0.0007 | 0% | no |
| t02-coral | one-night | 6.9% | 0.38 | 67 ms | 100% | 0.47 | 0.0017 | 0% | no |
| t03-veins | one-night | 5.3% | 0.38 | 117 ms | 100% | 0.70 | 0.0008 | 0% | no |
| t04-moss | one-night | 8.9% | 0.42 | 100 ms | 75% | 0.69 | 0.0013 | 0% | no |
| t05-fluid | one-night | 7.5% | 0.39 | 67 ms | 100% | 0.56 | 0.0028 | 0% | no |
| t06-scanlines | one-night | 4.0% | 0.44 | 500 ms | 50% | 0.72 | 0.0167 | 0% | no |
| t07-rgb-shift | one-night | 4.8% | 0.20 | 0 ms | 100% | 0.21 | 0.0021 | 0% | no |
| t08-block-glitch | one-night | 3.7% | 0.38 | 50 ms | 100% | -0.09 | 0.0012 | 0% | no |
| t09-vhs | one-night | 7.0% | 0.48 | 50 ms | 50% | 0.80 | 0.0192 | 0% | no |
| t10-ghost | one-night | 11.2% | 0.47 | 100 ms | 100% | 0.17 | 0.0031 | 0% | no |

## Limitaciones

- La correlación en tiempo real es ruidosa: el movimiento de una escena incluye animación propia (`time`, `osc`, feedback) que no depende del bajo. Por eso la aceptación principal usa la prueba controlada, que inyecta la envolvente real del stem a 60 Hz.
- La prueba controlada no reproduce el audio dentro del navegador: usa la verdad del stem y el mismo objeto `ENGINE` que ve la UI. La prueba en tiempo real sí reproduce el mix real y mide latencia/cobertura.
- SwiftShader y la lectura del canvas pueden introducir un frame de retraso; se descarta el primer frame y se busca el mejor lag de 0–500 ms.
- Demucs puede dejar bleed del bajo en la mezcla; la correlación del motor con el stem aislado no es 1.0.
- Los valores absolutos dependen de la pista, la ventana y la máquina. El baseline se guarda para detectar regresiones relativas.

## Archivos

- `tools/backtest-scenes-sync.js` — pipeline.
- `docs/scene-benchmark/results.json` — resultados completos.
- `docs/scene-benchmark/results.csv` — tabla plana generada localmente (no versionada).
- `test/fixtures/scene-benchmark-baseline.json` — baseline de regresión.
- `test/scene-benchmark.test.js` — test de regresión.

