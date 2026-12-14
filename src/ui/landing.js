import { mountThemeToggle, themeToggle } from "./theme.js";
import { effectFilter, mountEffectFilter } from "./effect-filter.js";
import { mountCoverSearch } from "./cover-search.js";
import { content, coverCopy } from "./content.js";
import { icon } from "./icons.js";
import {
  mountSceneControls,
  sceneMarkup,
  sceneControls,
} from "./scene-controls.js";
import { thumbnails } from "./thumbnails.js";
import { effects } from "../effects/index.js";
import { sampleCover, loadImage } from "../engine/image.js";
import { Button } from "./components/button.js";
import { toast } from "./components.js";

export const wordmark =
  '<a class="wordmark" href="#" aria-label="phanim home">phanim</a>';
export function cards() {
  return effects
    .map(
      (effect) => `
      <button class="effect-card" data-effect="${effect.id}" data-tags="${effect.tags.join(" ")}" aria-label="Use ${effect.name}">
        <canvas width="144" height="144" data-thumbnail="${effect.id}" aria-hidden="true"></canvas>
        <span class="card-label">${effect.name}</span>
      </button>`,
    )
    .join("");
}

export function landing(root, onImage) {
  root.innerHTML = `
    <header class="site-header">
      <div class="header-inner">
        ${wordmark}
        <nav aria-label="Main navigation"><a href="#effects">Effects</a><a href="#faq">FAQ</a>${themeToggle}</nav>
      </div>
    </header>
    <main>
      <section class="hero">
        ${sceneMarkup}
        <div class="hero-content">
          <h1>${content.hero.title}</h1>
          <p class="lead">${content.hero.lead}</p>
          <div class="upload-area">
            ${Button({ id: "dropzone", label: "Upload a photo", glyph: "upload", variant: "primary" })}
            <small>Or drop a PNG, JPG, or WEBP file here</small>
            <input id="upload" type="file" accept="image/png,image/jpeg,image/webp" hidden>
          </div>
          <p id="landing-error" class="inline-error" role="alert"></p>
          <div class="hero-links">
            ${Button({ id: "sample", label: "Try a sample cover", variant: "ghost" })}
          </div>
          <div class="landing-cover-search" id="cover-search"></div>
        </div>
        ${sceneControls}
      </section>
      <section id="effects" class="section">
        <div class="section-head"><h2>${content.effects.title}</h2><p>${content.effects.description}</p></div>
        ${effectFilter()}
        <div class="effect-grid">${cards()}</div>
      </section>
      <div class="why-wrap">
        <section class="section" aria-labelledby="how-title">
          <h2 id="how-title">${content.how.title}</h2>
          <ol class="why-grid">${content.how.steps
            .map(
              (step) =>
                `<li class="why-card">${icon(step.icon)}<h3>${step.title}</h3><p>${step.body}</p></li>`,
            )
            .join("")}</ol>
        </section>
      </div>
      <section id="faq" class="section faq">
        <h2 class="faq-heading">${content.faq.title}</h2>
        ${content.faq.items
          .map(
            ([question, answer]) =>
              `<details><summary>${question}</summary><p>${answer}</p></details>`,
          )
          .join("")}
      </section>
    </main>
    <footer class="footer">
      ${wordmark}<p>${coverCopy.privacy}</p>
      <a class="muted" href="https://github.com/rishicodesforfun/album-cover-animation" target="_blank" rel="noopener">GitHub</a>
    </footer>`;

  const q = (selector) => root.querySelector(selector);
  mountThemeToggle(q(".theme-toggle"));
  const stopSearch = mountCoverSearch(q("#cover-search"), onImage);
  mountEffectFilter(q(".effect-filter"), q(".effect-grid"));
  const sample = sampleCover();
  const stopScene = mountSceneControls(q(".hero"));
  const error = q("#landing-error");
  const input = q("#upload");
  const upload = q(".upload-area");
  const button = q("#dropzone");
  let mounted = true;
  function fail(problem) {
    error.textContent = problem.message;
    button.setAttribute("aria-invalid", "true");
    toast(problem.message);
  }
  const stopThumbs = thumbnails(root, sample, fail);
  async function open(file) {
    if (!file) return;
    error.textContent = "";
    button.removeAttribute("aria-invalid");
    try {
      const image = await loadImage(file);
      if (mounted) onImage(image);
    } catch (problem) {
      if (mounted) fail(problem);
    }
  }
  input.onchange = () => {
    open(input.files[0]);
    input.value = "";
  };
  button.onclick = () => input.click();
  upload.ondragover = (event) => {
    event.preventDefault();
    upload.classList.add("dragover");
  };
  upload.ondragleave = () => upload.classList.remove("dragover");
  upload.ondrop = (event) => {
    event.preventDefault();
    upload.classList.remove("dragover");
    open(event.dataTransfer.files[0]);
  };
  q("#sample").onclick = () => onImage(sample);
  root
    .querySelectorAll("[data-effect]")
    .forEach(
      (button) =>
        (button.onclick = () => onImage(sample, button.dataset.effect)),
    );
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.classList.add("revealed");
        observer.unobserve(target);
      }
    },
    { threshold: 0.1 },
  );
  root
    .querySelectorAll(
      ".section-head, .effect-card, .why-card, .faq-heading, .faq details",
    )
    .forEach((entry) => observer.observe(entry));

  return () => {
    mounted = false;
    stopSearch();
    stopScene();
    stopThumbs();
    observer.disconnect();
  };
}
