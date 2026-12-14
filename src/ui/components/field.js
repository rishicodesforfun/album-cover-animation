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
export function Field(label, attributes) {
  return `<label class="control"><span class="control-label">${label}</span><input aria-label="${label}" ${attributes}></label>`;
}
