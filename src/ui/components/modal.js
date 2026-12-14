export function Modal(label, content) {
  const dialog = document.createElement("dialog");
  dialog.setAttribute("aria-label", label);
  dialog.innerHTML = content;
  document.body.append(dialog);
  return dialog;
}
