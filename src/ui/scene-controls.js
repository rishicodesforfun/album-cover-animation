import { mountScene } from "../scene/index.js";
import { Button } from "./components/button.js";
import { icon } from "./icons.js";

export const sceneMarkup =
  '<div class="scene-backdrop"><canvas class="scene-bloom" aria-hidden="true"></canvas><canvas id="signal-hill" aria-hidden="true"></canvas></div>';
export const sceneControls = Button({
  id: "pause-scene",
  label: "Pause background",
  glyph: "pause",
  iconOnly: true,
  variant: "ghost",
});

export function mountSceneControls(hero) {
  const button = hero.querySelector("#pause-scene");
  const scene = mountScene(hero.querySelector("#signal-hill"), {
    hero,
    bloom: hero.querySelector(".scene-bloom"),
  });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = false;
  button.classList.add("glass");
  function sync() {
    button.hidden = reduced.matches;
    const label = paused ? "Play background" : "Pause background";
    button.setAttribute("aria-label", label);
    button.title = label;
    button.innerHTML = icon(paused ? "play" : "pause");
  }
  button.onclick = () => {
    paused = !paused;
    scene.setPaused(paused);
    sync();
  };
  sync();
  reduced.addEventListener("change", sync);
  const testMode =
    import.meta.env.DEV ||
    new URLSearchParams(location.search).get("test") === "1";
  if (testMode)
    window.__phanimScene = {
      setSeason: scene.setSeason,
      setMood: scene.setMood,
      setAuto: scene.setAuto,
    };
  return () => {
    scene.destroy();
    if (testMode) delete window.__phanimScene;
    reduced.removeEventListener("change", sync);
  };
}
