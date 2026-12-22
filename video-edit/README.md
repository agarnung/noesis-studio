# Noesis Studio — vídeo explicativo

Vídeo extenso inspirado en el formato del vídeo de Basscribe: slides 1920×1080,
narración TTS, capturas reales del estudio, clips con ffmpeg, tono de sala y subtítulos.

## Contenido

29 slides:

1. Intro y promesa.
2. Problema: parches rotos, visuales a tirones y ruido.
3. Producto: motor, biblioteca y estudio.
4. Arquitectura en tres capas.
5. Pipeline de audio a Hydra.
6. FFT y bandas.
7. CQT.
8. Wavelets.
9. Onset, tempo y voz.
10. Croma y tonalidad.
11. Suavizado, AGC, foco y presets.
12. Biblioteca de 75 escenas en 8 carpetas.
12B. Shaders GLSL propios y geometría/texturas.
13. Editor, parámetros y patch.
14. Galería de visuales.
15. Micrófono y ruido.
15B. Onsets por clic: el clic sustituye bandas y onsets de la canción.
16. Grabación sincronizada.
17. Backtest con Last Window.
18. Diagnóstico: el motor medía, la escena no.
19. Método: Demucs, ffmpeg, Chrome headless y captura en rAF.
20. Prueba controlada: congelar Hydra e inyectar el stem.
21. Métricas y umbrales de aceptación.
22. Antes/después por escena y preset.
23. Correcciones de motor y escenas.
24. Límites y siguiente paso.
25. Resultados: Graves sube el bajo.
26. Tests, compatibilidad y límites.
27. Roadmap y cierre.

## Generar

```bash
cd video-edit
python3 -m venv .venv
.venv/bin/pip install edge-tts playwright
.venv/bin/python build_video.py
```

Salida:

- `slides.html`
- `shots/*.png`
- `audio/*.mp3`
- `clips/*.mp4`
- `noesis-demo.mp4`
- `noesis-demo.srt`

## Requisitos

- `ffmpeg` y `ffprobe`
- Google Chrome en `/usr/bin/google-chrome`
- Voz `es-MX-JorgeNeural` (edge-tts)
- Conexión a Internet para generar la voz

## Notas

- La duración objetivo es ≈ 20 min; el vídeo final queda en 20:04.
- Las capturas se toman de `docs/screenshots` y `docs/previews`.
- El tono de sala es ruido marrón a muy bajo volumen.
- Si se cambia el guion, hay que borrar `audio/` y volver a ejecutar.

## Vídeo promocional

`build_promo.py` monta un corte corto (≈1:40) para YouTube, Reddit, Mastodon
y LinkedIn. El montaje usa capturas reales del Studio y del canvas en `docs/promo/`,
narración TTS (`es-MX-JorgeNeural`), zoompan y ffmpeg.

```bash
cd video-edit
.venv/bin/python build_promo.py --force
```

Salida:

- `video-edit/noesis-promo.mp4` (no se versiona por tamaño)
- `video-edit/noesis-promo.srt`
- `video-edit/promo-slides.html` (generado)
- `video-edit/promo/` (audio, capturas y clips intermedios, ignorado)

Las capturas se generan antes con:

```bash
node tools/capture-promo.js
```

Ese script guarda en `docs/promo/` las capturas del Studio, los stills del
canvas y un GIF de Sinestesia. El GIF y los PNG sí se versionan; los MP4 no.
