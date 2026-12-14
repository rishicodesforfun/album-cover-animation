import { icon } from "../icons.js";
import { Tooltip } from "./tooltip.js";

export function Button({
  id,
  label,
  variant = "secondary",
  size = "regular",
  glyph,
  iconOnly = false,
  title,
}) {
  const iconAttrs = iconOnly
    ? Tooltip(label, title)
    : title
      ? `title="${title}"`
      : "";
  const className = [
    variant,
    size === "dense" ? "dense" : "",
    iconOnly ? "icon-only" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return `<button type="button" ${id ? `id="${id}"` : ""} class="${className}" ${iconAttrs}>${glyph ? icon(glyph) : ""}${iconOnly ? "" : label}</button>`;
}
