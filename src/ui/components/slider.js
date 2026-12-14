export function Slider(p, value, group = "style") {
  return `<label class="control"><span class="control-label"><span>${p.label}</span><output>${Number(value).toFixed(p.step < 1 ? String(p.step).split(".")[1]?.length || 0 : 0)}</output></span><input type="range" title="Double-click to reset" aria-label="${p.label}" data-group="${group}" data-key="${p.key}" min="${p.min}" max="${p.max}" step="${p.step}" value="${value}" data-default="${p.default}" style="--fill:${(100 * (value - p.min)) / (p.max - p.min)}%"></label>`;
}
export function refreshSlider(input) {
  input.style.setProperty(
    "--fill",
    `${(100 * (input.value - input.min)) / (input.max - input.min)}%`,
  );
  const out = input.closest("label")?.querySelector("output");
  if (out)
    out.value = Number(input.value).toFixed(
      Number(input.step) < 1 ? input.step.split(".")[1]?.length || 0 : 0,
    );
}
