import { effects } from "../effects/index.js";
import { blendModes, wholeLayerId } from "../engine/layers.js";
import { Slider, Select, Toggle, escapeHTML } from "./components.js";
import { layerCopy as copy } from "./content.js";

export function effectParams(effect, params) {
  return effect.params
    .map((p) =>
      p.type === "select"
        ? Select(
            p.label,
            p.key,
            p.options.map((label, i) => [i, label]),
            params[p.key],
            "params",
          )
        : Slider(p, params[p.key], "params"),
    )
    .join("");
}

export function selectionControls(selection) {
  return `<div class="selection-status keyboard-note" role="status">${selection.status}</div>
    <progress class="selection-progress" aria-label="${copy.downloading}" max="100" value="${selection.progress}" ${selection.downloading ? "" : "hidden"}></progress>
    <p class="panel-help">${copy.instruction}</p>
    ${Toggle(copy.negative, "negativePoint", false, "selection")}
    <div class="button-row"><button id="confirm-element" class="primary" ${selection.mask ? "" : "disabled"}>${copy.confirm}</button><button id="cancel-element">${copy.cancel}</button></div>`;
}

function suggestions(name) {
  if (/text|type|title|letter|logo/i.test(name))
    return ["glitch", "shimmer", "blink", "rgb", "mosaic"];
  if (/face|head|person|portrait/i.test(name))
    return ["heartbeat", "wobble", "glow", "float", "swing"];
  if (/background|sky|water/i.test(name))
    return ["wave", "color-cycle", "swirl", "shimmer", "kenburns"];
  return ["float", "swing", "heartbeat", "glow", "shimmer"];
}

export function layerControls(layers, selected, selection, whole) {
  const row = (id, name) =>
    `<button data-layer-select="${id}" aria-pressed="${(selected?.id || wholeLayerId) === id}">${escapeHTML(name)}</button>`;
  const style = selected
    ? effects.find((e) => e.id === selected.effectId)
    : whole;
  return `<h2 class="panel-title">${copy.tab}</h2>
    <button id="select-element">${copy.select}</button>
    <div id="selection-controls" ${selection.active ? "" : "hidden"}>${selection.active ? selectionControls(selection) : ""}</div>
    ${layers.length ? "" : '<p class="panel-help">No layers yet. Select an area to give it its own motion.</p>'}
    <div class="layer-list">
      ${row(wholeLayerId, copy.whole)}
      ${layers
        .map(
          (
            layer,
            i,
          ) => `<div class="layer-item" data-layer-row="${layer.id}" draggable="true">
        ${row(layer.id, layer.name)}<div class="layer-actions">
          <button data-layer-action="up" aria-label="${copy.moveUp}: ${escapeHTML(layer.name)}" title="${copy.moveUp}" ${i === layers.length - 1 ? "disabled" : ""}>↑</button>
          <button data-layer-action="down" aria-label="${copy.moveDown}: ${escapeHTML(layer.name)}" title="${copy.moveDown}" ${i === 0 ? "disabled" : ""}>↓</button>
          <button data-layer-action="visibility">${layer.visible ? copy.hide : copy.show}</button>
          <button data-layer-action="duplicate">${copy.duplicate}</button>
          <button data-layer-action="delete">${copy.remove}</button>
        </div></div>`,
        )
        .join("")}
    </div>
    ${layers.length ? `<button id="randomize-layers">${copy.randomize}</button>` : ""}
    ${
      selected
        ? `<label class="control">${copy.name}<input type="text" data-group="layer" data-key="name" maxlength="48" value="${escapeHTML(selected.name)}"></label>
      ${!selected.mask ? `<p class="inline-error">${copy.needsSelection}</p><button id="reselect-element">${copy.reselect}</button>` : ""}
      ${Slider({ key: "opacity", label: copy.opacity, min: 0, max: 1, step: 0.01, default: 1 }, selected.opacity, "layer")}
      ${Slider({ key: "feather", label: copy.feather, min: 0, max: 50, step: 1, default: 2 }, selected.feather, "layer")}
      ${Select(copy.blend, "blend", blendModes, selected.blend, "layer")}
      <p class="eyebrow">${copy.suggest}</p>
      <div class="effect-chips">${suggestions(selected.name)
        .map(
          (id) =>
            `<button data-suggestion="${id}">${effects.find((e) => e.id === id).name}</button>`,
        )
        .join("")}</div>`
        : ""
    }
    ${selected ? `<h3 class="panel-title">${style.name}</h3>` : ""}`;
}
