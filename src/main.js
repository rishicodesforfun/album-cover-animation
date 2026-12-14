import "./fonts.js";
import "./ui/styles/app.css";
import "./ui/styles/mobile.css";
import "./ui/styles/scene.css";
import "./ui/styles/panels.css";
import "./ui/styles/glass.css";
import "./ui/styles/product.css";
import "./ui/styles/reel.css";
import "./ui/styles/album.css";
import "./ui/styles/studio.css";
import "./ui/styles/embed.css";
import { landing } from "./ui/landing.js";
import { toast } from "./ui/components.js";
import { initializeGlass } from "./ui/glass.js";
initializeGlass();
const root = document.querySelector("#app");
let cleanup;
let opening = 0;
let lastPhoto;
history.replaceState({ screen: "home" }, "");
window.addEventListener("popstate", () => {
  if (history.state?.screen === "editor" && lastPhoto) open(...lastPhoto);
  else home();
});
function home() {
  opening++;
  cleanup?.();
  cleanup = landing(root, open);
  window.scrollTo(0, 0);
}
async function open(image, effect, preset, intent) {
  const request = ++opening;
  try {
    const { editor } = await import("./ui/editor.js");
    if (request !== opening) return;
    cleanup?.();
    cleanup = editor(root, image, effect, () => history.back(), preset, intent);
    lastPhoto = [image, effect, preset, intent];
    if (history.state?.screen !== "editor") history.pushState({ screen: "editor" }, "");
    window.scrollTo(0, 0);
  } catch (e) {
    if (request !== opening) return;
    home();
    const error = root.querySelector("#landing-error");
    if (error) error.textContent = e.message;
    toast(e.message);
  }
}
home();
