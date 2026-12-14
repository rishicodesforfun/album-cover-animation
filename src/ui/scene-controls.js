import { mountScene } from "../scene/index.js";
import { seasons } from "../scene/palettes.js";
import { moods, moodButtons } from "../scene/moods.js";
import { Segmented } from "./components/segmented.js";

export const sceneMarkup =
  '<canvas id="signal-hill" aria-hidden="true"></canvas>';
export const sceneControls = `
  <div class="scene-controls">
    ${Segmented("Season", "season", seasons)}
    ${Segmented("Mood", "mood", moodButtons)}
    <div class="scene-status">
      <span class="scene-caption" aria-live="off"></span>
      <button class="scene-auto" type="button" aria-pressed="true">Auto</button>
    </div>
  </div>`;

export function mountSceneControls(hero) {
  const panel = hero.querySelector(".scene-controls");
  const seasonButtons = [...panel.querySelectorAll("[data-season]")];
  const moodButtons = [...panel.querySelectorAll("[data-mood]")];
  const auto = panel.querySelector(".scene-auto");
  const caption = panel.querySelector(".scene-caption");
  const scene = mountScene(hero.querySelector("#signal-hill"), {
    hero,
    onChange(state) {
      seasonButtons.forEach((button, i) =>
        button.setAttribute("aria-pressed", String(i === state.season)),
      );
      moodButtons.forEach((button, i) =>
        button.setAttribute("aria-pressed", String(i === state.mood)),
      );
      auto.setAttribute("aria-pressed", String(state.auto));
      hero.dataset.season = seasons[state.season].toLowerCase();
      hero.dataset.mood = moods[state.mood].toLowerCase().replace(" ", "-");
      caption.textContent = `${seasons[state.season]} / ${moods[state.mood]}`;
    },
  });
  seasonButtons.forEach(
    (button, i) => (button.onclick = () => scene.setSeason(i)),
  );
  moodButtons.forEach((button, i) => (button.onclick = () => scene.setMood(i)));
  auto.onclick = () =>
    scene.setAuto(auto.getAttribute("aria-pressed") === "false");
  return scene.destroy;
}
