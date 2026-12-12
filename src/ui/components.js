export const escapeHTML = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function Slider(p, value, group = "style") {
  return `<label class="control"><span class="control-label"><span>${p.label}</span><output>${Number(value).toFixed(p.step < 1 ? String(p.step).split(".")[1]?.length || 0 : 0)}</output></span><input type="range" aria-label="${p.label}" data-group="${group}" data-key="${p.key}" min="${p.min}" max="${p.max}" step="${p.step}" value="${value}" data-default="${p.default}" style="--fill:${(100 * (value - p.min)) / (p.max - p.min)}%"></label>`;
}
export function Select(label, key, options, value, group = "style") {
  return `<label class="control"><span class="control-label">${label}</span><select data-group="${group}" data-key="${key}" aria-label="${label}">${options
    .map((o) => {
      const [v, l] = Array.isArray(o) ? o : [o, o];
      return `<option value="${v}" ${String(v) === String(value) ? "selected" : ""}>${l}</option>`;
    })
    .join("")}</select></label>`;
}
export function Toggle(label, key, value, group = "style") {
  return `<label class="toggle"><span>${label}</span><input type="checkbox" role="switch" aria-label="${label}" data-group="${group}" data-key="${key}" ${value ? "checked" : ""}></label>`;
}
export function ColorPicker(label, key, value) {
  return `<label class="control"><span class="control-label">${label}</span><input type="color" aria-label="${label}" data-group="style" data-key="${key}" value="${value}"></label>`;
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
let timer;
export function toast(message) {
  const el = document.querySelector("#toast");
  el.textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => (el.textContent = ""), 6500);
}
