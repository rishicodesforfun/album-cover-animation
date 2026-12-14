import { Button } from "./components/button.js";
import { escapeHTML } from "./components/text.js";
import { Modal } from "./components/modal.js";
import { fetchArtwork } from "../search/index.js";
import { config } from "../search/config.js";

export function pickArtwork(album, options, signal, prefetched) {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve(null);
    const dialog = Modal(
      "Choose artwork",
      `
      <div class="dialog-head"><h2>Choose artwork</h2>${Button({ id: "close-artwork", label: "Close artwork picker", glyph: "close", iconOnly: true, variant: "ghost" })}</div>
      <p class="panel-help">${escapeHTML(album.title)} · ${escapeHTML(album.artist)}</p>
      <div class="artwork-preview"><img alt=""></div>
      <div class="artwork-options" role="group" aria-label="Artwork variants">${options
        .map(
          (option, i) =>
            `<button type="button" data-variant="${i}" aria-pressed="false"><img loading="lazy" src="${escapeHTML(option.thumb)}" alt=""><span>${escapeHTML(option.label)}</span></button>`,
        )
        .join("")}</div>
      <p class="inline-error artwork-error" role="status"></p>
      <div class="button-row">${Button({ id: "back-artwork", label: "Back" })}${Button({ id: "animate-artwork", label: "Animate this one", variant: "primary" })}</div>`,
    );
    dialog.classList.add("glass", "glass-3", "artwork-picker");
    const preview = dialog.querySelector(".artwork-preview img");
    const error = dialog.querySelector(".artwork-error");
    const action = dialog.querySelector("#animate-artwork");
    const buttons = [...dialog.querySelectorAll("[data-variant]")];
    let current,
      objectURL,
      controller,
      result = null;
    function dismiss() {
      dialog.close();
    }
    function select(index, focus = false) {
      controller?.abort();
      if (objectURL) URL.revokeObjectURL(objectURL);
      objectURL = null;
      current = index;
      action.disabled = true;
      error.textContent = "Checking artwork…";
      const item = options[index];
      for (const [i, button] of buttons.entries())
        button.setAttribute("aria-pressed", String(i === index));
      if (focus) buttons[index].focus();
      preview.src = item.thumb;
      const request = (controller = new AbortController());
      const combined = AbortSignal.any([
        signal,
        request.signal,
        AbortSignal.timeout(config.TIMEOUT_MS),
      ]);
      const pending =
        index === 0
          ? (prefetched ?? fetchArtwork(item, combined))
          : fetchArtwork(item, combined);
      pending
        .then((blob) => {
          if (request.signal.aborted || signal.aborted || current !== index)
            return;
          objectURL = URL.createObjectURL(blob);
          preview.src = objectURL;
          action.disabled = false;
          error.textContent = "";
          action.onclick = () => {
            result = blob;
            dismiss();
          };
        })
        .catch(() => {
          if (request.signal.aborted || signal.aborted) return;
          error.textContent = "This image could not be loaded. ";
          const link = document.createElement("a");
          link.href = item.fallback ?? item.full;
          link.target = "_blank";
          link.rel = "noopener";
          link.textContent = "Download it and drop it in";
          error.append(link);
        });
    }
    dialog.querySelector("#close-artwork").onclick = dismiss;
    dialog.querySelector("#back-artwork").onclick = dismiss;
    buttons.forEach((button, i) => (button.onclick = () => select(i)));
    dialog.querySelector(".artwork-options").onkeydown = (event) => {
      const delta =
        event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
      if (!delta) return;
      event.preventDefault();
      select((current + delta + options.length) % options.length, true);
    };
    dialog.onclose = () => {
      signal.removeEventListener("abort", dismiss);
      controller?.abort();
      if (objectURL) URL.revokeObjectURL(objectURL);
      dialog.remove();
      resolve(result);
    };
    signal.addEventListener("abort", dismiss, { once: true });
    dialog.showModal();
    select(0);
  });
}
