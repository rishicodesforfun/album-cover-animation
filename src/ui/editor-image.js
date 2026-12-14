import { Button } from "./components/button.js";
import { Modal } from "./components/modal.js";
import { mountCoverSearch } from "./cover-search.js";
import { loadImage } from "../engine/image.js";
import { coverCopy } from "./content.js";

export function mountImageChange(root, replace, onError) {
  const change = root.querySelector("#change-image");
  const input = root.querySelector("#change-file");
  let dialog, active = true;
  change.onclick = () => {
    if (dialog) return;
    dialog = Modal(coverCopy.change, `
      <div class="dialog-head"><h2>${coverCopy.change}</h2>
      ${Button({ label: coverCopy.close, glyph: "close", iconOnly: true, variant: "ghost" })}</div>
      ${Button({ id: "upload-local", label: coverCopy.upload })}
      <div class="change-cover-search"></div>`);
    const stop = mountCoverSearch(dialog.querySelector(".change-cover-search"), (next) => {
      dialog.close();
      replace(next);
    });
    dialog.querySelector(".dialog-head button").onclick = () => dialog.close();
    dialog.querySelector("#upload-local").onclick = () => {
      dialog.close();
      input.click();
    };
    dialog.onclose = () => {
      stop();
      dialog.remove();
      dialog = null;
    };
    dialog.showModal();
  };
  input.onchange = async () => {
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    try {
      const image = await loadImage(file);
      if (active) replace(image);
    } catch (error) {
      if (active) onError(error);
    }
  };
  return {
    get open() { return !!dialog?.open; },
    destroy() {
      active = false;
      dialog?.close();
    },
  };
}
