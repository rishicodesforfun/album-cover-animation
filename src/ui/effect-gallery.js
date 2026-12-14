import { effects } from "../effects/index.js";
import { generatedCover } from "../showcase/covers.js";
import { effectFilter, mountEffectFilter } from "./effect-filter.js";
import { Button } from "./components/button.js";
import { Modal } from "./components/modal.js";
import { thumbnails } from "./thumbnails.js";

export function cards(items = effects) {
  return items
    .map(
      (effect) => `
    <button class="effect-card glass glass-2" data-effect="${effect.id}" data-tags="${effect.tags.join(" ")}" aria-label="Use ${effect.name}">
      <canvas width="144" height="144" data-thumbnail="${effect.id}" aria-hidden="true"></canvas>
      <span class="card-label"><span>${effect.name}</span></span>
    </button>`,
    )
    .join("");
}

export function mountGallery(trigger, open, fail) {
  let closeBrowser;
  trigger.onclick = () => {
    const image = generatedCover("drift");
    const dialog = Modal(
      "Browse effects",
      `
      <div class="dialog-head"><h2>Browse all 24 effects</h2>
      ${Button({ label: "Close effects", glyph: "close", variant: "ghost", iconOnly: true })}</div>
      ${effectFilter()}<div class="effect-grid">${cards()}</div>`,
    );
    dialog.classList.add("glass", "glass-3", "effects-modal");
    const grid = dialog.querySelector(".effect-grid");
    mountEffectFilter(dialog.querySelector(".effect-filter"), grid);
    const stopThumbs = thumbnails(grid, image, fail, {
      maxLive: 4,
      posters: true,
    });
    grid.onclick = (event) => {
      const button = event.target.closest("[data-effect]");
      if (button) open(image, button.dataset.effect);
    };
    dialog.querySelector(".dialog-head button").onclick = () => dialog.close();
    closeBrowser = () => dialog.close();
    dialog.onclose = () => {
      stopThumbs();
      dialog.remove();
      closeBrowser = null;
    };
    dialog.showModal();
  };
  return () => closeBrowser?.();
}
