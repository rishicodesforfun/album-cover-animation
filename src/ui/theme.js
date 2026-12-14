const root = document.documentElement;
const preference = matchMedia("(prefers-color-scheme: light)");
const key = "phanim:theme";
let saved;
try {
  saved = localStorage.getItem(key);
} catch {
  // The theme still works for the current page in private environments.
}
if (saved !== "ink" && saved !== "paper") saved = null;

function apply(theme) {
  root.dataset.theme = theme;
  const styles = getComputedStyle(root);
  document.querySelector('meta[name="theme-color"]').content = styles
    .getPropertyValue("--bg")
    .trim();
  const favicon = document.querySelector('link[rel="icon"]');
  const foreground = styles.getPropertyValue("--accent-contrast").trim();
  const background = styles.getPropertyValue("--accent").trim();
  favicon.href =
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${background}"/><path fill="${foreground}" d="M9 24V8h9a5 5 0 0 1 0 10h-5v6zm4-10h5a1 1 0 0 0 0-2h-5z"/></svg>`,
    );
  for (const button of document.querySelectorAll(".theme-toggle")) sync(button);
}

function sync(button) {
  const paper = root.dataset.theme === "paper";
  button.setAttribute("aria-pressed", String(paper));
  button.title = paper ? "Switch to Ink theme" : "Switch to Paper theme";
}

export const themeToggle = `<button type="button" class="theme-toggle icon-only" aria-label="Paper theme" aria-pressed="false"><span aria-hidden="true">◐</span></button>`;

export function mountThemeToggle(button) {
  sync(button);
  button.onclick = () => {
    saved = root.dataset.theme === "paper" ? "ink" : "paper";
    try {
      localStorage.setItem(key, saved);
    } catch {
      /* Keep the in-memory preference. */
    }
    apply(saved);
  };
}

function usePreference() {
  if (!saved) apply(preference.matches ? "paper" : "ink");
}

export function initializeTheme() {
  apply(saved ?? (preference.matches ? "paper" : "ink"));
  preference.addEventListener("change", usePreference);
}
