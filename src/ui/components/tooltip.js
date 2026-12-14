// The native tooltip also supplies the icon's accessible name.
import { escapeHTML } from "./text.js";
export function Tooltip(label, description = label) {
  return `aria-label="${escapeHTML(label)}" title="${escapeHTML(description)}"`;
}
