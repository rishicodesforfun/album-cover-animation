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

export function landing(root, open) {
  root.innerHTML = `
    <header class="site-header glass">
      ${wordmark}
      ${Button({ id: "nav-upload", label: "Upload a cover", variant: "primary" })}
    </header>
    <main>
      <section class="hero">
        ${sceneMarkup}
        <div class="hero-content">
          <p class="hero-chip glass">24 animation styles / runs in your browser</p>
          <h1>Make your cover <em class="gradient-text">move.</em></h1>
          <p class="lead">Search for an album or drop in your own cover. Pick a style, export a clip. Everything stays in your browser.</p>
          ${command("Upload")}
          <p id="landing-error" class="inline-error" role="alert"></p>
          ${Button({ id: "sample", label: "or try the sample cover", variant: "ghost" })}
          <p class="hero-privacy">${icon("lock")} Images never leave your browser</p>
        </div>
        ${sceneControls}
      </section>
      <div id="showcase"></div>
      <section class="section export-strip" aria-label="Export formats">
        <div class="format-grid">${formats.map(([name, copy]) => `<article class="glass glass-2"><h3>${name}</h3><p>${copy}</p></article>`).join("")}</div>
        <p>Use PNG frames for lossless transparency.</p>
      </section>
      <section class="section closing-section">
        <div class="closing glass glass-2"><h2>Your cover, moving in under a minute.</h2>${command("Upload")}</div>
      </section>
    </main>
    <footer class="footer">${wordmark}<div><p>${coverCopy.privacy}</p><p>${coverCopy.rights}</p></div>
      <a href="https://github.com/rishicodesforfun/album-cover-animation" target="_blank" rel="noopener">GitHub</a>
    </footer>
    <input id="upload" type="file" accept="image/png,image/jpeg,image/webp" hidden>
    <div class="drop-overlay glass glass-3" hidden><strong>Drop to animate</strong></div>`;

  const q = (selector) => root.querySelector(selector);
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
