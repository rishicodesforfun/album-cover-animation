export function Collapsible(label, content, { id = "", open = false } = {}) {
  return `<details class="collapsible" ${open ? "open" : ""} ${id ? `data-panel="${id}" name="editor-settings"` : ""}><summary ${id ? `id="tab-${id}"` : ""}>${label}</summary><div class="collapsible-content">${content}</div></details>`;
}
