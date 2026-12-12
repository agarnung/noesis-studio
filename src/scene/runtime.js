/*
 * NoesisSceneRuntime — load, reset and hot-apply scenes.
 *
 * A scene is plain JSON:
 *
 * {
 *   "id": "sinestesia",
 *   "title": "Sinestesia",
 *   "audio": "sinestesia.wav",
 *   "engine": { "fftSize": 8192, "features": { "cqt": { … } } },
 *   "visual": { "file": "patches/patchSinestesia.js" },
 *   "params": {
 *     "bassGain": { "type": "range", "min": 0, "max": 5, "step": 0.01, "value": 2.5 }
 *   }
 * }
 *
 * `visual.file` is fetched, or `visual.code` is used directly. Both are
 * evaluated in global scope with the compatibility layer installed, so any
 * legacy patch works without edits.
 */
(function (global) {
  "use strict";

  function merge(base, extra) {
    if (!extra) return base;
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    Object.keys(extra).forEach((key) => {
      const value = extra[key];
      if (
        value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        base &&
        typeof base[key] === "object" &&
        !Array.isArray(base[key])
      ) {
        out[key] = merge(base[key], value);
      } else {
        out[key] = value;
      }
    });
    return out;
  }

  function resolveParams(params) {
    const values = {};
    if (!params) return values;
    Object.keys(params).forEach((name) => {
      const def = params[name];
      if (def && typeof def === "object" && "value" in def) values[name] = def.value;
      else values[name] = def;
    });
    return values;
  }

  class SceneRuntime {
    constructor(options) {
      const o = options || {};
      this.engine = o.engine;
      this.hydra = o.hydra || null;
      this.canvas = o.canvas || null;
      this.scene = null;
      this.code = "";
      this.params = {};
      this.lastError = null;
      this._listeners = new Map();
      this._generation = 0;
    }

    on(event, cb) {
      if (!this._listeners.has(event)) this._listeners.set(event, new Set());
      this._listeners.get(event).add(cb);
      return () => this.off(event, cb);
    }

    off(event, cb) {
      const set = this._listeners.get(event);
      if (set) set.delete(cb);
    }

    emit(event, payload) {
      const set = this._listeners.get(event);
      if (!set) return;
      set.forEach((cb) => {
        try {
          cb(payload);
        } catch (err) {
          if (global.console) console.error(err);
        }
      });
    }

    _resetHydra() {
      if (typeof global.hush === "function") {
        try {
          global.hush();
        } catch (err) {
          // Ignore: Hydra may not be ready yet.
        }
      }
      global.speed = 1;
      global.rot = 0;
      if (this.engine) {
        this.engine.setGate(this._defaultGate());
      }
    }

    _defaultGate() {
      const engine = this.engine;
      return () => {
        if (!engine || !engine.initialized) return false;
        if (engine.mode === "file") return engine.audioEl ? !engine.audioEl.paused : false;
        return engine.audioCtx ? engine.audioCtx.state === "running" : false;
      };
    }

    async _readCode(scene) {
      if (scene.visual && typeof scene.visual.code === "string") return scene.visual.code;
      if (scene.visual && scene.visual.file) {
        const response = await fetch(scene.visual.file, { cache: "no-store" });
        if (!response.ok) throw new Error(`No se pudo cargar ${scene.visual.file} (${response.status})`);
        return response.text();
      }
      return "";
    }

    async load(scene) {
      if (!scene) throw new Error("Escena vacía");
      this.scene = scene;
      this.params = resolveParams(scene.params);
      this._generation += 1;
      const generation = this._generation;

      if (global.NoesisCompat) global.NoesisCompat.install(this.engine);
      this._resetHydra();

      if (scene.engine && this.engine) this.engine.setConfig(scene.engine);

      global.SCENE = scene;
      global.SCENE_PARAMS = this.params;
      global.param = (name, fallback) => (
        typeof this.params[name] !== "undefined" ? this.params[name] : fallback
      );

      const code = await this._readCode(scene);
      if (generation !== this._generation) return; // a newer load won
      this.code = code;
      this.apply(code);
      this.emit("load", scene);
      return scene;
    }

    async reload() {
      if (!this.scene) return;
      const scene = Object.assign({}, this.scene);
      if (this.scene.visual && this.scene.visual.file && !this.scene.visual.code) {
        scene.visual = Object.assign({}, this.scene.visual);
      }
      await this.load(scene);
    }

    apply(code) {
      this.lastError = null;
      try {
        // Old patches assign to undeclared globals (speed, rot…) and
        // declare local consts, so a plain Function keeps them scoped.
        // eslint-disable-next-line no-new-func
        const fn = new Function(code);
        fn();
        this.emit("apply", { ok: true, code });
        return { ok: true };
      } catch (err) {
        this.lastError = err;
        if (global.console) console.error("Error applying scene:", err);
        this.emit("apply", { ok: false, error: err, code });
        return { ok: false, error: err };
      }
    }

    setParam(name, value) {
      this.params[name] = value;
      if (global.SCENE_PARAMS) global.SCENE_PARAMS[name] = value;
      this.emit("param", { name, value });
    }

    getParam(name, fallback) {
      return typeof this.params[name] !== "undefined" ? this.params[name] : fallback;
    }

    /** Build a serialisable scene object from the current state. */
    exportScene(overrides) {
      const base = this.scene ? JSON.parse(JSON.stringify(this.scene)) : { id: "custom", title: "Custom" };
      delete base.__thumb;
      const visual = Object.assign({}, base.visual, { code: this.code });
      if (visual.file) delete visual.file;
      const scene = Object.assign(base, { visual }, overrides || {});
      if (scene.params) {
        Object.keys(scene.params).forEach((name) => {
          const def = scene.params[name];
          if (def && typeof def === "object" && "value" in def && name in this.params) {
            def.value = this.params[name];
          }
        });
      }
      return scene;
    }
  }

  const API = { SceneRuntime, merge, resolveParams };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (global) global.NoesisSceneRuntime = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
