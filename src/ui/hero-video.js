import videoUrl from "../assets/hero.mp4?url";
import phoneVideoUrl from "../assets/hero-phone.mp4?url";
import posterUrl from "../assets/hero-poster.webp?url";
import { icon } from "./icons.js";

export const heroVideo = `
  <video class="hero-video" poster="${posterUrl}" muted loop playsinline
    preload="none" aria-hidden="true"></video>
  <button class="hero-video-toggle icon-only" type="button"
    aria-label="Pause background video" hidden>${icon("pause")}</button>
`;

export function mountHeroVideo(hero) {
  const video = hero.querySelector("video");
  const toggle = hero.querySelector(".hero-video-toggle");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const phone = matchMedia("(max-width: 600px)");
  let wantsPlayback = !motion.matches;
  let visible = false;
  let disposed = false;

  function updateLabel() {
    toggle.setAttribute(
      "aria-label",
      wantsPlayback ? "Pause background video" : "Play background video",
    );
    toggle.innerHTML = icon(wantsPlayback ? "pause" : "play");
  }

  function sync() {
    updateLabel();
    if (!wantsPlayback || !visible || document.hidden) {
      video.pause();
      return;
    }
    video.muted = true;
    if (!video.hasAttribute("src"))
      video.src = phone.matches ? phoneVideoUrl : videoUrl;
    video.play().catch((error) => {
      if (disposed || error.name === "AbortError") return;
      wantsPlayback = false;
      updateLabel();
    });
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const preferenceChanged = () => {
    wantsPlayback = !motion.matches;
    if (!wantsPlayback) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    sync();
  };
  toggle.onclick = () => {
    wantsPlayback = !wantsPlayback;
    sync();
  };
  video.addEventListener("error", () => {
    video.removeAttribute("src");
    video.load();
    toggle.hidden = true;
  });
  updateLabel();
  toggle.hidden = false;
  observer.observe(hero);
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", preferenceChanged);

  return () => {
    disposed = true;
    observer.disconnect();
    document.removeEventListener("visibilitychange", sync);
    motion.removeEventListener("change", preferenceChanged);
    video.pause();
    video.removeAttribute("src");
    video.load();
  };
}
