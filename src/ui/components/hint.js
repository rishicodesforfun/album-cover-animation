import { Button } from "./button.js";

const key = "phanim:editor-hint";
let dismissed = false;
try {
  dismissed = localStorage.getItem(key) === "dismissed";
} catch {
  /* Use memory. */
}

export const editorHint = () =>
  `<div class="editor-hint" ${dismissed ? "hidden" : ""}><p>Pick a style, adjust the effect, then export your animation.</p>${Button({ id: "dismiss-hint", label: "Dismiss hint", glyph: "close", iconOnly: true, variant: "ghost" })}</div>`;

export function mountHint(button) {
  button.onclick = () => {
    dismissed = true;
    button.closest(".editor-hint").hidden = true;
    try {
      localStorage.setItem(key, "dismissed");
    } catch {
      /* Use memory. */
    }
    document.querySelector("#style-picker")?.focus();
  };
}
