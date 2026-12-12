// This is the only ingress for mask pixels. New segmentation sources can use it too.
let source = null;
let revision = 0;
export function setMask(canvas) {
  source = canvas;
  revision++;
}
export function getMask() {
  return { source, revision };
}
