// Move the specular spot only while a mouse is over a glass surface.
export function initializeGlass() {
  const root = document.documentElement;
  const colors = getComputedStyle(root);
  document.querySelector('meta[name="theme-color"]').content = colors
    .getPropertyValue("--bg")
    .trim();
  const favicon = document.querySelector('link[rel="icon"]');
  favicon.href =
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="${colors.getPropertyValue("--fill-start").trim()}"/><path fill="${colors.getPropertyValue("--accent-contrast").trim()}" d="M9 24V8h9a5 5 0 0 1 0 10h-5v6zm4-10h5a1 1 0 0 0 0-2h-5z"/></svg>`,
    );
  document
    .querySelector("#app")
    .insertAdjacentHTML(
      "beforebegin",
      '<div class="aurora" aria-hidden="true"><span></span><span></span><span></span></div>',
    );
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (
    navigator.userAgentData?.brands.some(({ brand }) => brand === "Chromium") &&
    CSS.supports("backdrop-filter", 'url("#phanim-refraction") blur(1px)')
  ) {
    document.body.insertAdjacentHTML(
      "beforeend",
      '<svg width="0" height="0" aria-hidden="true" style="position:absolute"><filter id="phanim-refraction"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="1" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter></svg>',
    );
    root.classList.add("refraction");
  }
  let active,
    target,
    frame = 0,
    x,
    y;
  function illuminate() {
    frame = 0;
    if (active !== target) {
      active?.classList.remove("specular");
      active = target;
    }
    if (!active) return;
    const bounds = active.getBoundingClientRect();
    active.style.setProperty("--mx", `${x - bounds.left}px`);
    active.style.setProperty("--my", `${y - bounds.top}px`);
    active.classList.add("specular");
  }
  window.addEventListener(
    "pointermove",
    (event) => {
      target =
        reduced.matches || event.pointerType !== "mouse"
          ? null
          : event.target.closest?.(".glass");
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(illuminate);
    },
    { passive: true },
  );
  document.documentElement.addEventListener("pointerleave", () => {
    target = null;
    if (!frame) frame = requestAnimationFrame(illuminate);
  });
  reduced.addEventListener("change", () => {
    if (!reduced.matches) return;
    target = null;
    illuminate();
  });
}
