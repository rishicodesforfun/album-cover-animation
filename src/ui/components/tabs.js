export function Tabs(
  label,
  items,
  active = items[0][0],
  panel = "tab-content",
) {
  return `<div class="tabs" role="tablist" aria-label="${label}">${items
    .map(
      ([id, name]) =>
        `<button type="button" role="tab" id="option-${id}" data-tab="${id}" aria-controls="${panel}" aria-selected="${id === active}" tabindex="${id === active ? 0 : -1}">${name}</button>`,
    )
    .join("")}</div>`;
}

export function mountTabs(root, activate) {
  const tabs = [...root.querySelectorAll("[role=tab]")];
  function select(button) {
    if (!activate(button.dataset.tab)) return;
    for (const tab of tabs) {
      const selected = tab === button;
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute("aria-selected", String(selected));
    }
  }
  root.onclick = (event) => {
    const button = event.target.closest("[role=tab]");
    if (button) select(button);
  };
  root.onkeydown = (event) => {
    const items = tabs.filter((tab) => !tab.disabled);
    const index = items.indexOf(event.target);
    if (index < 0) return;
    const length = items.length;
    const next = {
      ArrowLeft: (index + length - 1) % length,
      ArrowRight: (index + 1) % length,
      Home: 0,
      End: length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(items[next]);
    items[next].focus();
  };
}
