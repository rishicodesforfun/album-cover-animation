import { wordmark } from "./landing.js";
import { stylePickerMarkup } from "./style-picker.js";
import { layerCopy } from "./content.js";
import { Button } from "./components/button.js";
import { editorHint } from "./components/hint.js";
import { Collapsible } from "./components/collapsible.js";
import { sceneMarkup } from "./scene-controls.js";

export const groups = [
  ["effect", "Effect"],
  ["look", "Look"],
  ["motion", "Motion"],
  ["overlays", "Mask & Overlays"],
  ["layers", "Layers"],
];

export function editorLayout() {
  return `
    <main class="editor">
      ${sceneMarkup}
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
        <section class="preview-area" aria-label="Animation preview">
          ${editorHint()}
          <div class="preview-toolbar">
            ${Button({ id: "quick-select", label: "Select subject", glyph: "layers", variant: "ghost" })}
          </div>
          <div class="preview-top"><p class="eyebrow">Live preview</p><span class="caption" id="preview-size"></span></div>
          <div class="preview-viewport"><div class="preview-stage">
            <canvas id="preview" aria-label="Animated album cover"></canvas>
            <div class="preview-pulse" aria-hidden="true"></div>
            <canvas id="mask-overlay" tabindex="0" aria-label="Mask canvas. Arrow keys move the brush. Enter paints or places a shape." hidden></canvas>
            <canvas id="selection-overlay" tabindex="0" aria-label="${layerCopy.instruction}" hidden></canvas>
          </div>
          </div>
          <div class="transport">
            <button id="play" class="icon-only" aria-label="Pause animation" title="Pause animation"></button>
            <input id="scrubber" type="range" aria-label="Timeline" min="0" max="5" step=".01" value="0">
            <span class="time" id="time-readout"></span>
          </div>
          <p class="style-mobile-cue">Scroll down to preview effects ↓</p>
          <div class="preview-controls">
            <label class="loop-control">Playback <select id="loop" aria-label="Loop mode"><option value="loop">Loop</option><option value="ping-pong">Ping-pong</option><option value="once">Once</option></select></label>
            <label class="loop-control">Aspect <select id="quick-aspect" aria-label="Preview aspect ratio"><option value="1:1">1:1</option><option value="9:16">9:16</option><option value="16:9">16:9</option><option value="original">Original</option></select></label>
            <label class="preview-size-control">Size <input id="preview-size-slider" type="range" min="280" max="680" step="10" value="600" aria-label="Preview size"><output id="preview-size-value">600px</output></label>
            <label class="hover-preview-toggle"><input id="test-hover" type="checkbox"> Test hover</label>
          </div>
          <p id="editor-error" class="inline-error" role="alert"></p>
        </section>
        <aside class="editor-sidebar" aria-label="Animation styles and settings">
          ${stylePickerMarkup}
          <div id="settings-panel" class="control-panel glass glass-2" aria-label="Editor settings">
          ${groups.map(([id, label]) => Collapsible(label, "", { id, open: id === "effect" })).join("")}
          <p class="keyboard-note">Space: play/pause · Ctrl+Z: undo · Double-click slider: reset</p>
          </div>
        </aside>
      </div>
      <div id="mobile-export"></div>
      <div class="drop-overlay glass glass-3" hidden><strong>Drop to replace</strong></div>
    </main>`;
}
