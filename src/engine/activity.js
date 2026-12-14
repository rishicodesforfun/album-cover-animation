// Suspend live previews while the exporter owns the GPU.
let exporting = false;
export const isExporting = () => exporting;
export const setExporting = (value) => {
  exporting = value;
  document.dispatchEvent(new Event("exportactivitychange"));
};
