#!/usr/bin/env node
/*
 * Generates the scene library, grouped in folders:
 *
 *   scenes/basics/    one-idea scenes (noise, osc, gradient…)
 *   scenes/rhythm/    kick / bass / onset / spectrum scenes
 *   scenes/spheres/   sphere and 3D scenes
 *   scenes/songs/     the original song patches
 *   scenes/complete/  CQT + wavelet + tempo + chroma scenes
 *
 * Each scene gets `folder`, `folderOrder` and `preview` (docs/previews/<id>.webp).
 * Run `node tools/generate-previews.js` to create the animated WebP previews.
 *
 * Usage: node tools/generate-scenes.js
 */
"use strict";

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const scenesDir = path.join(root, "scenes");

const FOLDERS = {
  basics: { title: "básicas", order: 0 },
  rhythm: { title: "ritmo", order: 1 },
  spheres: { title: "esferas", order: 2 },
  songs: { title: "canciones", order: 3 },
  complete: { title: "completas", order: 4 },
  shaders: { title: "shaders", order: 5 },
  geometry: { title: "geometría", order: 6 },
  textures: { title: "texturas", order: 7 }
};

const SPEED_PARAM = {
  speed: { type: "range", min: 0, max: 2, step: 0.01, value: 0.4, label: "Velocidad" }
};

const SCENES = [
  // --- basics -------------------------------------------------------------
  { file: "basics/b01-noise.js", id: "b01-noise", title: "Ruido base", folder: "basics", tags: ["simple", "noise"] },
  { file: "basics/b02-osc.js", id: "b02-osc", title: "Oscilador", folder: "basics", tags: ["simple", "osc"] },
  { file: "basics/b03-gradient.js", id: "b03-gradient", title: "Gradiente", folder: "basics", tags: ["simple", "gradient"] },
  { file: "basics/b04-shape.js", id: "b04-shape", title: "Forma", folder: "basics", tags: ["simple", "shape"] },
  { file: "basics/b05-voronoi.js", id: "b05-voronoi", title: "Voronoi", folder: "basics", tags: ["simple", "voronoi"] },

  // --- rhythm -------------------------------------------------------------
  { file: "rhythm/r01-pulse.js", id: "r01-pulse", title: "Pulso", folder: "rhythm", tags: ["ritmo", "kick"] },
  { file: "rhythm/r02-bars.js", id: "r02-bars", title: "Barras de bajo", folder: "rhythm", tags: ["ritmo", "bass"] },
  { file: "rhythm/r03-rings.js", id: "r03-rings", title: "Anillos de onset", folder: "rhythm", tags: ["ritmo", "onset"] },
  { file: "rhythm/r04-spectrum.js", id: "r04-spectrum", title: "Espectro", folder: "rhythm", tags: ["ritmo", "cqt"] },
  { file: "rhythm/r05-soft-pulse.js", id: "r05-soft-pulse", title: "Pulso suave", folder: "rhythm", tags: ["ritmo", "smooth"], params: SPEED_PARAM },
  { file: "rhythm/r06-frequency-palette.js", id: "r06-frequency-palette", title: "Paleta por frecuencia", folder: "rhythm", tags: ["ritmo", "color", "frecuencia"], params: SPEED_PARAM },
  { file: "rhythm/r07-soft-rings.js", id: "r07-soft-rings", title: "Anillos suaves", folder: "rhythm", tags: ["ritmo", "smooth", "onset"], params: SPEED_PARAM },

  // --- spheres ------------------------------------------------------------
  { file: "patch13.js", id: "esfera", title: "Esfera", folder: "spheres", tags: ["sphere", "bass"] },
  { file: "patch14.js", id: "esfera-ameba", title: "Esfera ameba", folder: "spheres", tags: ["sphere", "bass"] },
  { file: "patchZozobra.js", id: "zozobra", title: "Zozobra", folder: "spheres", audio: "zozobra.wav", tags: ["sphere", "bass"] },

  // --- songs --------------------------------------------------------------
  { file: "patchSinestesia.js", id: "sinestesia", title: "Sinestesia", folder: "songs", audio: "sinestesia.wav", tags: ["bass", "noise", "feedback"] },
  { file: "patchAlbedo.js", id: "albedo", title: "Albedo", folder: "songs", audio: "albedo.wav", tags: ["voronoi", "bass"] },
  { file: "patchSosiego.js", id: "sosiego", title: "Sosiego", folder: "songs", audio: "sosiego.wav", tags: ["ambient", "bass"] },
  { file: "patchAnhedonia.js", id: "anhedonia", title: "Anhedonia", folder: "songs", audio: "anhedonia.wav", tags: ["bass", "pixelate"] },
  { file: "patchAnhelo.js", id: "anhelo", title: "Anhelo", folder: "songs", audio: "anhelo.wav", tags: ["bass", "blend"] },
  { file: "patchSaudade.js", id: "saudade", title: "Saudade", folder: "songs", audio: "saudade.wav", tags: ["voronoi", "feedback"] },
  { file: "patchQuiasmo.js", id: "quiasmo", title: "Quiasmo", folder: "songs", audio: "quiasmo.wav", tags: ["voronoi", "feedback"] },
  { file: "patchEpitafio.js", id: "epitafio", title: "Epitafio", folder: "songs", audio: "epitafio.wav", tags: ["voronoi", "bass"] },
  { file: "patchReducto.js", id: "reducto", title: "Reducto", folder: "songs", audio: "reducto.wav", tags: ["voronoi", "time"] },
  { file: "patchAnastrofe.js", id: "anastrofe", title: "Anástrofe", folder: "songs", audio: "anastrofe.wav", tags: ["noise", "feedback"] },
  { file: "patxi.js", id: "patxi", title: "Patxi", folder: "songs", audio: "patxi.wav", tags: ["grain", "bass"] },

  // --- classic / experimental ---------------------------------------------
  { file: "patch01.js", id: "nebulosa-i", title: "Nebulosa I", folder: "basics", tags: ["noise", "bass"] },
  { file: "patch02.js", id: "nebulosa-ii", title: "Nebulosa II", folder: "basics", tags: ["noise", "bass"] },
  { file: "patch03.js", id: "nebulosa-iii", title: "Nebulosa III", folder: "basics", tags: ["noise", "sub"] },
  { file: "patch04.js", id: "hilos-de-seda", title: "Hilos de seda", folder: "basics", tags: ["osc", "bass"] },
  { file: "patch05.js", id: "vortice", title: "Vórtice", folder: "basics", tags: ["osc", "bass"] },
  { file: "patch06.js", id: "aurora", title: "Aurora", folder: "basics", tags: ["noise", "sub"] },
  { file: "patch07.js", id: "vortice-de-sueno", title: "Vórtice de sueño", folder: "basics", tags: ["shape", "mid"] },
  { file: "patch08.js", id: "celulas-de-agua", title: "Células de agua", folder: "basics", tags: ["voronoi"] },
  { file: "patch09.js", id: "luz-polarizada", title: "Luz polarizada", folder: "basics", tags: ["osc", "bass"] },
  { file: "patch10.js", id: "eye-in-the-sky", title: "Eye in the Sky", folder: "basics", tags: ["hydra", "classic"] },
  { file: "patch11.js", id: "ee-1", title: "EE-1", folder: "basics", tags: ["hydra", "classic"] },
  { file: "patch12.js", id: "onda-expansiva", title: "Onda expansiva", folder: "basics", tags: ["voronoi"] },
  { file: "patch15.js", id: "motivo-demoniaco", title: "Motivo demoníaco", folder: "basics", tags: ["osc", "speed"] },

  // --- complete -----------------------------------------------------------
  { file: "patchNoesis.js", id: "noesis", title: "Noesis (CQT + wavelet)", folder: "complete", audio: "noesis.wav", tags: ["cqt", "wavelet", "onset"], params: {
    speed: { type: "range", min: 0, max: 2, step: 0.01, value: 0.4, label: "Velocidad" },
    bassDrive: { type: "range", min: 0, max: 2, step: 0.01, value: 1, label: "Empuje de bajo" },
    hueArc: { type: "range", min: 0, max: 1, step: 0.01, value: 0.65, label: "Arco de color" },
    feedback: { type: "range", min: 0, max: 0.99, step: 0.01, value: 0.92, label: "Feedback" },
    kickMask: { type: "checkbox", value: true, label: "Máscara por golpe" }
  } },
  { file: "complete/c02-chroma.js", id: "c02-chroma", title: "Croma", folder: "complete", tags: ["chroma", "key"], params: SPEED_PARAM },
  { file: "complete/c03-tempo.js", id: "c03-tempo", title: "Tempo", folder: "complete", tags: ["bpm", "beat"], params: SPEED_PARAM },
  { file: "complete/c04-synesthesia.js", id: "c04-synesthesia", title: "Sinestesia viva", folder: "complete", tags: ["pitch", "color"], params: SPEED_PARAM },
  { file: "complete/c05-spectrum-orbit.js", id: "c05-spectrum-orbit", title: "Órbita espectral", folder: "complete", tags: ["spectrum", "orbit"], params: SPEED_PARAM },
  { file: "complete/c06-soft-bloom.js", id: "c06-soft-bloom", title: "Bloom suave", folder: "complete", tags: ["chroma", "bands", "smooth"], params: SPEED_PARAM },

  // --- shaders (custom GLSL) -----------------------------------------------
  { file: "shaders/sh01-plasma.js", id: "sh01-plasma", title: "Plasma GLSL", folder: "shaders", tags: ["shader", "glsl", "plasma", "bass"] },
  { file: "shaders/sh02-tunnel.js", id: "sh02-tunnel", title: "Túnel GLSL", folder: "shaders", tags: ["shader", "glsl", "tunnel", "bass"] },
  { file: "shaders/sh03-julia.js", id: "sh03-julia", title: "Julia GLSL", folder: "shaders", tags: ["shader", "glsl", "julia", "fractal"] },
  { file: "shaders/sh04-metaballs.js", id: "sh04-metaballs", title: "Metaballs GLSL", folder: "shaders", tags: ["shader", "glsl", "metaballs", "organic"] },
  { file: "shaders/sh05-fbm.js", id: "sh05-fbm", title: "FBM GLSL", folder: "shaders", tags: ["shader", "glsl", "fbm", "noise"] },
  { file: "shaders/sh06-halftone.js", id: "sh06-halftone", title: "Semitono GLSL", folder: "shaders", tags: ["shader", "glsl", "halftone", "print"] },
  { file: "shaders/sh07-mandelbrot.js", id: "sh07-mandelbrot", title: "Mandelbrot GLSL", folder: "shaders", tags: ["shader", "glsl", "mandelbrot", "fractal"] },
  { file: "shaders/sh08-raymarch.js", id: "sh08-raymarch", title: "Raymarch GLSL", folder: "shaders", tags: ["shader", "glsl", "raymarch", "3d"] },
  { file: "shaders/sh09-kaleido.js", id: "sh09-kaleido", title: "Kaleido GLSL", folder: "shaders", tags: ["shader", "glsl", "kaleidoscope"] },
  { file: "shaders/sh10-voronoi.js", id: "sh10-voronoi", title: "Voronoi GLSL", folder: "shaders", tags: ["shader", "glsl", "voronoi"] },

  // --- geometry ------------------------------------------------------------
  { file: "geometry/g01-hex-grid.js", id: "g01-hex-grid", title: "Rejilla hexagonal", folder: "geometry", tags: ["geometría", "hex", "grid", "bass"] },
  { file: "geometry/g02-moire.js", id: "g02-moire", title: "Muaré", folder: "geometry", tags: ["geometría", "moire", "rings"] },
  { file: "geometry/g03-starfield.js", id: "g03-starfield", title: "Campo de estrellas", folder: "geometry", tags: ["geometría", "stars", "voronoi"] },
  { file: "geometry/g04-tesseract.js", id: "g04-tesseract", title: "Tesseracto", folder: "geometry", tags: ["geometría", "cube", "recursive"] },
  { file: "geometry/g05-lattice.js", id: "g05-lattice", title: "Retícula", folder: "geometry", tags: ["geometría", "lattice", "grid"] },
  { file: "geometry/g06-spiral.js", id: "g06-spiral", title: "Espiral", folder: "geometry", tags: ["geometría", "spiral"] },
  { file: "geometry/g07-concentric.js", id: "g07-concentric", title: "Concéntricos", folder: "geometry", tags: ["geometría", "rings", "onset"] },
  { file: "geometry/g08-checker.js", id: "g08-checker", title: "Tablero", folder: "geometry", tags: ["geometría", "checker"] },
  { file: "geometry/g09-triangles.js", id: "g09-triangles", title: "Triángulos", folder: "geometry", tags: ["geometría", "triangles"] },
  { file: "geometry/g10-wireframe.js", id: "g10-wireframe", title: "Malla de alambre", folder: "geometry", tags: ["geometría", "wireframe"] },

  // --- textures ------------------------------------------------------------
  { file: "textures/t01-cells.js", id: "t01-cells", title: "Células", folder: "textures", tags: ["textura", "cells", "feedback"] },
  { file: "textures/t02-coral.js", id: "t02-coral", title: "Coral", folder: "textures", tags: ["textura", "coral", "organic"] },
  { file: "textures/t03-veins.js", id: "t03-veins", title: "Venas", folder: "textures", tags: ["textura", "veins", "voronoi"] },
  { file: "textures/t04-moss.js", id: "t04-moss", title: "Musgo", folder: "textures", tags: ["textura", "moss", "noise"] },
  { file: "textures/t05-fluid.js", id: "t05-fluid", title: "Fluido", folder: "textures", tags: ["textura", "fluid", "feedback"] },
  { file: "textures/t06-scanlines.js", id: "t06-scanlines", title: "Líneas de barrido", folder: "textures", tags: ["textura", "scanlines", "vhs"] },
  { file: "textures/t07-rgb-shift.js", id: "t07-rgb-shift", title: "Desplazamiento RGB", folder: "textures", tags: ["textura", "rgb", "glitch"] },
  { file: "textures/t08-block-glitch.js", id: "t08-block-glitch", title: "Glitch de bloques", folder: "textures", tags: ["textura", "glitch", "pixelate"] },
  { file: "textures/t09-vhs.js", id: "t09-vhs", title: "VHS", folder: "textures", tags: ["textura", "vhs", "feedback"] },
  { file: "textures/t10-ghost.js", id: "t10-ghost", title: "Estela fantasma", folder: "textures", tags: ["textura", "feedback", "ghost"] }
];

function sceneFor(song) {
  const folder = FOLDERS[song.folder];
  const scene = {
    id: song.id,
    title: song.title,
    version: 1,
    folder: song.folder,
    folderTitle: folder.title,
    folderOrder: folder.order,
    tags: song.tags || [],
    visual: { file: `patches/${song.file}` },
    preview: `docs/previews/${song.id}.webp`,
    engine: {}
  };
  if (song.audio) scene.audio = song.audio;
  if (song.params) scene.params = song.params;
  return scene;
}

function clean() {
  if (!fs.existsSync(scenesDir)) return;
  for (const entry of fs.readdirSync(scenesDir)) {
    if (entry.endsWith(".json") && entry !== "index.json") {
      fs.unlinkSync(path.join(scenesDir, entry));
    }
  }
  for (const folder of Object.keys(FOLDERS)) {
    const dir = path.join(scenesDir, folder);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
  }
}

function main() {
  if (!fs.existsSync(scenesDir)) fs.mkdirSync(scenesDir, { recursive: true });
  clean();
  const files = [];
  SCENES.forEach((song) => {
    const dir = path.join(scenesDir, song.folder);
    const file = `${song.id}.json`;
    fs.writeFileSync(
      path.join(dir, file),
      `${JSON.stringify(sceneFor(song), null, 2)}\n`
    );
    files.push(`${song.folder}/${file}`);
  });
  fs.writeFileSync(
    path.join(scenesDir, "index.json"),
    `${JSON.stringify({ version: 2, folders: FOLDERS, scenes: files }, null, 2)}\n`
  );
  console.log(`Generated ${files.length} scenes in ${scenesDir}`);
}

main();
