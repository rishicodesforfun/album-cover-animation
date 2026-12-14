import { mountThemeToggle, themeToggle } from "./theme.js";
import {
  makeLayer,
  maxLayers,
  wholeLayerId,
  maskFromAlpha,
  serializeLayers,
  readLayers,
  imageKey,
} from "../engine/layers.js";
import { createSelection } from "./element-selection.js";
import { layerControls, effectParams } from "./layer-controls.js";
import { layerCopy } from "./content.js";
import { effectFilter, mountEffectFilter } from "./effect-filter.js";
import { mountCoverSearch } from "./cover-search.js";
import { coverCopy } from "./content.js";
import { isExporting } from "../engine/activity.js";
import { Renderer } from "../engine/renderer.js";
import { defaults, dimensions } from "../engine/state.js";
import { setMask } from "../engine/mask.js";
import { loadImage } from "../engine/image.js";
import { effects, effectDefaults } from "../effects/index.js";
import { wordmark, cards } from "./landing.js";
import { icon } from "./icons.js";
import { Slider, Select, Toggle, refreshSlider, toast } from "./components.js";
import { styleControls } from "./style-controls.js";
import { History } from "./history.js";
import { MaskPainter } from "./mask-painter.js";
import { thumbnails } from "./thumbnails.js";
import { exportDialog } from "./export-dialog.js";
import { validatePreset, downloadJSON } from "./presets.js";

export function editor(root, image, initialEffect = "pixelate", onHome) {
  let effect = effects.find((e) => e.id === initialEffect) || effects[0],
    params = effectDefaults(effect),
    style = { ...defaults },
    tab = "effect",
    playing = !matchMedia("(prefers-reduced-motion: reduce)").matches,
    time = 0,
    last = performance.now(),
    frame,
    loop = "loop",
    direction = 1,
    restoring = false,
    closeExport,
    layers = [],
    selectedId = wholeLayerId,
    replacementId = null,
    layerBusy = false,
    imageVersion = 0;
  const selectedLayer = () => layers.find((layer) => layer.id === selectedId);
  const activeEffect = () =>
    effects.find((item) => item.id === selectedLayer()?.effectId) || effect;
  const activeParams = () => selectedLayer()?.params || params;
  const copyLayers = (items) =>
    items.map((layer) => ({ ...layer, params: { ...layer.params } }));
  setMask(null);
  root.innerHTML = `<main class="editor"><header class="editor-header">${wordmark}<div class="editor-actions"><button id="change-image" class="quiet">Change image</button><button id="undo" class="icon-only" aria-label="Undo" title="Undo (Ctrl+Z)">${icon("undo")}</button><button id="redo" class="icon-only" aria-label="Redo" title="Redo (Ctrl+Shift+Z)">${icon("redo")}</button><button id="randomize" title="Randomize effect settings">${icon("shuffle")}<span>Randomize</span></button>${themeToggle}<button id="export" class="primary">${icon("download")}Export</button></div><input id="change-file" type="file" accept="image/png,image/jpeg,image/webp" hidden></header><div class="editor-layout"><aside class="effects-rail" aria-label="Animation effects"><p class="eyebrow">CHOOSE YOUR EFFECT</p>${effectFilter()}<div class="editor-effects">${cards()}</div></aside><section class="preview-area" aria-label="Animation preview"><div class="preview-top"><p class="eyebrow">LIVE PREVIEW</p><span class="caption" id="preview-size"></span></div><div class="preview-stage"><canvas id="preview" aria-label="Animated album cover"></canvas><canvas id="mask-overlay" tabindex="0" aria-label="Mask canvas. Arrow keys move the brush. Enter paints or places a shape." hidden></canvas><canvas id="selection-overlay" tabindex="0" aria-label="${layerCopy.instruction}" hidden></canvas></div><div class="transport"><button id="play" class="icon-only" aria-label="Pause animation"></button><input id="scrubber" type="range" aria-label="Timeline" min="0" max="5" step=".01" value="0"><span class="time" id="time-readout"></span></div><label class="loop-control">PLAYBACK<select id="loop" aria-label="Loop mode"><option value="loop">Loop</option><option value="ping-pong">Ping-pong</option><option value="once">Once</option></select></label><p class="preview-foot">SPACE TO PLAY / PAUSE · CTRL + Z TO UNDO<br>Your image stays on this device.</p><p id="editor-error" class="inline-error" role="alert"></p></section><aside class="control-panel" aria-label="Effect controls"><div class="tabs" role="tablist" aria-label="Settings"><button id="tab-effect" role="tab" aria-controls="settings-panel" data-tab="effect" aria-selected="true">EFFECT</button><button id="tab-style" role="tab" aria-controls="settings-panel" data-tab="style" aria-selected="false" tabindex="-1">STYLE</button><button id="tab-elements" role="tab" aria-controls="settings-panel" data-tab="elements" aria-selected="false" tabindex="-1">${layerCopy.tab}</button><button id="tab-mask" role="tab" aria-controls="settings-panel" data-tab="mask" aria-selected="false" tabindex="-1">MASK</button></div><div id="settings-panel" class="panel-content" role="tabpanel" aria-labelledby="tab-effect"></div></aside></div></main>`;
  const q = (s) => root.querySelector(s),
    canvas = q("#preview"),
    renderer = new Renderer(canvas),
    overlay = q("#mask-overlay");
  mountThemeToggle(q(".theme-toggle"));
  mountEffectFilter(q(".effect-filter"), q(".editor-effects"));
  renderer.setImage(image);
  canvas.addEventListener("renderererror", (e) => fail(new Error(e.detail)));
  const painter = new MaskPainter(overlay, image, () => commit());
  const selectionOverlay = q("#selection-overlay");
  const elementSelection = createSelection(
    selectionOverlay,
    painter,
    () => image,
    updateSelection,
    fail,
  );
  function updateSelection() {
    const controls = q("#selection-controls");
    if (!controls) return;
    const status = controls.querySelector(".selection-status"),
      progress = controls.querySelector("progress"),
      confirm = controls.querySelector("#confirm-element");
    if (status) status.textContent = elementSelection.status;
    if (progress) {
      progress.hidden = !elementSelection.downloading;
      progress.value = elementSelection.progress;
    }
    if (confirm) confirm.disabled = !elementSelection.mask || layerBusy;
  }
  const snapshot = () => ({
    effect: effect.id,
    params: { ...params },
    style: { ...style },
    mask: painter.snapshot(),
    layers: copyLayers(layers),
    selectedId,
  });
  const history = new History(snapshot(), (old) => ({
    ...old,
    params: { ...old.params },
    style: { ...old.style },
    layers: copyLayers(old.layers),
  }));
  let stopThumbs = thumbnails(root, image, fail);
  function fail(e) {
    q("#editor-error").textContent = e.message;
    toast(e.message);
  }
  function commit() {
    if (restoring) return;
    history.push(snapshot());
    historyButtons();
  }
  function historyButtons() {
    q("#undo").disabled = !history.canUndo || restoring;
    q("#redo").disabled = !history.canRedo || restoring;
  }
  async function restore(data) {
    if (!data || restoring) return;
    restoring = true;
    historyButtons();
    effect = effects.find((e) => e.id === data.effect);
    params = data.params;
    style = data.style;
    layers = data.layers;
    selectedId = data.selectedId;
    elementSelection.cancel();
    painter.feather = style.feather;
    await painter.restore(data.mask);
    restoring = false;
    resize();
    panel();
    selection();
    historyButtons();
  }
  function resize() {
    const [w, h] = dimensions(
      style.aspect,
      image,
      Math.min(
        layers.length >= 3 ? 640 : 1080,
        Math.max(image.width, image.height),
      ),
    );
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = overlay.width = selectionOverlay.width = w;
      canvas.height = overlay.height = selectionOverlay.height = h;
      q(".preview-stage").style.aspectRatio = `${w}/${h}`;
    }
    q("#preview-size").textContent = `${w} × ${h} · ${style.fps} FPS`;
    q("#scrubber").max = style.duration;
    time = Math.min(time, style.duration);
    painter.draw();
    elementSelection.draw();
  }
  function selection() {
    root
      .querySelectorAll("[data-effect]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", b.dataset.effect === activeEffect().id),
      );
  }
  function panel() {
    const el = q("#settings-panel");
    el.setAttribute("aria-labelledby", `tab-${tab}`);
    overlay.hidden = tab !== "mask";
    painter.active = tab === "mask";
    painter.draw();
    if (tab === "effect") {
      const current = activeEffect();
      el.innerHTML = `<p class="eyebrow">EFFECT</p><h2 class="panel-title">${current.name}</h2><p class="panel-help">Double-click a slider to reset it.</p>${effectParams(current, activeParams())}<div class="control-group"><button id="reset-effect">Reset effect</button></div>`;
    }
    if (tab === "elements") {
      el.innerHTML =
        layerControls(
          layers,
          selectedLayer(),
          elementSelection,
          effect,
          effectFilter(),
          cards(),
        ) + effectParams(activeEffect(), activeParams());
      mountEffectFilter(
        el.querySelector(".effect-filter"),
        el.querySelector(".element-effects"),
      );
      selection();
    }
    if (tab === "style") el.innerHTML = styleControls(style);
    if (tab === "mask")
      el.innerHTML = `<p class="eyebrow">PICK WHAT MOVES</p><h2 class="panel-title">Leave a little still.</h2><p class="panel-help">Draw over the preview. The effect stays inside your mask. Clear restores the full image.</p><div class="tool-buttons" aria-label="Mask tools">${["brush", "rectangle", "ellipse"].map((t) => `<button data-tool="${t}" aria-pressed="${painter.tool === t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</div>${Slider({ key: "brushSize", label: "Brush / shape size", min: 10, max: 300, step: 1, default: 90 }, painter.size, "mask")}${Slider({ key: "feather", label: "Feather", min: 0, max: 50, step: 1, default: 0 }, style.feather)}${Toggle("Invert mask", "invert", style.invert)}<button id="clear-mask">Clear mask</button><button id="add-mask-layer">${layerCopy.addMask}</button><div class="control-group"><p class="keyboard-note">KEYBOARD MASKING<br>Focus the preview canvas. Arrow keys move the cursor. Shift + arrows moves faster. Enter paints a dot or places the selected shape.</p><button id="focus-mask" class="quiet">Focus mask canvas</button></div>`;
    stopThumbs.refresh();
  }
  function setTab(next) {
    if (next !== "elements") elementSelection.cancel();
    tab = next;
    root.querySelectorAll("[data-tab]").forEach((b) => {
      b.setAttribute("aria-selected", b.dataset.tab === tab);
      b.tabIndex = b.dataset.tab === tab ? 0 : -1;
    });
    panel();
  }
  function setPlaying(value) {
    playing = value;
    q("#play").innerHTML = icon(playing ? "pause" : "play");
    q("#play").setAttribute(
      "aria-label",
      playing ? "Pause animation" : "Play animation",
    );
  }
  function tick(now) {
    const delta = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (!document.hidden) {
      if (playing && !closeExport) {
        time += delta * direction;
        if (time >= style.duration) {
          if (loop === "once") {
            time = style.duration;
            setPlaying(false);
          } else if (loop === "ping-pong") {
            time = style.duration;
            direction = -1;
          } else time = 0;
        }
        if (time < 0) {
          time = 0;
          direction = 1;
        }
      }
      try {
        if (!isExporting())
          renderer.render(effect, params, style, time, { layers });
      } catch (e) {
        setPlaying(false);
        fail(e);
        return;
      }
      q("#scrubber").value = time;
      refreshSlider(q("#scrubber"));
      q("#time-readout").textContent =
        `${time.toFixed(2)} / ${style.duration.toFixed(1)}s`;
    }
    frame = requestAnimationFrame(tick);
  }
  function updateInput(input) {
    const { key, group } = input.dataset;
    if (!key) return;
    let value =
      input.type === "checkbox"
        ? input.checked
        : input.type === "range" || input.type === "number"
          ? Number(input.value)
          : input.value;
    if (group === "params") activeParams()[key] = Number(value);
    else if (group === "layer" && selectedLayer()) selectedLayer()[key] = value;
    else if (group === "mask") painter.size = Number(value);
    else if (group === "style") {
      if (key === "fps" || key === "duotone") value = Number(value);
      if (key === "seed")
        value = Math.max(0, Math.min(99999, Math.round(value || 0)));
      style[key] = value;
      if (key === "feather") {
        painter.feather = value;
        painter.publish();
      }
      if (key === "aspect" || key === "duration" || key === "fps") resize();
    }
    if (input.type === "range") refreshSlider(input);
    painter.draw();
  }
  q("#settings-panel").addEventListener("input", (e) => updateInput(e.target));
  q("#settings-panel").addEventListener("change", (e) => {
    if (e.target.dataset.key) commit();
  });
  q("#settings-panel").addEventListener("dblclick", (e) => {
    if (e.target.type === "range") {
      e.target.value = e.target.dataset.default;
      updateInput(e.target);
      commit();
    }
  });
  q(".tabs").onclick = (e) => {
    const b = e.target.closest("[data-tab]");
    if (b) setTab(b.dataset.tab);
  };
  q(".tabs").onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      const tabs = ["effect", "style", "elements", "mask"];
      let i = tabs.indexOf(tab);
      i =
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? tabs.length - 1
            : (i + (e.key === "ArrowRight" ? 1 : 3)) % 4;
      setTab(tabs[i]);
      q(`#tab-${tab}`).focus();
    }
  };
  function pickEffect(id) {
    const shader = effects.find((e) => e.id === id);
    if (!shader) return;
    const layer = selectedLayer();
    if (layer) {
      layer.effectId = id;
      layer.params = effectDefaults(shader);
    } else {
      effect = shader;
      params = effectDefaults(effect);
    }
    panel();
    selection();
    commit();
  }
  q(".editor-effects").onclick = (event) => {
    const button = event.target.closest("[data-effect]");
    if (button) pickEffect(button.dataset.effect);
  };
  q("#play").onclick = () => {
    if (time >= style.duration) time = 0;
    setPlaying(!playing);
  };
  q("#scrubber").oninput = (e) => {
    time = Number(e.target.value);
    setPlaying(false);
  };
  q("#loop").onchange = (e) => {
    loop = e.target.value;
    direction = 1;
  };
  q("#undo").onclick = () => restore(history.undo());
  q("#redo").onclick = () => restore(history.redo());
  q("#randomize").onclick = () => {
    const randomized = Object.fromEntries(
      activeEffect().params.map((p) => [
        p.key,
        Number(
          (
            p.min +
            Math.round((Math.random() * (p.max - p.min)) / p.step) * p.step
          ).toFixed(4),
        ),
      ]),
    );
    if (selectedLayer()) selectedLayer().params = randomized;
    else params = randomized;
    style.seed = Math.floor(Math.random() * 100000);
    panel();
    commit();
  };
  let closeChange;
  q("#change-image").onclick = () => {
    const dialog = document.createElement("dialog");
    dialog.setAttribute("aria-label", coverCopy.change);
    dialog.innerHTML = `<div class="dialog-head"><h2>${coverCopy.change}</h2><button type="button" aria-label="${coverCopy.close}">${icon("close")}</button></div><button type="button" id="upload-local">${coverCopy.upload}</button><div class="change-cover-search"></div>`;
    document.body.append(dialog);
    const stop = mountCoverSearch(
      dialog.querySelector(".change-cover-search"),
      (next) => {
        dialog.close();
        replaceImage(next);
      },
    );
    dialog.querySelector(".dialog-head button").onclick = () => dialog.close();
    dialog.querySelector("#upload-local").onclick = () => {
      dialog.close();
      q("#change-file").click();
    };
    dialog.onclose = () => {
      stop();
      dialog.remove();
      closeChange = null;
    };
    closeChange = () => dialog.close();
    dialog.showModal();
  };
  q("#change-file").onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      replaceImage(await loadImage(file));
    } catch (error) {
      fail(error);
    }
  };
  function replaceImage(nextImage) {
    try {
      imageVersion++;
      elementSelection.reset();
      layers = [];
      selectedId = wholeLayerId;
      image = nextImage;
      renderer.setImage(image);
      stopThumbs();
      stopThumbs = thumbnails(root, image, fail);
      painter.canvas.width = image.width;
      painter.canvas.height = image.height;
      painter.cursor = { x: image.width / 2, y: image.height / 2 };
      painter.clear();
      history.items = [snapshot()];
      history.index = 0;
      historyButtons();
      resize();
      panel();
      selection();
      toast("Image changed. Resized locally.");
    } catch (error) {
      fail(error);
    }
  }
  q("#export").onclick = () => {
    setPlaying(false);
    closeExport = exportDialog({
      image,
      effect,
      params: { ...params },
      style: { ...style },
      layers: copyLayers(layers),
      onClose: () => {
        closeExport = null;
        q("#export").focus();
      },
    });
  };
  q(".wordmark").onclick = (e) => {
    e.preventDefault();
    onHome();
  };
  const preset = () => ({
    version: 1,
    imageKey: imageKey(image),
    layers: serializeLayers(layers),
    effect: effect.id,
    params: { ...params },
    style: { ...style },
  });
  const applyPreset = async (data) => {
    const parsed = validatePreset(data);
    const version = imageVersion;
    const reuse =
      q("#reuse-preset")?.checked ||
      (data.imageKey && data.imageKey !== imageKey(image));
    const nextLayers = await readLayers(image, data.layers, reuse);
    if (version !== imageVersion) return;
    effect = effects.find((e) => e.id === parsed.effect);
    params = parsed.params;
    layers = nextLayers;
    selectedId = wholeLayerId;
    style = { ...parsed.style, invert: style.invert, feather: style.feather };
    resize();
    selection();
    panel();
    commit();
    toast(reuse && layers.length ? layerCopy.reselectNotice : "Preset loaded.");
  };
  q("#settings-panel").addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    try {
      if (b.dataset.effect) {
        pickEffect(b.dataset.effect);
        return;
      }
      if (b.dataset.suggestion) {
        pickEffect(b.dataset.suggestion);
        return;
      }
      if (b.dataset.layerSelect) {
        selectedId = b.dataset.layerSelect;
        panel();
        selection();
        return;
      }
      if (b.dataset.layerAction) {
        const target = layers.find(
          (layer) =>
            layer.id === b.closest("[data-layer-row]").dataset.layerRow,
        );
        const index = layers.indexOf(target);
        if (b.dataset.layerAction === "up") reorder(index, index + 1);
        if (b.dataset.layerAction === "down") reorder(index, index - 1);
        if (b.dataset.layerAction === "visibility")
          target.visible = !target.visible;
        if (b.dataset.layerAction === "duplicate") {
          if (layers.length >= maxLayers - 1) throw new Error(layerCopy.limit);
          const clone = {
            ...target,
            id: crypto.randomUUID(),
            name: `${target.name} ${layerCopy.copy}`.slice(0, 48),
            params: { ...target.params },
          };
          layers.splice(index + 1, 0, clone);
          selectedId = clone.id;
        }
        if (b.dataset.layerAction === "delete") {
          layers.splice(index, 1);
          if (selectedId === target.id) selectedId = wholeLayerId;
        }
        resize();
        panel();
        selection();
        commit();
        return;
      }
      if (b.id === "select-element" || b.id === "reselect-element") {
        replacementId = b.id === "reselect-element" ? selectedId : null;
        if (!replacementId && layers.length >= maxLayers - 1)
          throw new Error(layerCopy.limit);
        elementSelection.start();
        panel();
        return;
      }
      if (b.id === "cancel-element") {
        elementSelection.cancel();
        panel();
        return;
      }
      if (b.id === "confirm-element")
        await addLayer(elementSelection.mask, replacementId);
      if (b.id === "add-mask-layer") {
        if (!painter.hasMask) throw new Error(layerCopy.noMask);
        const pending = selectedLayer();
        await addLayer(
          maskFromAlpha(painter.canvas, style.invert),
          pending && !pending.mask ? pending.id : null,
          true,
        );
      }
      if (b.id === "randomize-layers") {
        effect = randomEffect();
        params = effectDefaults(effect);
        for (const layer of layers) {
          const shader = randomEffect();
          layer.effectId = shader.id;
          layer.params = effectDefaults(shader);
        }
        panel();
        selection();
        commit();
      }
      if (b.dataset.tool) {
        painter.tool = b.dataset.tool;
        panel();
      }
      if (b.id === "reset-effect") {
        if (selectedLayer())
          selectedLayer().params = effectDefaults(activeEffect());
        else params = effectDefaults(effect);
        panel();
        commit();
      }
      if (b.id === "clear-mask") painter.clear();
      if (b.id === "focus-mask") overlay.focus();
      if (b.id === "random-seed") {
        style.seed = Math.floor(Math.random() * 100000);
        panel();
        commit();
      }
      if (b.id === "save-preset") {
        const name = q("#preset-name").value.trim();
        if (!name) throw new Error("Give this preset a name.");
        localStorage.setItem(`anim-album:${name}`, JSON.stringify(preset()));
        toast(`Saved “${name}” on this device.`);
      }
      if (b.id === "load-preset") {
        const data = localStorage.getItem(
          `anim-album:${q("#preset-name").value.trim()}`,
        );
        if (!data)
          throw new Error(
            "No saved preset with that name. Enter the name you saved.",
          );
        await applyPreset(JSON.parse(data));
      }
      if (b.id === "export-preset") downloadJSON(preset());
      if (b.id === "import-preset") q("#preset-file").click();
    } catch (error) {
      fail(error);
    }
  });
  q("#settings-panel").addEventListener("change", async (e) => {
    if (e.target.id === "preset-file") {
      try {
        const f = e.target.files[0];
        if (!f) return;
        if (f.size > 3500000) throw new Error(layerCopy.invalidPreset);
        await applyPreset(JSON.parse(await f.text()));
      } catch (error) {
        fail(error);
      }
    }
  });
  function randomEffect() {
    return effects[Math.floor(Math.random() * effects.length)];
  }
  async function addLayer(mask, replaceId, manual = false) {
    if (layerBusy) return;
    if (!mask) throw new Error(layerCopy.noMask);
    if (!replaceId && layers.length >= maxLayers - 1)
      throw new Error(layerCopy.limit);
    const version = imageVersion;
    const existing = layers.find((layer) => layer.id === replaceId);
    layerBusy = true;
    updateSelection();
    try {
      const layer = await makeLayer(
        image,
        mask,
        existing || {
          name: `${layerCopy.element} ${layers.length + 1}`,
          effectId: activeEffect().id,
          params: activeParams(),
          feather: manual ? style.feather : 2,
        },
      );
      if (version !== imageVersion) return;
      if (!layer) throw new Error(layerCopy.noMask);
      if (existing) {
        const index = layers.indexOf(existing);
        if (index < 0) return;
        layers.splice(index, 1, layer);
      } else layers.push(layer);
      selectedId = layer.id;
      if (manual) {
        painter.hasMask = false;
        painter.ctx.clearRect(
          0,
          0,
          painter.canvas.width,
          painter.canvas.height,
        );
        painter.publish();
      }
      elementSelection.cancel();
      resize();
      setTab("elements");
      selection();
      commit();
    } finally {
      layerBusy = false;
      updateSelection();
    }
  }
  function reorder(from, to) {
    if (from < 0 || to < 0 || to >= layers.length || from === to) return;
    layers.splice(to, 0, ...layers.splice(from, 1));
    panel();
    commit();
  }
  let dragged;
  const panelNode = q("#settings-panel");
  panelNode.ondragstart = (e) => {
    dragged = e.target.closest("[data-layer-row]")?.dataset.layerRow;
    if (dragged) e.dataTransfer.setData("text/plain", dragged);
  };
  panelNode.ondragover = (e) => {
    if (dragged && e.target.closest("[data-layer-row]")) e.preventDefault();
  };
  panelNode.ondragend = () => {
    dragged = null;
  };
  panelNode.ondrop = (e) => {
    const target = e.target.closest("[data-layer-row]")?.dataset.layerRow;
    if (!target || !dragged) return;
    e.preventDefault();
    reorder(
      layers.findIndex((layer) => layer.id === dragged),
      layers.findIndex((layer) => layer.id === target),
    );
    dragged = null;
  };
  function keyboard(e) {
    if (
      closeExport ||
      e.target.closest("input,select,textarea,[contenteditable]")
    )
      return;
    if (
      e.code === "Space" &&
      e.target !== overlay &&
      e.target !== selectionOverlay
    ) {
      e.preventDefault();
      setPlaying(!playing);
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (!restoring) restore(e.shiftKey ? history.redo() : history.undo());
    }
  }
  document.addEventListener("keydown", keyboard);
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  const motionChanged = () => {
    if (motionPreference.matches) setPlaying(false);
  };
  motionPreference.addEventListener("change", motionChanged);
  resize();
  panel();
  selection();
  historyButtons();
  setPlaying(playing);
  frame = requestAnimationFrame(tick);
  q("#play").focus({ preventScroll: true });
  return () => {
    motionPreference.removeEventListener("change", motionChanged);
    cancelAnimationFrame(frame);
    closeExport?.();
    closeChange?.();
    stopThumbs();
    elementSelection.reset();
    imageVersion++;
    renderer.dispose();
    setMask(null);
    document.removeEventListener("keydown", keyboard);
  };
}
