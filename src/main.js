import "./fonts.js";
import "./ui/styles/app.css";
import "./ui/styles/mobile.css";
import "./ui/styles/scene.css";
import "./ui/styles/panels.css";
import { landing } from "./ui/landing.js";
import { editor } from "./ui/editor.js";
import { toast } from "./ui/components.js";
import { initializeTheme } from "./ui/theme.js";
initializeTheme();
const root = document.querySelector("#app");
let cleanup;
function home() {
  cleanup?.();
  cleanup = landing(root, open);
  window.scrollTo(0, 0);
}
function open(image, effect) {
  cleanup?.();
  try {
    cleanup = editor(root, image, effect, home);
    window.scrollTo(0, 0);
  } catch (e) {
    home();
    const error = root.querySelector("#landing-error");
    if (error) error.textContent = e.message;
    toast(e.message);
  }
}
home();
