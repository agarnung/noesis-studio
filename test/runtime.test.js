"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { SceneRuntime, resolveParams } = require("../src/scene/runtime.js");

function fakeEngine() {
  return {
    features: { bands: {}, onset: {} },
    config: {},
    initialized: false,
    mode: "idle",
    audioEl: null,
    audioCtx: null,
    setConfig() {},
    setGate() {},
    start() {}
  };
}

test("resolveParams extracts control values", () => {
  const values = resolveParams({
    speed: { type: "range", value: 0.4 },
    kick: { type: "checkbox", value: true }
  });
  assert.deepEqual(values, { speed: 0.4, kick: true });
});

test("SceneRuntime applies inline code, params and exports a scene", async () => {
  globalThis.__noesisSceneRan = false;
  const runtime = new SceneRuntime({ engine: fakeEngine() });
  const scene = {
    id: "test",
    title: "Test",
    engine: {},
    visual: { code: "globalThis.__noesisSceneRan = true;" },
    params: { speed: { type: "range", value: 0.5 } }
  };
  await runtime.load(scene);
  assert.equal(runtime.lastError, null);
  assert.equal(globalThis.__noesisSceneRan, true);
  assert.equal(runtime.getParam("speed"), 0.5);
  runtime.setParam("speed", 0.9);
  assert.equal(globalThis.SCENE_PARAMS.speed, 0.9);
  runtime.scene.__thumb = "data:image/jpeg;base64,AAAA";
  const exported = runtime.exportScene({ title: "Exported" });
  assert.equal(exported.title, "Exported");
  assert.equal(exported.__thumb, undefined);
  assert.equal(exported.visual.code, "globalThis.__noesisSceneRan = true;");
  assert.equal(exported.params.speed.value, 0.9);
});

test("SceneRuntime reports syntax errors without throwing", async () => {
  const runtime = new SceneRuntime({ engine: fakeEngine() });
  const result = runtime.apply("this is not valid javascript (");
  assert.equal(result.ok, false);
  assert.ok(runtime.lastError);
});
