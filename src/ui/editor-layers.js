import {
  makeLayer,
  maskFromAlpha,
  maxLayers,
  wholeLayerId,
} from "../engine/layers.js";
import { effectDefaults, effects } from "../effects/index.js";
import { layerCopy } from "./content.js";

export function mountEditorLayers(panel, ops) {
  const { painter, selection } = ops;
  const state = { items: [], selectedId: wholeLayerId, busy: false };
  let replacementId, dragged;
  const find = (id) => state.items.find((layer) => layer.id === id);
  const index = (id) => state.items.findIndex((layer) => layer.id === id);
  state.selected = () => find(state.selectedId);

  function requireRoom() {
    if (state.items.length >= maxLayers - 1) throw new Error(layerCopy.limit);
  }
  function reorder(from, to) {
    if (from < 0 || to < 0 || to >= state.items.length || from === to) return;
    state.items.splice(to, 0, ...state.items.splice(from, 1));
    ops.changed();
  }
  async function add(mask, replaceId, manual = false) {
    if (state.busy) return;
    if (!mask) throw new Error(layerCopy.noMask);
    if (!replaceId) requireRoom();
    const version = ops.imageVersion();
    const existing = find(replaceId);
    state.busy = true;
    ops.refreshSelection();
    try {
      const layer = await makeLayer(
        ops.image(),
        mask,
        existing || {
          name: `${layerCopy.element} ${state.items.length + 1}`,
          effectId: ops.activeEffect().id,
          params: ops.activeParams(),
          feather: manual ? ops.style().feather : 2,
        },
      );
      if (version !== ops.imageVersion()) return;
      if (!layer) throw new Error(layerCopy.noMask);
      if (existing) {
        const position = state.items.indexOf(existing);
        if (position < 0) return;
        state.items.splice(position, 1, layer);
      } else {
        requireRoom();
        state.items.push(layer);
      }
      state.selectedId = layer.id;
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
      selection.cancel();
      ops.added();
    } finally {
      state.busy = false;
      ops.refreshSelection();
    }
  }
  function layerAction(button) {
    const id = button.closest("[data-layer-row]").dataset.layerRow;
    const layer = find(id);
    if (!layer) return;
    const position = index(id);
    switch (button.dataset.layerAction) {
      case "up":
        reorder(position, position + 1);
        return;
      case "down":
        reorder(position, position - 1);
        return;
      case "visibility":
        layer.visible = !layer.visible;
        break;
      case "duplicate": {
        requireRoom();
        const clone = {
          ...layer,
          id: crypto.randomUUID(),
          name: `${layer.name} ${layerCopy.copy}`.slice(0, 48),
          params: { ...layer.params },
        };
        state.items.splice(position + 1, 0, clone);
        state.selectedId = clone.id;
        break;
      }
      case "delete":
        state.items.splice(position, 1);
        if (state.selectedId === id) state.selectedId = wholeLayerId;
        break;
    }
    ops.changed();
  }
  const randomEffect = () =>
    effects[Math.floor(Math.random() * effects.length)];
  panel.addEventListener("click", async (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    try {
      if (button.dataset.suggestion) ops.pickEffect(button.dataset.suggestion);
      if (button.dataset.layerSelect) {
        state.selectedId = button.dataset.layerSelect;
        ops.panel();
      }
      if (button.dataset.layerAction) layerAction(button);
      switch (button.id) {
        case "select-element":
        case "reselect-element":
          replacementId =
            button.id === "reselect-element" ? state.selectedId : null;
          if (!replacementId) requireRoom();
          selection.start();
          ops.panel();
          break;
        case "cancel-element":
          selection.cancel();
          ops.panel();
          break;
        case "confirm-element":
          await add(selection.mask, replacementId);
          break;
        case "add-mask-layer": {
          if (!painter.hasMask) throw new Error(layerCopy.noMask);
          const current = state.selected();
          await add(
            maskFromAlpha(painter.canvas, ops.style().invert),
            current && !current.mask ? current.id : null,
            true,
          );
          break;
        }
        case "randomize-layers":
          ops.setWholeEffect(randomEffect());
          for (const layer of state.items) {
            const effect = randomEffect();
            layer.effectId = effect.id;
            layer.params = effectDefaults(effect);
          }
          ops.changed();
          break;
      }
    } catch (error) {
      if (panel.isConnected) ops.fail(error);
    }
  });

  panel.ondragstart = (event) => {
    dragged = event.target.closest("[data-layer-row]")?.dataset.layerRow;
    if (dragged) event.dataTransfer.setData("text/plain", dragged);
  };
  panel.ondragover = (event) => {
    if (dragged && event.target.closest("[data-layer-row]"))
      event.preventDefault();
  };
  panel.ondragend = () => {
    dragged = null;
  };
  panel.ondrop = (event) => {
    const target = event.target.closest("[data-layer-row]")?.dataset.layerRow;
    if (!target || !dragged) return;
    event.preventDefault();
    reorder(index(dragged), index(target));
    dragged = null;
  };
  return state;
}
