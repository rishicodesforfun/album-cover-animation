import { wordmark } from "./landing.js";
import { cards } from "./effect-gallery.js";
import { effectFilter } from "./effect-filter.js";
import { layerCopy } from "./content.js";
import { Button } from "./components/button.js";
import { editorHint } from "./components/hint.js";
import { Collapsible } from "./components/collapsible.js";

export const groups = [
  ["effect", "Effect"],
  ["look", "Look"],
  ["motion", "Motion"],
  ["overlays", "Overlays"],
  ["layers", "Layers"],
];

export function editorLayout() {
  return `
    <main class="editor">
      <header class="editor-header glass">
        ${wordmark}
        <div class="editor-actions">
          ${Button({ id: "change-image", label: "Change image", variant: "ghost" })}
          ${Button({ id: "undo", label: "Undo", glyph: "undo", iconOnly: true, title: "Undo (Ctrl+Z)" })}
          ${Button({ id: "redo", label: "Redo", glyph: "redo", iconOnly: true, title: "Redo (Ctrl+Shift+Z)" })}
          ${Button({ id: "export", label: "Export", glyph: "download", variant: "primary" })}
        </div>
        <input id="change-file" type="file" accept="image/png,image/jpeg,image/webp" hidden>
      </header>
      <div class="editor-layout">
        <aside class="effects-rail" aria-label="Animation effects">
          <p class="eyebrow">Choose an effect</p>
          ${effectFilter()}<div class="editor-effects">${cards()}</div>
        </aside>
        <section class="preview-area" aria-label="Animation preview">
          ${editorHint()}
          <div class="preview-top"><p class="eyebrow">Live preview</p><span class="caption" id="preview-size"></span></div>
          <div class="preview-stage">
            <canvas id="preview" aria-label="Animated album cover"></canvas>
            <canvas id="mask-overlay" tabindex="0" aria-label="Mask canvas. Arrow keys move the brush. Enter paints or places a shape." hidden></canvas>
            <canvas id="selection-overlay" tabindex="0" aria-label="${layerCopy.instruction}" hidden></canvas>
          </div>
          <div class="transport">
            <button id="play" class="icon-only" aria-label="Pause animation" title="Pause animation"></button>
            <input id="scrubber" type="range" aria-label="Timeline" min="0" max="5" step=".01" value="0">
            <span class="time" id="time-readout"></span>
          </div>
          <label class="loop-control">Playback <select id="loop" aria-label="Loop mode"><option value="loop">Loop</option><option value="ping-pong">Ping-pong</option><option value="once">Once</option></select></label>
          <p id="editor-error" class="inline-error" role="alert"></p>
        </section>
        <aside id="settings-panel" class="control-panel glass glass-2" aria-label="Editor settings">
          ${groups.map(([id, label]) => Collapsible(label, "", { id, open: id === "effect" })).join("")}
        </aside>
      </div>
      <div id="mobile-export"></div>
    </main>`;
}
