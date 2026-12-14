import { Button } from "./components/button.js";
import { Modal } from "./components/modal.js";
import { mountAlbumSearch } from "./album-search.js";
import { loadImage } from "../engine/image.js";

export function pickReelCover(useImage) {
  const dialog = Modal(
    "Use my cover",
    `
    <div class="dialog-head"><h2>Use my cover</h2>${Button({ id: "close-reel-cover", label: "Close cover picker", iconOnly: true, glyph: "close", variant: "ghost" })}</div>
    <div class="reel-search"></div>
    ${Button({ id: "upload-reel-cover", label: "Upload a cover", glyph: "upload", variant: "primary" })}
    <input type="file" accept="image/png,image/jpeg,image/webp" hidden><p class="inline-error" role="alert"></p>`,
  );
  dialog.classList.add("glass", "glass-3");
  const input = dialog.querySelector("input[type=file]");
  const error = dialog.querySelector(".inline-error");
  function choose(image) {
    if (!dialog.open) return;
    dialog.close();
    useImage(image);
  }
  const stop = mountAlbumSearch(dialog.querySelector(".reel-search"), {
    select: choose,
    upload: () => input.click(),
  });
  dialog.querySelector("#upload-reel-cover").onclick = () => input.click();
  dialog.querySelector("#close-reel-cover").onclick = () => dialog.close();
  input.onchange = async () => {
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    try {
      choose(await loadImage(file));
    } catch (problem) {
      error.textContent = problem.message;
    }
  };
  dialog.onclose = () => {
    stop();
    dialog.remove();
  };
  dialog.showModal();
  return () => dialog.close();
}
