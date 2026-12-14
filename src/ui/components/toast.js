let timer;
export function toast(message) {
  const el = document.querySelector("#toast");
  el.textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => (el.textContent = ""), 6500);
}
