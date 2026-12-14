import { mountPlayback } from "./editor-playback.js";
import { mountPresetMenu } from "./editor-presets.js";
import { mountImageChange } from "./editor-image.js";
import { editorLayout } from "./editor-layout.js";
import { renderPanel } from "./editor-panels.js";
import { mountHint } from "./components/hint.js";
import { mountThemeToggle } from "./theme.js";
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
import { layerCopy } from "./content.js";
import { mountEffectFilter } from "./effect-filter.js";
import { Renderer } from "../engine/renderer.js";
import { defaults, dimensions } from "../engine/state.js";
import { setMask } from "../engine/mask.js";
import { effects, effectDefaults } from "../effects/index.js";
import { refreshSlider, toast } from "./components.js";
import { History } from "./history.js";
import { MaskPainter } from "./mask-painter.js";
import { thumbnails } from "./thumbnails.js";
import { exportDialog } from "./export-dialog.js";
import { validatePreset } from "./presets.js";

export function editor(root, image, initialEffect = "pixelate", onHome) {
  let effect = effects.find((e) => e.id === initialEffect) || effects[0],
    params = effectDefaults(effect),
    style = { ...defaults },
    tab = "effect",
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
  root.innerHTML = editorLayout();
  const q = (s) => root.querySelector(s),
    canvas = q("#preview"),
    renderer = new Renderer(canvas),
    overlay = q("#mask-overlay");
  mountThemeToggle(q(".theme-toggle"));
  mountHint(q("#dismiss-hint"));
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
  const playback = mountPlayback(root, () => style.duration, (time) =>
    renderer.render(effect, params, style, time, { layers }), fail);
  const changeImage = mountImageChange(root, replaceImage, fail);
  function fail(e) {
    q("#editor-error").textContent = e.message;
    toast(e.message);
  }
  function commit() {
    if (restoring) return;
    playback.invalidate();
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
    playback.resize();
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
    const group = q(`[data-panel="${tab}"]`);
    overlay.hidden = tab !== "overlays";
    painter.active = !overlay.hidden;
    painter.draw();
    if (!group) return;
    const el = group.querySelector(".collapsible-content");
    const current = document.activeElement;
    const focusedId = el.contains(current) ? current.id : "";
    const opened = [...el.querySelectorAll("details")].map(
      (details) => details.open,
    );
    const presetName = q("#preset-name")?.value;
    const reuse = q("#reuse-preset")?.checked;
    el.innerHTML = renderPanel(tab, {
      effect: activeEffect(),
      params: activeParams(),
      style,
      painter,
      layers,
      selected: selectedLayer(),
      selection: elementSelection,
      whole: effect,
    });
    el.querySelectorAll("details").forEach((details, i) => {
      if (opened[i] !== undefined) details.open = opened[i];
    });
    if (presetName !== undefined && q("#preset-name"))
      q("#preset-name").value = presetName;
    if (reuse !== undefined && q("#reuse-preset"))
      q("#reuse-preset").checked = reuse;
    if (focusedId)
      el.querySelector("#" + CSS.escape(focusedId))?.focus({
        preventScroll: true,
      });
    selection();
    stopThumbs.refresh();
  }

  function setTab(next) {
    if (next !== "layers") elementSelection.cancel();
    q(`[data-panel="${tab}"] .collapsible-content`)?.replaceChildren();
    tab = next;
    for (const group of root.querySelectorAll("[data-panel]"))
      group.open = group.dataset.panel === tab;
    panel();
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
    playback.invalidate();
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
  q("#settings-panel").addEventListener("click", (event) => {
    const group = event.target.closest("summary")?.parentElement;
    if (!group?.dataset.panel) return;
    event.preventDefault();
    setTab(group.open ? "" : group.dataset.panel);
  });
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
  q("#undo").onclick = () => restore(history.undo());
  q("#redo").onclick = () => restore(history.redo());
  function randomize() {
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
  }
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
    playback.pause();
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
  const applyPreset = async (data, reuseMasks) => {
    const parsed = validatePreset(data);
    const version = imageVersion;
    const reuse =
      reuseMasks ||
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
  mountPresetMenu(q("#settings-panel"), preset, applyPreset, fail);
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
      if (b.id === "randomize") randomize();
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
    } catch (error) {
      fail(error);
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
      setTab("layers");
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
      closeExport || changeImage.open ||
      e.target.closest("input,select,textarea,[contenteditable]")
    )
      return;
    if (
      e.code === "Space" &&
      e.target !== overlay &&
      e.target !== selectionOverlay &&
      !e.target.closest("button,summary,a")
    ) {
      e.preventDefault();
      playback.toggle();
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (!restoring) restore(e.shiftKey ? history.redo() : history.undo());
    }
  }
  document.addEventListener("keydown", keyboard);
  resize();
  panel();
  selection();
  historyButtons();
  q("#play").focus({ preventScroll: true });
  return () => {
    playback.destroy();
    closeExport?.();
    changeImage.destroy();
    stopThumbs();
    elementSelection.reset();
    imageVersion++;
    renderer.dispose();
    setMask(null);
    document.removeEventListener("keydown", keyboard);
  };
}
