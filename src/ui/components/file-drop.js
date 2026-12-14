export function mountFileDrop(overlay, onFile) {
  let enters = 0;
  const fileDrag = (event) => event.dataTransfer?.types.includes("Files");
  function enter(event) {
    if (!fileDrag(event)) return;
    event.preventDefault();
    enters++;
    overlay.hidden = false;
  }
  function leave(event) {
    if (!fileDrag(event)) return;
    enters = Math.max(0, enters - 1);
    overlay.hidden = enters > 0 ? false : true;
  }
  function drag(event) {
    if (fileDrag(event)) event.preventDefault();
  }
  function drop(event) {
    if (!fileDrag(event)) return;
    event.preventDefault();
    enters = 0;
    overlay.hidden = true;
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  }
  const listeners = [
    ["dragenter", enter],
    ["dragleave", leave],
    ["dragover", drag],
    ["drop", drop],
  ];
  for (const [name, listener] of listeners)
    window.addEventListener(name, listener);
  return () => {
    for (const [name, listener] of listeners)
      window.removeEventListener(name, listener);
  };
}
