import { exportClip, supportedWebM } from "../export/exporter.js";
import { Select, Slider, Toggle, toast } from "./components.js";
import { icon } from "./icons.js";
export function exportDialog({
  image,
  effect,
  params,
  style,
  layers,
  onClose,
}) {
  const dialog = document.createElement("dialog");
  dialog.setAttribute("aria-label", "Export your animation");
  let format = "webm",
    url,
    controller,
    busy = false;
  const options = { ...style };
  dialog.innerHTML = `<div class="dialog-head"><h2>Ready to move.</h2><button id="close-export" class="icon-only quiet" aria-label="Close export">${icon("close")}</button></div><p class="panel-help">Rendered here. Saved wherever you like.</p><div class="format-chips" aria-label="Export format">${["webm", "gif", "png"].map((f) => `<button data-format="${f}" aria-pressed="${f === format}">${f === "png" ? "PNG ZIP" : f.toUpperCase()}</button>`).join("")}</div><div class="export-fields">${Slider({ key: "duration", label: "Duration (seconds)", min: 3, max: 8, step: 0.5, default: 5 }, options.duration, "export")}${Select("Frames per second", "fps", [24, 30, 60], options.fps, "export")}<div class="export-wide">${Select("Aspect ratio", "aspect", ["1:1", "9:16", "16:9", "original"], options.aspect, "export")}${Toggle("Transparent background", "transparent", false, "export")}</div></div><p id="format-note" class="keyboard-note"></p><p id="export-error" class="inline-error" role="alert"></p><button id="start-export" class="primary export-start">Export clip</button><div class="export-progress" hidden><progress value="0" max="1" aria-label="Export progress"></progress><p class="export-status" role="status"></p><button id="cancel-export" class="quiet">Cancel export</button></div><a id="download" class="download-button" hidden>Download</a>`;
  document.body.append(dialog);
  dialog.showModal();
  const q = (s) => dialog.querySelector(s);
  function close() {
    controller?.abort();
    if (url) URL.revokeObjectURL(url);
    dialog.close();
    dialog.remove();
    onClose?.();
  }
  q("#close-export").onclick = close;
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  function update() {
    const supported = supportedWebM(),
      alpha = format !== "webm" || supported.some((t) => t.includes("vp9"));
    const toggle = q("[data-key=transparent]");
    toggle.disabled = !alpha;
    toggle.closest("label").title = alpha
      ? "Preserves existing transparent pixels; does not remove an opaque background."
      : "No VP9 encoder available. Use GIF or PNG for transparency.";
    if (!alpha) toggle.checked = false;
    q("#format-note").textContent =
      format === "webm"
        ? supported.length
          ? "1080px max · Real-time recording. Keep this tab visible. VP9 alpha playback varies by browser; PNG is lossless."
          : "WebM recording is unavailable here. Choose GIF or PNG ZIP."
        : format === "gif"
          ? "480px max · Frame-by-frame · GIF uses 256 colors and binary transparency."
          : "1080px max · Frame-by-frame · One lossless PNG per frame. Large exports can use substantial memory.";
    q("#start-export").disabled = format === "webm" && !supported.length;
  }
  q(".format-chips").onclick = (e) => {
    const b = e.target.closest("[data-format]");
    if (!b || busy) return;
    format = b.dataset.format;
    dialog
      .querySelectorAll("[data-format]")
      .forEach((el) => el.setAttribute("aria-pressed", el === b));
    update();
  };
  dialog.addEventListener("input", (e) => {
    if (e.target.type === "range") {
      e.target.closest("label").querySelector("output").value = Number(
        e.target.value,
      ).toFixed(1);
      e.target.style.setProperty(
        "--fill",
        `${((e.target.value - 3) / 5) * 100}%`,
      );
    }
  });
  q("#cancel-export").onclick = () => controller?.abort();
  q("#start-export").onclick = async () => {
    if (busy) return;
    busy = true;
    controller = new AbortController();
    q("#export-error").textContent = "";
    q("#download").hidden = true;
    q(".export-progress").hidden = false;
    q("progress").value = 0;
    q(".export-status").textContent = "Preparing frames…";
    q("#cancel-export").hidden = false;
    dialog
      .querySelectorAll("input,select,[data-format],#start-export")
      .forEach((el) => (el.disabled = true));
    options.duration = Number(q("[data-key=duration]").value);
    options.fps = Number(q("[data-key=fps]").value);
    options.aspect = q("[data-key=aspect]").value;
    try {
      const blob = await exportClip({
        image,
        effect,
        params,
        layers,
        style: options,
        format,
        transparent: q("[data-key=transparent]").checked,
        signal: controller.signal,
        onCodec: (codec) => toast(`Recording with ${codec}.`),
        onProgress: (p) => {
          q("progress").value = p;
          q(".export-status").textContent =
            `RENDERING · ${Math.round(p * 100)}%`;
        },
      });
      if (!dialog.isConnected) return;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob);
      const link = q("#download");
      link.href = url;
      link.download = `anim-album-${effect.id}.${format === "png" ? "zip" : format}`;
      link.textContent = `Download ${format === "png" ? "ZIP" : format.toUpperCase()} · ${(blob.size / 1048576).toFixed(1)} MB`;
      link.hidden = false;
      q(".export-status").textContent = "DONE · Your cover has places to be.";
      link.focus();
    } catch (e) {
      if (!dialog.isConnected) return;
      const message =
        e.name === "AbortError"
          ? "Export canceled. Your settings are unchanged."
          : `Export failed: ${e.message}`;
      q("#export-error").textContent = message;
      toast(message);
      q(".export-status").textContent = "";
    } finally {
      busy = false;
      if (dialog.isConnected) {
        dialog
          .querySelectorAll("input,select,[data-format],#start-export")
          .forEach((el) => (el.disabled = false));
        q("#cancel-export").hidden = true;
        update();
      }
    }
  };
  update();
  return close;
}
