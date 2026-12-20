#!/usr/bin/env node
/*
 * Render docs/SCENE-BENCHMARK.md and test/fixtures/scene-benchmark-baseline.json
 * from docs/scene-benchmark/results.json.
 *
 * Usage:
 *   node tools/report-scene-benchmark.js
 */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const RESULTS = path.join(ROOT, "docs", "scene-benchmark", "results.json");
const BEFORE = path.join(ROOT, "docs", "scene-benchmark", "before.json");
const MD = path.join(ROOT, "docs", "SCENE-BENCHMARK.md");
const BASELINE = path.join(ROOT, "test", "fixtures", "scene-benchmark-baseline.json");

const LABELS = {
  balanced: "Equilibrado", soft: "Suave", punch: "Punch",
  bass: "Graves", treble: "Agudos", voice: "Voz"
};

const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
const median = (a) => {
  if (!a.length) return 0;
  const s = a.slice().sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) * 0.5;
};
const fmt = (v, d = 2) => Number(v || 0).toFixed(d);
const pct = (v, d = 1) => `${(Number(v || 0) * 100).toFixed(d)}%`;
const key = (r) => `${r.track}/${r.scene}/${r.preset}`;

function summarise(rows, presets) {
  const byPreset = {};
  presets.forEach((preset) => {
    const list = rows.filter((r) => r.preset === preset);
    const positive = list.filter((r) => r.controlledBassCorr >= 0.01).length;
    byPreset[preset] = {
      scenes: list.length,
      controlledPositiveFrac: list.length ? positive / list.length : 0,
      realPositiveFrac: list.length ? list.filter((r) => r.bassCorr >= 0.15).length / list.length : 0,
      bassStepMean: mean(list.map((r) => r.bassStep)),
      onsetStepMean: mean(list.map((r) => r.onsetStep)),
      bassCorrMean: mean(list.map((r) => r.bassCorr)),
      bassCorrMedian: median(list.map((r) => r.bassCorr)),
      bassCoverageMean: mean(list.map((r) => r.bassCoverage)),
      highCorrMean: mean(list.map((r) => r.highCorr)),
      highStepMean: mean(list.map((r) => r.highStep)),
      highCoverageMean: mean(list.map((r) => r.highCoverage)),
      midCorrMean: mean(list.map((r) => r.midCorr)),
      engineBassCorrMean: mean(list.map((r) => r.engineBassCorr)),
      engineBassEnvCorrMean: mean(list.map((r) => r.engineBassEnvCorr)),
      staticJitterMean: mean(list.map((r) => r.staticJitter)),
      staticFadeCount: list.filter((r) => r.staticFade).length,
      fadeCount: list.filter((r) => r.fadeToBlack).length,
      lagMean: mean(list.filter((r) => r.bassCorr > 0.1).map((r) => r.bassLagMs)),
      lagMedian: median(list.filter((r) => r.bassCorr > 0.1).map((r) => r.bassLagMs)),
      blackFracMean: mean(list.map((r) => r.blackFrac))
    };
  });
  return { byPreset };
}

function sceneScores(rows, scenes) {
  return scenes.map((scene) => {
    const list = rows.filter((r) => r.scene === scene.id);
    return {
      id: scene.id,
      title: scene.title,
      folder: scene.folder || "",
      controlled: mean(list.map((r) => r.controlledBassCorr)),
      real: mean(list.map((r) => r.bassCorr)),
      jitter: mean(list.map((r) => r.staticJitter)),
      fade: list.some((r) => r.staticFade),
      black: mean(list.map((r) => r.blackFrac)),
      coverage: mean(list.map((r) => r.bassCoverage))
    };
  });
}

function loadBefore() {
  if (!fs.existsSync(BEFORE)) return null;
  return JSON.parse(fs.readFileSync(BEFORE, "utf8"));
}

function beforeAfter(before, rows) {
  if (!before || !Array.isArray(before.rows)) return [];
  const afterByKey = new Map(rows.map((r) => [key(r), r]));
  const out = [];
  before.rows.forEach((b) => {
    const a = afterByKey.get(key(b));
    if (!a) return;
    out.push({
      track: b.track,
      scene: b.scene,
      preset: b.preset,
      beforeBass: b.bassCorr,
      afterBass: a.bassEnvCorr,
      beforeJitter: b.jitter,
      afterJitter: a.staticJitter,
      beforeLag: b.bassLagMs,
      afterLag: a.bassLagMs
    });
  });
  return out;
}

function verdicts(report, summary) {
  const b = summary.byPreset.balanced;
  const g = summary.byPreset.bass;
  const t = summary.byPreset.treble;
  const rows = report.rows;
  const fade = rows.filter((r) => r.staticFade).length;
  const lagValues = rows.filter((r) => r.bassCorr > 0.1).map((r) => r.bassLagMs);
  const medianLag = median(lagValues);
  const engine = mean(rows.map((r) => r.engineBassEnvCorr));
  const jitter = mean(rows.map((r) => r.staticJitter));
  return [
    { name: "≥80 % de escenas con respuesta clara al bajo (controlado)", pass: b.controlledPositiveFrac >= 0.8, value: pct(b.controlledPositiveFrac) },
    { name: "Sin fades a negro permanentes", pass: fade === 0, value: `${fade}` },
    { name: "Graves mejora la respuesta controlada al bajo", pass: g.bassStepMean > b.bassStepMean && g.controlledPositiveFrac >= b.controlledPositiveFrac - 0.05, value: `${fmt(g.bassStepMean, 4)} vs ${fmt(b.bassStepMean, 4)}` },
    { name: "Agudos mejora la respuesta a agudos", pass: t.highCorrMean >= b.highCorrMean, value: `${fmt(t.highCorrMean)} vs ${fmt(b.highCorrMean)}` },
    { name: "Jitter estático bajo (< 0.02)", pass: jitter < 0.02, value: fmt(jitter, 4) },
    { name: "Latencia mediana < 150 ms", pass: medianLag < 150, value: `${fmt(medianLag, 0)} ms` },
    { name: "Motor sigue la envolvente de bajo (r ≥ 0.75)", pass: engine >= 0.75, value: fmt(engine, 3) }
  ];
}

function trackStats(rows) {
  return Array.from(new Set(rows.map((r) => r.track))).map((track) => {
    const list = rows.filter((r) => r.track === track);
    const lag = median(list.filter((r) => r.bassCorr > 0.1).map((r) => r.bassLagMs));
    return {
      track,
      scenes: new Set(list.map((r) => r.scene)).size,
      controlled: mean(list.map((r) => r.controlledBassCorr)),
      real: mean(list.map((r) => r.bassCorr)),
      coverage: mean(list.map((r) => r.bassCoverage)),
      black: mean(list.map((r) => r.blackFrac)),
      fades: list.filter((r) => r.staticFade).length,
      lag,
      engine: mean(list.map((r) => r.engineBassEnvCorr))
    };
  });
}

function main() {
  const report = JSON.parse(fs.readFileSync(RESULTS, "utf8"));
  const presets = report.meta.presets;
  const referenceTrack = report.meta.tracks.includes("one-night") ? "one-night" : report.meta.tracks[0];
  const reference = report.rows.filter((r) => r.track === referenceTrack);
  const summary = summarise(reference, presets);
  const tracks = trackStats(report.rows);
  const scenes = Array.from(new Map(reference.map((r) => [r.scene, { id: r.scene, title: r.title, folder: r.folder }])).values());
  const scores = sceneScores(reference, scenes);
  const worst = scores.slice().sort((a, b) => a.controlled - b.controlled).slice(0, 10);
  const best = scores.slice().sort((a, b) => b.controlled - a.controlled).slice(0, 10);
  const before = loadBefore();
  const deltas = beforeAfter(before, reference);
  const checks = verdicts({ rows: reference }, summary);

  const lines = [];
  lines.push("# Scene ↔ audio sync benchmark");
  lines.push("");
  lines.push(`Generado: ${report.meta.generatedAt}`);
  lines.push("");
  lines.push(`Pistas: ${report.meta.tracks.join(", ")} · ${report.meta.seconds}s · offset ${report.meta.start}s · presets: ${presets.map((p) => LABELS[p] || p).join(", ")} · escenas: ${report.meta.scenes}.`);
  lines.push("");
  lines.push("## Metodología");
  lines.push("");
  lines.push("1. Demucs (`htdemucs`) separa `bass.wav` y `drums.wav`; si el manifest de Last Window ya tiene stems se reutilizan. No se versiona audio.");
  lines.push("2. `ffmpeg` decodifica la misma ventana temporal del mix, el bajo y la batería a mono f32 @ 44.1 kHz.");
  lines.push("3. La verdad de referencia se calcula a 60 Hz: envolvente RMS y de banda 40–160 Hz del bajo, onsets de bajo (flujo de energía), onsets de bombo (30–120 Hz) y caja (200–1200 Hz), y envolvente de agudos 2–8 kHz del mix.");
  lines.push("4. Chrome headless (`--mute-audio`) reproduce el mix real. En cada `requestAnimationFrame` se captura el canvas (32×32) y el estado vivo de `ENGINE` en el mismo instante.");
  lines.push("5. Además se ejecuta una prueba controlada: se congela el tiempo de Hydra y se inyectan los valores reales de bajo/onset del stem en `ENGINE` a 60 Hz, de modo que la respuesta de la escena se mide sin el ruido de la animación propia ni del reloj del navegador.");
  lines.push("6. Correlación cruzada entre el movimiento visual (diferencia de frames) y la actividad de bajo (envolvente + onsets), buscando lags de 0–500 ms. Cobertura = porcentaje de onsets con respuesta visual en una ventana de 350 ms. Jitter estático = energía de alta frecuencia con entrada constante. Fade = luminancia final < 4 con luminancia inicial > 18.");
  lines.push("");
  lines.push("## Comandos");
  lines.push("");
  lines.push("```bash");
  lines.push("npm run benchmark:scenes -- --tracks=one-night --seconds=3 \\");
  lines.push("  --presets=balanced,bass,treble");
  lines.push("npm run benchmark:scenes -- --mode=controlled --scenes=b04-shape,noesis");
  lines.push("```");
  lines.push("");
  lines.push(`## Criterios de aceptación (pista de referencia: ${referenceTrack})`);
  lines.push("");
  lines.push("| Criterio | Resultado | Estado |");
  lines.push("| --- | --- | :---: |");
  checks.forEach((c) => lines.push(`| ${c.name} | ${c.value} | ${c.pass ? "PASS" : "FAIL"} |`));
  lines.push("");
  lines.push("## Cobertura multipista");
  lines.push("");
  lines.push("| Pista | Escenas | Controlado | Real | Coverage | Negro | Fades | Latencia | Motor (env.) |");
  lines.push("| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
  tracks.forEach((t) => lines.push(`| ${t.track} | ${t.scenes} | ${pct(t.controlled)} | ${pct(t.real)} | ${pct(t.coverage)} | ${pct(t.black, 0)} | ${t.fades} | ${fmt(t.lag, 0)} ms | ${fmt(t.engine, 3)} |`));
  lines.push("");
  lines.push("## Resumen por preset");
  lines.push("");
  lines.push("| Preset | Controlado positivo | Real positivo | Bass corr real | Bass coverage | High step | High corr | Jitter estático | Fades | Latencia mediana | Motor (env.) |");
  lines.push("| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
  presets.forEach((preset) => {
    const p = summary.byPreset[preset];
    lines.push(`| ${LABELS[preset] || preset} | ${pct(p.controlledPositiveFrac)} | ${pct(p.realPositiveFrac)} | ${fmt(p.bassCorrMean)} | ${pct(p.bassCoverageMean)} | ${fmt(p.highStepMean, 4)} | ${fmt(p.highCorrMean)} | ${fmt(p.staticJitterMean, 4)} | ${p.staticFadeCount} | ${fmt(p.lagMedian, 0)} ms | ${fmt(p.engineBassEnvCorrMean, 3)} |`);
  });
  lines.push("");
  if (deltas.length) {
    lines.push("## Antes / después (escenas medidas en ambos backtests)");
    lines.push("");
    lines.push("El “antes” usa la métrica antigua (correlación solo con envolvente y jitter sin normalizar). El “después” usa la correlación con envolvente+onsets y la prueba controlada.");
    lines.push("");
    lines.push("| Escena | Preset | Bass antes | Bass después | Jitter antes | Jitter después (estático) | Lag después |");
    lines.push("| --- | --- | ---: | ---: | ---: | ---: | ---: |");
    deltas.slice(0, 30).forEach((d) => {
      lines.push(`| ${d.scene} | ${LABELS[d.preset] || d.preset} | ${fmt(d.beforeBass)} | ${fmt(d.afterBass)} | ${fmt(d.beforeJitter, 3)} | ${fmt(d.afterJitter, 3)} | ${fmt(d.afterLag, 0)} ms |`);
    });
    lines.push("");
  }
  lines.push("## Peores escenas (respuesta controlada media)");
  lines.push("");
  lines.push("| Escena | Carpeta | Controlado | Real | Coverage | Jitter estático | Negro | Fade |");
  lines.push("| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |");
  worst.forEach((r) => lines.push(`| ${r.title} (${r.id}) | ${r.folder} | ${pct(r.controlled)} | ${fmt(r.real)} | ${pct(r.coverage, 0)} | ${fmt(r.jitter, 4)} | ${pct(r.black, 0)} | ${r.fade ? "sí" : "no"} |`));
  lines.push("");
  lines.push("## Mejores escenas");
  lines.push("");
  lines.push("| Escena | Carpeta | Controlado | Real | Coverage |");
  lines.push("| --- | --- | ---: | ---: | ---: |");
  best.forEach((r) => lines.push(`| ${r.title} (${r.id}) | ${r.folder} | ${pct(r.controlled)} | ${fmt(r.real)} | ${pct(r.coverage, 0)} |`));
  lines.push("");
  lines.push("## Detalle por escena y preset");
  lines.push("");
  presets.forEach((preset) => {
    lines.push(`### ${LABELS[preset] || preset}`);
    lines.push("");
    lines.push("| Escena | Pista | Controlado | Real | Lag | Coverage | High corr | Jitter estático | Negro | Fade |");
    lines.push("| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |");
    report.rows.filter((r) => r.preset === preset).forEach((r) => {
      lines.push(`| ${r.scene} | ${r.track} | ${pct(r.controlledBassCorr)} | ${fmt(r.bassCorr)} | ${fmt(r.bassLagMs, 0)} ms | ${pct(r.bassCoverage, 0)} | ${fmt(r.highCorr)} | ${fmt(r.staticJitter, 4)} | ${pct(r.blackFrac, 0)} | ${r.fadeToBlack ? "sí" : "no"} |`);
    });
    lines.push("");
  });
  lines.push("## Limitaciones");
  lines.push("");
  lines.push("- La correlación en tiempo real es ruidosa: el movimiento de una escena incluye animación propia (`time`, `osc`, feedback) que no depende del bajo. Por eso la aceptación principal usa la prueba controlada, que inyecta la envolvente real del stem a 60 Hz.");
  lines.push("- La prueba controlada no reproduce el audio dentro del navegador: usa la verdad del stem y el mismo objeto `ENGINE` que ve la UI. La prueba en tiempo real sí reproduce el mix real y mide latencia/cobertura.");
  lines.push("- SwiftShader y la lectura del canvas pueden introducir un frame de retraso; se descarta el primer frame y se busca el mejor lag de 0–500 ms.");
  lines.push("- Demucs puede dejar bleed del bajo en la mezcla; la correlación del motor con el stem aislado no es 1.0.");
  lines.push("- Los valores absolutos dependen de la pista, la ventana y la máquina. El baseline se guarda para detectar regresiones relativas.");
  lines.push("");
  lines.push("## Archivos");
  lines.push("");
  lines.push("- `tools/backtest-scenes-sync.js` — pipeline.");
  lines.push("- `docs/scene-benchmark/results.json` — resultados completos.");
  lines.push("- `docs/scene-benchmark/results.csv` — tabla plana generada localmente (no versionada).");
  lines.push("- `test/fixtures/scene-benchmark-baseline.json` — baseline de regresión.");
  lines.push("- `test/scene-benchmark.test.js` — test de regresión.");
  lines.push("");

  fs.writeFileSync(MD, `${lines.join("\n")}\n`);

  const baseline = {
    meta: {
      generatedAt: report.meta.generatedAt,
      tracks: report.meta.tracks,
      seconds: report.meta.seconds,
      presets,
      scenes: report.meta.scenes
    },
    byPreset: summary.byPreset,
    rows: Object.fromEntries(report.rows.map((r) => [key(r), {
      controlledBassCorr: r.controlledBassCorr,
      bassCorr: r.bassCorr,
      bassStep: r.bassStep,
      onsetStep: r.onsetStep,
      staticJitter: r.staticJitter,
      staticFade: r.staticFade,
      highCorr: r.highCorr
    }]))
  };
  fs.writeFileSync(BASELINE, `${JSON.stringify(baseline, null, 2)}\n`);
  console.log(`MD: ${MD}`);
  console.log(`baseline: ${BASELINE}`);
}

main();
