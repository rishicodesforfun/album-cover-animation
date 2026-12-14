export function Segmented(label, name, labels) {
  return `<div class="segmented-row"><span class="eyebrow">${label}</span><div class="segmented" role="group" aria-label="${label}">${labels
    .map(
      (text, i) =>
        `<button type="button" data-${name}="${i}" aria-pressed="false">${text}</button>`,
    )
    .join("")}</div></div>`;
}
