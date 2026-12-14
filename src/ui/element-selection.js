import { layerCanvas } from "../engine/layers.js";
import { layerCopy as copy } from "./content.js";

export function createSelection(overlay, painter, getImage, update, fail) {
  let worker,
    active = false,
    ready = false,
    mask,
    outline,
    points = [],
    id = 0,
    inFlight = false,
    sent = 0;
  let cursor,
    timer,
    error = "",
    progress = 0;
  const ctx = overlay.getContext("2d");
  const negative = () =>
    overlay.closest(".editor").querySelector("[data-key=negativePoint]")
      ?.checked;
  function draw() {
    if (!active) return;
    const { x, y, w, h } = painter.crop();
    const W = overlay.width,
      H = overlay.height;
    ctx.clearRect(0, 0, W, H);
    const accent = getComputedStyle(document.documentElement)
      .getPropertyValue("--focus")
      .trim();
    if (outline) {
      ctx.drawImage(outline, x, y, w, h, 0, 0, W, H);
      ctx.save();
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    const unit = W / overlay.clientWidth || 1;
    const coord = (p) => [((p.x - x) * W) / w, ((p.y - y) * H) / h];
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2 * unit;
    for (const point of [...points, cursor]) {
      const [a, b] = coord(point);
      ctx.beginPath();
      ctx.arc(a, b, 6 * unit, 0, Math.PI * 2);
      ctx.moveTo(a - 4 * unit, b);
      ctx.lineTo(a + 4 * unit, b);
      if (point.positive !== false) {
        ctx.moveTo(a, b - 4 * unit);
        ctx.lineTo(a, b + 4 * unit);
      }
      ctx.stroke();
    }
  }
  function preview(width, height, buffer) {
    const pixels = new Uint8Array(buffer);
    mask = layerCanvas(width, height);
    outline = layerCanvas(width, height);
    const m = mask.getContext("2d"),
      o = outline.getContext("2d");
    const bitmap = m.createImageData(width, height),
      edge = o.createImageData(width, height);
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const i = y * width + x,
          v = pixels[i],
          k = i * 4;
        bitmap.data[k] = bitmap.data[k + 1] = bitmap.data[k + 2] = v;
        bitmap.data[k + 3] = 255;
        if (v < 128) continue;
        const boundary =
          x === 0 ||
          y === 0 ||
          x === width - 1 ||
          y === height - 1 ||
          pixels[i - 1] < 128 ||
          pixels[i + 1] < 128 ||
          pixels[i - width] < 128 ||
          pixels[i + width] < 128;
        edge.data[k] = edge.data[k + 1] = edge.data[k + 2] = 255;
        edge.data[k + 3] =
          boundary && Math.floor((x + y) / 6) % 2 === 0 ? 255 : 50;
      }
    m.putImageData(bitmap, 0, 0);
    o.putImageData(edge, 0, 0);
    draw();
  }
  function reject() {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
    ready = false;
    inFlight = false;
    if (!active) return;
    error = copy.failed;
    fail(new Error(error));
    update();
  }
  function request() {
    if (!active || !ready || inFlight || !points.some((p) => p.positive))
      return;
    inFlight = true;
    sent = id;
    timer = setTimeout(reject, 45000);
    worker.postMessage({ type: "predict", id, points });
    update();
  }
  function createWorker() {
    worker = new Worker(
      new URL("../engine/selection.worker.js", import.meta.url),
      { type: "module" },
    );
    worker.onerror = (event) => {
      event.preventDefault();
      reject();
    };
    worker.onmessage = ({ data }) => {
      if (data.type === "error") {
        reject();
        return;
      }
      if (data.type === "progress") {
        progress = Math.max(progress, data.progress || 0);
        if (active) update();
        return;
      }
      clearTimeout(timer);
      if (data.type === "ready") {
        ready = true;
        request();
      }
      if (data.type === "mask") {
        inFlight = false;
        if (active && data.id === id)
          preview(data.width, data.height, data.pixels);
        if (sent !== id) request();
      }
      if (active) update();
    };
    const image = getImage(),
      width = image.width,
      height = image.height;
    const pixels = image.getContext("2d").getImageData(0, 0, width, height)
      .data.buffer;
    timer = setTimeout(reject, 90000);
    worker.postMessage({ type: "init", pixels, width, height }, [pixels]);
  }
  function add(point, positive) {
    if (!active || error || points.length >= 24) return;
    points.push({ ...point, positive });
    id++;
    mask = null;
    outline = null;
    draw();
    request();
    update();
  }
  overlay.onpointerdown = (e) => {
    if (e.button === 0 || e.button === 2)
      add(painter.point(e), !(e.altKey || e.button === 2 || negative()));
  };
  overlay.oncontextmenu = (e) => e.preventDefault();
  overlay.onkeydown = (e) => {
    if (
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter"].includes(
        e.key,
      )
    )
      return;
    e.preventDefault();
    if (e.key === "Enter") {
      add(cursor, !(e.altKey || negative()));
      return;
    }
    const move = e.shiftKey ? 20 : 6,
      image = getImage();
    cursor.x = Math.max(
      0,
      Math.min(
        image.width - 1,
        cursor.x + move * ((e.key === "ArrowRight") - (e.key === "ArrowLeft")),
      ),
    );
    cursor.y = Math.max(
      0,
      Math.min(
        image.height - 1,
        cursor.y + move * ((e.key === "ArrowDown") - (e.key === "ArrowUp")),
      ),
    );
    draw();
  };
  function cancel() {
    active = false;
    id++;
    points = [];
    mask = null;
    outline = null;
    overlay.hidden = true;
  }
  return {
    get active() {
      return active;
    },
    get ready() {
      return ready;
    },
    get mask() {
      return mask;
    },
    get status() {
      return (
        error ||
        (!ready ? copy.downloading : inFlight ? copy.selecting : copy.ready)
      );
    },
    get downloading() {
      return !ready && !error;
    },
    get progress() {
      return progress;
    },
    start() {
      const image = getImage();
      active = true;
      error = "";
      points = [];
      mask = null;
      outline = null;
      cursor = { x: image.width / 2, y: image.height / 2 };
      overlay.hidden = false;
      overlay.focus({ preventScroll: true });
      draw();
      if (!worker)
        try {
          progress = 0;
          createWorker();
        } catch {
          reject();
        }
    },
    draw,
    cancel,
    reset() {
      cancel();
      clearTimeout(timer);
      worker?.terminate();
      worker = null;
      ready = false;
      inFlight = false;
    },
  };
}
