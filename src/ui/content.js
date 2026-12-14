export const coverCopy = {
  label: "Find a cover by song name",
  placeholder: "song or album name, artist optional",
  loading: "Searching for covers…",
  empty: "No covers found. Try including the artist name.",
  network: "Cover search is unavailable. Check your connection or try again.",
  limited: "Search limit reached. Try again in a minute.",
  blocked: "This cover can't be loaded directly. Download it and drop it in.",
  download: "Open artwork to download",
  rights:
    "Artwork belongs to its rights holders. Use it only where you have the right to.",
  privacy:
    "Your images are never uploaded. Searching sends your search text to Apple’s iTunes Search API and, when needed, MusicBrainz. Cover images load from Apple’s and the Cover Art Archive’s servers, and the selection model downloads once from Hugging Face.",
  change: "Change image",
  upload: "Upload an image",
  close: "Close",
};

export const effectCopy = {
  search: "Filter effects by name",
  placeholder: "Filter by name",
  category: "Effect category",
  filters: [
    ["", "All"],
    ["motion", "Motion"],
    ["distort", "Distort"],
    ["digital", "Digital"],
    ["light", "Light"],
  ],
  empty: "No effects match this filter.",
};

export const layerCopy = {
  whole: "Whole image",
  element: "Element",
  tab: "Layers",
  select: "Select element",
  reselect: "Select region for this layer",
  confirm: "Confirm",
  cancel: "Cancel",
  negative: "Negative point",
  instruction:
    "Tap or click to include a region. Right-click, Alt-click, or turn on Negative point to exclude. Arrow keys move the crosshair and Enter adds a point.",
  downloading: "Downloading the selection model for this browser (about 20 MB)",
  selecting: "Finding the selected region…",
  ready: "Choose a point on the preview.",
  failed:
    "The selection model could not load or run. Use the brush or shape tools in Mask.",
  noMask: "Select or paint a region first.",
  limit: "The editor supports up to eight layers, including Whole image.",
  building: "Preparing the selected region…",
  duplicate: "Duplicate",
  copy: "copy",
  remove: "Delete",
  hide: "Hide",
  show: "Show",
  moveUp: "Move up",
  moveDown: "Move down",
  name: "Layer name",
  choose: "Layer effect",
  opacity: "Layer opacity",
  feather: "Layer feather",
  blend: "Layer blend mode",
  suggest: "Suggested",
  randomize: "Randomize all layers",
  addMask: "Add mask as layer",
  needsSelection: "Select a region before this layer can animate.",
  presetNote: "Masks match the image they were made for.",
  reuse: "Reuse on a new image",
  reselectNotice: "Layer styles loaded. Select new regions in Layers.",
  invalidPreset:
    "This layer preset is too large or contains an unreadable mask.",
};
