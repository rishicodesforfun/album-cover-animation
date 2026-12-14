import { mountThemeToggle, themeToggle } from "./theme.js";
import { effectFilter, mountEffectFilter } from "./effect-filter.js";
import { mountCoverSearch } from "./cover-search.js";
import { coverCopy } from "./content.js";
import { content } from "./content.js";
import { icon } from "./icons.js";
import { mountSceneControls, sceneMarkup, sceneControls } from "./scene-controls.js";
import { thumbnails } from "./thumbnails.js";
import { effects } from "../effects/index.js";
import { sampleCover, loadImage } from "../engine/image.js";
import { toast } from "./components.js";
export const wordmark =
  '<a class="wordmark" href="#" aria-label="phanim home">phanim</a>';
export function cards() {
  return effects
    .map(
      (e, i) =>
        `<button class="effect-card" data-effect="${e.id}" data-tags="${e.tags.join(" ")}" aria-label="Use ${e.name}"><canvas width="144" height="144" data-thumbnail="${e.id}" aria-hidden="true"></canvas><span class="card-label"><span>${e.name}</span><span class="number">0${i + 1}</span></span></button>`,
    )
    .join("");
}
export function landing(root, onImage) {
  root.innerHTML = `<header class="site-header"><div class="header-inner">${wordmark}<nav aria-label="Main navigation"><a href="#effects">Effects</a><a href="#faq">FAQ</a><a class="muted" href="https://github.com/rishicodesforfun/album-cover-animation" target="_blank" rel="noopener">GitHub</a>${themeToggle}</nav></div></header><main><section class="hero">${sceneMarkup}<div class="hero-content"><p class="eyebrow">${content.hero.eyebrow}</p><h1><span class="headline-row"><span class="word">MAKE</span> <span class="word">YOUR</span> <span class="word">COVER</span></span><em><span class="word">MOVE.</span></em></h1><p class="lead">${content.hero.lead}</p><button id="dropzone" class="dropzone">${icon("upload")}<strong>DROP A COVER HERE OR CLICK TO UPLOAD</strong><small>PNG / JPG / WEBP. Resized to 1080px max, locally.</small></button><input id="upload" type="file" accept="image/png,image/jpeg,image/webp" hidden><p id="landing-error" class="inline-error" role="alert"></p><div class="landing-cover-search" id="cover-search"></div><p class="caption">NO ACCOUNT · NO UPLOAD · NO WATERMARK</p><button id="sample" class="quiet sample-button">Try a sample cover</button></div>${sceneControls}</section><section id="effects" class="section"><div class="section-head"><div><p class="eyebrow">${content.effects.eyebrow}</p><h2>${content.effects.title}</h2></div><p>${content.effects.description}</p></div>${effectFilter()}<div class="effect-grid">${cards()}</div></section><div class="why-wrap"><section class="section"><div class="why-heading"><p class="eyebrow">${content.why.eyebrow}</p><h2>${content.why.title}</h2></div><div class="why-grid">${content.why.cards.map((c) => `<article class="why-card">${icon(c.icon)}<h3>${c.title}</h3><p>${c.body}</p></article>`).join("")}</div></section></div><section id="faq" class="section faq"><div class="faq-heading"><p class="eyebrow">${content.faq.eyebrow}</p><h2>${content.faq.title}</h2></div>${content.faq.items.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</section></main><footer class="footer">${wordmark}<p>${content.footer}<br>${coverCopy.privacy}</p></footer>`;
  mountThemeToggle(root.querySelector(".theme-toggle"));
  const stopSearch = mountCoverSearch(
    root.querySelector("#cover-search"),
    onImage,
  );
  mountEffectFilter(
    root.querySelector(".effect-filter"),
    root.querySelector(".effect-grid"),
  );
  const sample = sampleCover();
  const stopScene = mountSceneControls(root.querySelector(".hero")),
    stopThumbs = thumbnails(root, sample, fail);
  function fail(error) {
    root.querySelector("#landing-error").textContent = error.message;
    toast(error.message);
  }
  async function open(file) {
    if (!file) return;
    try {
      const image = await loadImage(file);
      onImage(image);
    } catch (e) {
      fail(e);
    }
  }
  root.querySelector("#upload").onchange = (e) => {
    open(e.target.files[0]);
    e.target.value = "";
  };
  const drop = root.querySelector("#dropzone");
  drop.onclick = () => root.querySelector("#upload").click();
  drop.ondragover = (e) => {
    e.preventDefault();
    drop.classList.add("dragover");
  };
  drop.ondragleave = () => drop.classList.remove("dragover");
  drop.ondrop = (e) => {
    e.preventDefault();
    drop.classList.remove("dragover");
    open(e.dataTransfer.files[0]);
  };
  root.querySelector("#sample").onclick = () => onImage(sample);
  root
    .querySelectorAll("[data-effect]")
    .forEach((b) => (b.onclick = () => onImage(sample, b.dataset.effect)));
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("revealed");
          observer.unobserve(e.target);
        }
      });
    },
    { threshold: 0.1 },
  );
  root
    .querySelectorAll(
      ".section-head, .effect-grid .effect-card, .why-heading, .why-card, .faq-heading, .faq details",
    )
    .forEach((el) => observer.observe(el));
  return () => {
    stopSearch();
    stopScene();
    stopThumbs();
    observer.disconnect();
  };
}
