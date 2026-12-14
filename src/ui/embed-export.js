import { escapeHTML } from "./components/text.js";
import { toast } from "./components/toast.js";
import { embedCode } from "../embed/recipe.js";

export function embedExportMarkup(layers) {
  return `<section class="embed-export">
    <p>Host the files from the ZIP together. Paste the snippet where you want the animation to appear, and update the paths if the files live in another folder.</p>
    <label class="control" for="embed-code">Embed code</label><textarea id="embed-code" readonly rows="3">${escapeHTML(embedCode())}</textarea>
    <button id="copy-embed" type="button">Copy embed code</button>
    <details class="collapsible"><summary>Hover interaction</summary>
      <div class="collapsible-content">
        <label class="control">Layer<select id="embed-hover-layer" aria-label="Layer">
          <option value="">Off</option><option value="whole">Whole image</option>
          ${layers.map((layer, index) => (layer.visible && layer.mask ? `<option value="${index}">${escapeHTML(layer.name)}</option>` : "")).join("")}
        </select></label>
        <label class="control" id="embed-param-field" hidden>Parameter<select id="embed-hover-param" aria-label="Parameter"></select></label>
        <label class="control" id="embed-value-field" hidden>Value on hover<input id="embed-hover-value" type="number" aria-label="Value on hover"></label>
      </div>
    </details>
  </section>`;
}

export function mountEmbedExport(
  root,
  effect,
  params,
  layers,
  effects,
  initialHover,
) {
  const code = root.querySelector("#embed-code");
  root.querySelector("#copy-embed").onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.value);
      toast("Embed code copied.");
    } catch {
      code.focus();
      code.select();
      toast("Select and copy the embed code.");
    }
  };
  const layer = root.querySelector("#embed-hover-layer");
  const param = root.querySelector("#embed-hover-param");
  const value = root.querySelector("#embed-hover-value");
  let definitions = [];
  function updateValue() {
    const current = definitions.find((item) => item.key === param.value);
    root.querySelector("#embed-value-field").hidden = !current;
    if (!current) return;
    value.min = current.min;
    value.max = current.max;
    value.step = "any";
    const currentParams =
      layer.value === "whole" ? params : layers[Number(layer.value)].params;
    value.value = currentParams[current.key] ?? current.default;
  }
  layer.onchange = () => {
    const target =
      layer.value === "whole"
        ? effect
        : effects.find(
            (item) => item.id === layers[Number(layer.value)]?.effectId,
          );
    definitions = layer.value
      ? (target?.params.filter((item) => item.type === "range") ?? [])
      : [];
    param.replaceChildren(
      ...definitions.map((item) => new Option(item.label, item.key)),
    );
    root.querySelector("#embed-param-field").hidden = !definitions.length;
    updateValue();
  };
  param.onchange = updateValue;
  if (initialHover) {
    layer.value = String(initialHover.layer);
    layer.onchange();
    if (initialHover.param) {
      param.value = initialHover.param;
      updateValue();
      if (Number.isFinite(initialHover.to)) value.value = initialHover.to;
    }
  }
  return () => {
    if (!param.value || !layer.value) return null;
    const number = value.valueAsNumber;
    if (!Number.isFinite(number))
      throw new Error("Enter a value for the hover interaction.");
    return {
      layer: layer.value === "whole" ? "whole" : Number(layer.value),
      param: param.value,
      to: number,
    };
  };
}
