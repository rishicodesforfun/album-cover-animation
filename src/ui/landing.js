import { Button } from "./components/button.js";
import { toast } from "./components/toast.js";
import { mountAlbumSearch } from "./album-search.js";
import {
  mountSceneControls,
  sceneMarkup,
  sceneControls,
} from "./scene-controls.js";
import { mountGallery } from "./effect-gallery.js";
import { mountShowcase } from "./showcase.js";
import { coverCopy } from "./content.js";
import { icon } from "./icons.js";
import { generatedCover } from "../showcase/covers.js";
import { loadImage } from "../engine/image.js";
import { embedCode, playerName, recipeName } from "../embed/recipe.js";
import { escapeHTML } from "./components/text.js";

export const wordmark =
  '<a class="wordmark" href="#" aria-label="phanim home">phanim<span aria-hidden="true"></span></a>';
function command(label) {
  return `<div class="command-bar glass glass-2"><div class="command-search"></div>
    ${Button({ label, glyph: "upload", variant: "primary" })}</div>`;
}
const formats = [
  ["WebM", "A video clip for websites."],
  ["GIF", "A loop that plays in most apps."],
  ["PNG frames", "A lossless sequence for editing."],
];
const demo = "./embed-demo/";
const site = new URL(import.meta.env.BASE_URL, document.baseURI);
const demoCode = embedCode(
  new URL(demo, site).href,
  "Animated Solar artwork",
  new URL(playerName, site).href,
);

function startPlayer() {
  if (document.querySelector("script[data-phanim-runtime]")) return;
  const script = document.createElement("script");
  script.type = "module";
  script.src = import.meta.env.BASE_URL + playerName;
  script.dataset.phanimRuntime = "";
  document.head.append(script);
}

export function landing(root, open) {
  root.innerHTML = `
    <header class="site-header glass">
      ${wordmark}
      ${Button({ id: "nav-upload", label: "Create an embed", variant: "primary" })}
    </header>
    <main>
      <section class="hero">
        ${sceneMarkup}
        <div class="hero-content">
          <p class="hero-chip glass">Interactive images for the web</p>
          <h1>Make any photo <em class="gradient-text">interactive.</em></h1>
          <p class="lead">Animate the whole image or just one part, then embed it on your website.</p>
          ${command("Upload")}
          <p id="landing-error" class="inline-error" role="alert"></p>
          ${Button({ id: "sample", label: "or try the sample cover", variant: "ghost" })}
          <p class="hero-privacy">${icon("lock")} Images are processed in your browser</p>
        </div>
        <figure class="embed-demo glass glass-2">
          <phanim-player src="${demo}${recipeName}" poster="${demo}poster.png" alt="Animated Solar artwork" style="--phanim-ratio: 1">
            <img src="${demo}poster.png" alt="Solar artwork" width="480" height="480">
          </phanim-player>
          <figcaption>
            <span>Website embed</span>
            ${Button({ id: "copy-demo", label: "Copy embed code", variant: "ghost" })}
          </figcaption>
          <pre><code>${escapeHTML(demoCode)}</code></pre>
        </figure>
        ${sceneControls}
      </section>
      <div id="showcase"></div>
      <section class="section export-strip" aria-label="Export formats">
        <div class="format-grid">${formats.map(([name, copy]) => `<article class="glass glass-2"><h3>${name}</h3><p>${copy}</p></article>`).join("")}</div>
        <p>Use PNG frames for lossless transparency.</p>
      </section>
      <section class="section closing-section">
        <div class="closing glass glass-2"><h2>Make an image move on your site.</h2>${command("Upload")}</div>
      </section>
    </main>
    <footer class="footer">${wordmark}<div><p>${coverCopy.privacy}</p><p>${coverCopy.rights}</p></div>
      <a href="https://github.com/rishicodesforfun/album-cover-animation" target="_blank" rel="noopener">GitHub</a>
    </footer>
    <input id="upload" type="file" accept="image/png,image/jpeg,image/webp" hidden>
    <div class="drop-overlay glass glass-3" hidden><strong>Drop to animate</strong></div>`;

  const q = (selector) => root.querySelector(selector);
  startPlayer();
  q("#copy-demo").onclick = async () => {
    try {
      await navigator.clipboard.writeText(demoCode);
      toast("Embed code copied.");
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(q(".embed-demo code"));
      selection.removeAllRanges();
      selection.addRange(range);
      toast("Select and copy the embed code.");
    }
  };
  const input = q("#upload"),
    overlay = q(".drop-overlay"),
    error = q("#landing-error");
  let mounted = true,
    enters = 0;
  function fail(problem) {
    error.textContent = problem.message;
    toast(problem.message);
  }
  async function upload(file) {
    if (!file) return;
    error.textContent = "";
    try {
      const image = await loadImage(file);
      if (mounted) open(image);
    } catch (problem) {
      if (mounted) fail(problem);
    }
  }
  input.onchange = () => {
    upload(input.files[0]);
    input.value = "";
  };
  const choose = () => input.click();
  q("#nav-upload").onclick = choose;
  q("#sample").onclick = () => open(generatedCover("rings"));
  const stops = [...root.querySelectorAll(".command-bar")].map((bar) => {
    bar.querySelector(".primary").onclick = choose;
    return mountAlbumSearch(bar.querySelector(".command-search"), {
      select: (image) => open(image),
      upload: choose,
      rotate: bar.closest(".hero") !== null,
    });
  });
  const stopScene = mountSceneControls(q(".hero"));
  const stopReel = mountShowcase(q("#showcase"), open);
  const stopGallery = mountGallery(q("#browse-effects"), open, fail);
  const fileDrag = (event) => event.dataTransfer?.types.includes("Files");
  function enter(event) {
    if (!fileDrag(event)) return;
    event.preventDefault();
    enters++;
    overlay.hidden = false;
  }
  function leave(event) {
    if (!fileDrag(event)) return;
    enters = Math.max(0, enters - 1);
    overlay.hidden = enters > 0 ? false : true;
  }
  function drag(event) {
    if (fileDrag(event)) event.preventDefault();
  }
  function drop(event) {
    if (!fileDrag(event)) return;
    event.preventDefault();
    enters = 0;
    overlay.hidden = true;
    upload(event.dataTransfer.files[0]);
  }
  const listeners = [
    ["dragenter", enter],
    ["dragleave", leave],
    ["dragover", drag],
    ["drop", drop],
  ];
  for (const [name, listener] of listeners)
    window.addEventListener(name, listener);
  const header = q(".site-header");
  function nav() {
    header.classList.toggle("scrolled", scrollY >= 40);
  }
  window.addEventListener("scroll", nav, { passive: true });
  nav();
  const reveal = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.add("revealed");
          reveal.unobserve(entry.target);
        }
    },
    { threshold: 0.08 },
  );
  root.querySelectorAll(".format-grid article, .closing").forEach((item, i) => {
    item.style.setProperty("--reveal-delay", `${(i % 3) * 70}ms`);
    reveal.observe(item);
  });
  return () => {
    mounted = false;
    stops.forEach((stop) => stop());
    stopScene();
    stopReel();
    stopGallery();
    reveal.disconnect();
    window.removeEventListener("scroll", nav);
    for (const [name, listener] of listeners)
      window.removeEventListener(name, listener);
  };
}
