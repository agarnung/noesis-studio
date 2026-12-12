# Auditoría de interfaz — Noesis Studio

Revisión del frontend con capturas reales a 1600×1000, 1600×900 y 1600×800.
Objetivo: que el panel derecho se vea completo sin scroll, que los controles sean
legibles y que el flujo de escenas/patches sea claro.

## Implementado en esta pasada

- **Panel Audio sin scroll**: 2 columnas de motor a partir de 900 px de alto y
  3 columnas en pantallas bajas; CQT + onda siempre visibles.
- **Sliders cuadrados más grandes**: pista de 8 px, thumb de 18 px, hover/focus y
  separación vertical suficiente para no tapar etiquetas.
- **Preset activo por defecto**: `Equilibrado` aparece pulsado al cargar y se
  desactiva al mover un slider a mano.
- **Placeholders**: rejilla y texto “Sin señal / Sin onda” cuando no hay audio.
- **Exportar/Importar patch** en la pestaña Visual, además de Aplicar y Recargar.
- **Tooltips y `aria-label`** en sliders, botones, campos, presets, canvas y badges.
- **Plegar/desplegar todas las carpetas** desde la cabecera de Escenas.
- **Etiqueta de audio correcta**: no muestra “audio no encontrado” hasta que el
  usuario intenta reproducir; sin audio muestra “sin audio”.
- **Escena**: se eliminó el botón duplicado “Exportar copia”; queda
  “Descargar escena” (Ctrl+S).
- **Motor**: AGC lento por banda y foco de bandas; los presets ahora cambian
  las bandas que realmente consumen las escenas.
- **Backtest real** con audios de Last Window y métricas FFT + CQT.
- **Atajo 1–9 eliminado**; se mantienen `R`, `Espacio`, `Ctrl+S`, `Ctrl+Enter` y `P`.

## Prioridad alta (recomendado)

1. **Previews animadas**: 75 WebP animados pueden consumir CPU/memoria. Añadir
   un toggle “Animar previews” o animar solo al hover, con póster estático.
2. **Live sin stop**: “Micrófono / live” debería alternar a “Detener live” y
   liberar las pistas al pulsar de nuevo. Hoy vuelve a pedir permiso.
3. **Selector de dispositivo de entrada**: usar `enumerateDevices()` y un `<select>`
   para elegir micrófono/interfaz, no solo el dispositivo por defecto.
4. **Puerta de ruido ajustable**: exponer umbral/hold además del highpass y el
   compresor; útil en salas ruidosas y guitarras con ruido de fondo.
5. **Controles avanzados**: mover CQT bins/ciclos y pitch mín/máx a un grupo
   “Avanzado” plegable para reducir la densidad del panel Motor.
6. **Ayuda de atajos**: overlay con `?` y lista de teclas; el `stage-hint`
   debería ocultarse solo tras unos segundos.
7. **Búsqueda de escenas**: botón “limpiar” y estado vacío cuando no hay
   resultados.
8. **Cabeceras de carpeta sticky** al hacer scroll en la lista de escenas.
9. **Accesibilidad**: subir el mínimo tipográfico a 10.5–11 px; revisar contraste
   de textos `--muted` pequeños; añadir `aria-label` a los controles restantes.
10. **Móvil**: el inspector desaparece por completo por debajo de 900 px; añadir
    un bottom sheet o pestaña deslizante para Audio/Visual/Escena/HUD.

## Prioridad media

- Añadir **drag & drop** de audio y de escenas JSON.
- Añadir **reset** de la escena a sus valores originales (además del preset).
- Añadir **favoritos/recientes** en la lista de escenas.
- Añadir **medidor de clipping** y **peak hold** en el HUD.
- Añadir **nombre de archivo/duración** junto al transporte.
- Añadir **confirmación** antes de grabar si ya hay una grabación activa.
- Añadir **tiempo transcurrido de grabación** en el botón Grabar.
- Añadir **prefers-reduced-motion**: desactivar animaciones de previews y
  transiciones para usuarios sensibles.
- Añadir **cache de previews** con `Cache-Control` y versionado de assets.

## Quitar o simplificar

- Eliminar la duplicidad “Guardar JSON / Exportar copia” (ya hecho).
- Eliminar el atajo 1–9 (ya hecho).
- Evitar el texto permanente del `stage-hint`; moverlo a ayuda contextual.
- Evitar mezclar controles básicos y avanzados en la misma rejilla.
- Evitar tooltips nativos duplicados en el mismo control (label + input);
  dejar uno claro y consistente.

## Mantener

- 75 escenas en 8 carpetas con previews WebP y plegado global.
- **Onsets por clic**: interruptor en el panel Audio. Activado, el clic izquierdo sobre
  el lienzo genera un impulso que sustituye a las bandas y onsets del audio: la escena
  responde al clic, no a la canción. Desactivado, vuelve la reactividad del audio. El audio
  sigue sonando y se graba. Se recuerda entre sesiones y se alterna con **O**.
- **Modal Acerca de**: licencia GPL-3.0, autoría, descargo de responsabilidad y enlaces
  a repositorio, Buy Me a Coffee, Hydra, web del proyecto, YouTube y GitHub.
- **Pantalla completa**: botón **Pantalla** o tecla **F**; oculta topbar, escenas,
  inspector, transporte y overlays, y la escena ocupa todo el navegador con cursor oculto.
  Salir con **F** o **Esc**.
- **Persistencia**: el preset del motor y el estado de onsets por clic se guardan en
  `localStorage`.
- Sliders cuadrados, panel con scroll y **8 presets** visibles, incluidos **Subgraves** (20–120 Hz) y **Brillo** (4–20 kHz).
- Exportar/Importar patch y exportar escena JSON.
- Suavizado de impulsos, highpass/compressor live y presets de frecuencia.
- Tests 46/46, UI e2e (modal, fullscreen, persistencia y atajos) y comprobación de reactividad 75/75.
