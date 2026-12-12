import { effectCopy as copy } from "./content.js";

export function effectFilter() {
  return `<div class="effect-filter">
    <input type="search" aria-label="${copy.search}" placeholder="${copy.placeholder}">
    <div class="effect-chips" role="group" aria-label="${copy.category}">
      ${copy.filters.map(([tag, label]) => `<button type="button" data-tag="${tag}" aria-pressed="${!tag}">${label}</button>`).join("")}
    </div>
    <p class="keyboard-note" role="status" hidden>${copy.empty}</p>
  </div>`;
}
export function mountEffectFilter(root, cards) {
  const input = root.querySelector("input");
  let tag = "";
  function filter() {
    const query = input.value.trim().toLowerCase();
    let matches = 0;
    cards.querySelectorAll("[data-effect]").forEach((card) => {
      card.hidden = !(
        (!tag || card.dataset.tags.split(" ").includes(tag)) &&
        card.textContent.toLowerCase().includes(query)
      );
      if (!card.hidden) matches++;
    });
    root.querySelector("[role=status]").hidden = matches > 0;
  }
  input.oninput = filter;
  root.onclick = (event) => {
    const chip = event.target.closest("[data-tag]");
    if (!chip) return;
    tag = chip.dataset.tag;
    root
      .querySelectorAll("[data-tag]")
      .forEach((button) =>
        button.setAttribute("aria-pressed", button === chip),
      );
    filter();
  };
}
