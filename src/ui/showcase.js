import { Renderer } from "../engine/renderer.js";
import { layerCanvas } from "../engine/layers.js";
import { Button } from "./components/button.js";
import { icon } from "./icons.js";
import { sets } from "../showcase/sets.js";
import { generatedCover, coverRegions } from "../showcase/covers.js";
import { preparedClip } from "../showcase/clip.js";
import { pickReelCover } from "./reel-cover.js";

const wrap = (index, length) => (index + length) % length;
export function mountShowcase(root, open) {
  root.innerHTML = `
    <section class="reel-frame glass glass-2" aria-label="Animation reel">
      <div class="reel-visual">
        <div class="reel-stage"><div class="reel-art"><canvas width="480" height="480" role="img" aria-label="Animated generated cover"></canvas></div></div>
        <p class="reel-caption"></p>
        <div class="reel-actions">
          ${Button({ id: "reel-open", label: "Open in editor", variant: "primary" })}
          ${Button({ id: "reel-custom", label: "Use my cover" })}
          ${Button({ id: "browse-effects", label: "Browse effects", variant: "ghost" })}
        </div>
      </div>
      <div class="reel-choices">
        <div class="reel-sets" role="group" aria-label="Reel sets">${sets
          .map(
            (set, i) =>
              `<div class="reel-set glass glass-2"><button type="button" data-set="${i}" aria-pressed="false">${icon(set.icon)}<span>${set.title}</span><small>${set.clips.length} clips</small></button><div class="reel-steps" role="group" aria-label="${set.title} clips">${set.clips
                .map(
                  (clip, j) =>
                    `<button type="button" data-step="${j}" aria-label="${clip.title}"><span></span></button>`,
                )
                .join("")}</div></div>`,
          )
          .join("")}</div>
        <div class="reel-transport">
          ${Button({ id: "reel-prev", label: "Previous clip", glyph: "arrow", iconOnly: true })}
          ${Button({ id: "reel-pause", label: "Pause reel", glyph: "pause", iconOnly: true })}
          ${Button({ id: "reel-next", label: "Next clip", glyph: "arrow", iconOnly: true })}
        </div>
        <p class="reel-status" role="status"></p>
      </div>
    </section>`;
  const q = (value) => root.querySelector(value);
  const visual = q(".reel-stage"),
    art = q(".reel-art");
  const canvas = q("canvas"),
    frameElement = q(".reel-frame");
  const status = q(".reel-status"),
    pause = q("#reel-pause"),
    editor = q("#reel-open");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const covers = new Map(),
    masks = new WeakMap();
  const tiny = layerCanvas(8, 8),
    glowCtx = tiny.getContext("2d", { willReadFrequently: true });
  let renderer,
    poster,
    image,
    userImage,
    recipe,
    closePicker,
    frame = 0,
    revision = 0;
  let visible = false,
    disposed = false,
    hovering = false,
    focused = false,
    playing = true;
  let setIndex = 0,
    clipIndex = 0,
    elapsed = 0,
    last = 0,
    glowAt = -Infinity,
    dirty = false;
  const set = () => sets[setIndex];
  const clip = () => set().clips[clipIndex];

  function usePoster() {
    renderer?.dispose();
    renderer = null;
    if (!poster) {
      const still = document.createElement("canvas");
      still.width = canvas.width;
      still.height = canvas.height;
      still.setAttribute("role", "img");
      still.setAttribute("aria-label", "Static generated cover");
      canvas.replaceWith(still);
      poster = still.getContext("2d");
    }
    status.textContent = "Showing a still cover. Live playback needs WebGL2.";
    editor.disabled = true;
    pause.hidden = true;
  }
  function ensureRenderer() {
    if (renderer || poster) return;
    try {
      renderer = new Renderer(canvas);
      canvas.addEventListener(
        "renderererror",
        () => {
          usePoster();
          dirty = true;
          sync();
        },
        { once: true },
      );
    } catch {
      usePoster();
    }
  }
  async function prepare() {
    const token = ++revision;
    ensureRenderer();
    const kind = set().cover;
    if (!covers.has(kind)) covers.set(kind, generatedCover(kind));
    const selected = userImage ?? covers.get(kind);
    if (image !== selected) renderer?.setImage(selected);
    image = selected;
    if (!masks.has(image)) masks.set(image, new Map());
    const cache = masks.get(image);
    if (!cache.has(kind) && clip().layers.length && renderer)
      cache.set(kind, coverRegions(image, kind));
    recipe = preparedClip(clip());
    dirty = true;
    sync();
    if (!cache.has(kind)) return;
    try {
      const regions = await cache.get(kind);
      if (token !== revision || disposed) return;
      recipe = preparedClip(clip(), regions);
      dirty = true;
      sync();
    } catch {
      if (!disposed && token === revision)
        status.textContent = "Layer preview could not be prepared.";
    }
  }
  function select(nextSet, nextClip = 0, announce = false) {
    setIndex = nextSet;
    clipIndex = nextClip;
    elapsed = last = 0;
    glowAt = -Infinity;
    for (const [i, row] of [...root.querySelectorAll(".reel-set")].entries()) {
      row
        .querySelector("[data-set]")
        .setAttribute("aria-pressed", String(i === setIndex));
      const progress = row.querySelector(".reel-steps");
      progress.hidden = i !== setIndex;
      for (const [j, button] of [...progress.children].entries()) {
        if (j === clipIndex) button.setAttribute("aria-current", "step");
        else button.removeAttribute("aria-current");
        button.style.setProperty("--progress", Number(j < clipIndex));
      }
    }
    const caption = `${clip().title} ${clip().caption.toLowerCase()}`;
    q(".reel-caption").textContent = caption;
    if (announce && renderer) status.textContent = caption;
    if (visible || renderer || poster) prepare();
  }
  function sync() {
    const active =
      renderer && playing && !hovering && !focused && !reduced.matches;
    if (disposed || !visible || document.hidden || (!dirty && !active)) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    } else if (!frame) frame = requestAnimationFrame(tick);
  }
  function glow(source, now) {
    if (now - glowAt < 400) return;
    glowAt = now;
    glowCtx.drawImage(source, 0, 0, 8, 8);
    const { data } = glowCtx.getImageData(0, 0, 8, 8);
    let r = 0,
      g = 0,
      b = 0;
    for (let i = 0; i < data.length; i += 4) {
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
    }
    visual.style.setProperty(
      "--art-glow",
      `rgb(${Math.round(r / 64)}, ${Math.round(g / 64)}, ${Math.round(b / 64)})`,
    );
  }
  function tick(now) {
    frame = 0;
    const moving =
      renderer && playing && !hovering && !focused && !reduced.matches;
    if (last && now - last < 1000 / 30 && !dirty) {
      sync();
      return;
    }
    if (moving && last) elapsed += Math.min(0.15, (now - last) / 1000);
    last = moving ? now : 0;
    if (elapsed >= clip().duration)
      select(setIndex, wrap(clipIndex + 1, set().clips.length));
    dirty = false;
    if (image && recipe) {
      if (renderer) {
        try {
          renderer.render(recipe.effect, recipe.params, recipe.style, elapsed, {
            layers: recipe.layers,
            useMask: false,
          });
          glow(canvas, now);
        } catch {
          usePoster();
          dirty = true;
        }
      } else if (poster) {
        const scale = poster.canvas.width / Math.min(image.width, image.height);
        const w = image.width * scale,
          h = image.height * scale;
        poster.drawImage(
          image,
          (poster.canvas.width - w) / 2,
          (poster.canvas.height - h) / 2,
          w,
          h,
        );
        glow(poster.canvas, now);
      }
    }
    q(".reel-steps:not([hidden]) [aria-current]").style.setProperty(
      "--progress",
      elapsed / clip().duration,
    );
    sync();
  }
  function step(delta) {
    select(setIndex, wrap(clipIndex + delta, set().clips.length), true);
  }
  function pauseLabel() {
    pause.hidden = reduced.matches || !!poster;
    const label = playing ? "Pause reel" : "Play reel";
    pause.setAttribute("aria-label", label);
    pause.title = label;
    pause.innerHTML = icon(playing ? "pause" : "play");
  }
  q(".reel-sets").onclick = (event) => {
    const target = event.target.closest("[data-set], [data-step]");
    if (!target) return;
    if (target.dataset.set !== undefined)
      select(Number(target.dataset.set), 0, true);
    else select(setIndex, Number(target.dataset.step), true);
  };
  q("#reel-prev").onclick = () => step(-1);
  q("#reel-next").onclick = () => step(1);
  pause.onclick = () => {
    playing = !playing;
    pauseLabel();
    sync();
  };
  editor.onclick = async () => {
    if (!recipe || editor.disabled) return;
    editor.disabled = true;
    const current = image,
      kind = set().cover,
      chosen = clip();
    try {
      const cached = masks.get(current);
      if (!cached.has(kind) && chosen.layers.length)
        cached.set(kind, coverRegions(current, kind));
      const regions = await cached.get(kind);
      if (!disposed) open(current, undefined, preparedClip(chosen, regions));
    } catch {
      if (!disposed) {
        status.textContent = "The editor preset could not be prepared.";
        editor.disabled = false;
      }
    }
  };
  q("#reel-custom").onclick = () => {
    closePicker = pickReelCover((cover) => {
      if (disposed) return;
      userImage = cover;
      select(setIndex, 0, true);
      status.textContent = "Playing this set with your cover.";
    });
  };
  root.onkeydown = (event) => {
    if (
      event.target.matches("[data-set]") &&
      ["ArrowUp", "ArrowDown"].includes(event.key)
    ) {
      event.preventDefault();
      const index = wrap(
        setIndex + (event.key === "ArrowUp" ? -1 : 1),
        sets.length,
      );
      select(index, 0, true);
      q(`[data-set="${index}"]`).focus();
    } else if (["ArrowLeft", "ArrowRight"].includes(event.key)) {
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
      if (event.target.matches("[data-step]"))
        q(".reel-steps:not([hidden]) [aria-current]").focus();
    }
  };
  root.onpointerenter = (event) => {
    if (event.pointerType !== "touch") {
      hovering = true;
      last = 0;
      sync();
    }
  };
  root.onpointerleave = () => {
    hovering = false;
    art.style.transform = "";
    sync();
  };
  visual.onpointermove = (event) => {
    if (reduced.matches || event.pointerType !== "mouse") return;
    const rect = visual.getBoundingClientRect();
    art.style.transform = `perspective(1200px) rotateX(${(0.5 - (event.clientY - rect.top) / rect.height) * 8}deg) rotateY(${((event.clientX - rect.left) / rect.width - 0.5) * 8}deg)`;
  };
  root.onfocusin = () => {
    focused = true;
    last = 0;
    sync();
  };
  root.onfocusout = (event) => {
    focused = root.contains(event.relatedTarget);
    sync();
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !recipe) prepare();
    sync();
  });
  function changedMotion() {
    pauseLabel();
    last = 0;
    dirty = true;
    sync();
  }
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", changedMotion);
  select(0);
  pauseLabel();
  observer.observe(frameElement);
  return () => {
    disposed = true;
    observer.disconnect();
    closePicker?.();
    sync();
    renderer?.dispose();
    document.removeEventListener("visibilitychange", sync);
    reduced.removeEventListener("change", changedMotion);
  };
}
