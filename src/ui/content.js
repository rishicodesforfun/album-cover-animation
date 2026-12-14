export const content = {
  hero: {
    title: "Turn a photo into a moving background",
    lead: "Animate a photo for a website, background, or cover. Your image stays in your browser.",
  },
  effects: {
    title: "Explore the effects",
    description: "Pick an effect to try it on the sample image.",
  },
  how: {
    title: "How it works",
    steps: [
      {
        icon: "upload",
        title: "Choose a photo",
        body: "Open an image, search for a cover, or start with the sample.",
      },
      {
        icon: "spark",
        title: "Add motion",
        body: "Pick an effect and adjust it. Use layers to animate specific areas.",
      },
      {
        icon: "download",
        title: "Export a loop",
        body: "Save a WebM clip, a GIF, or a sequence of PNG frames.",
      },
    ],
  },
  faq: {
    title: "Frequently asked questions",
    items: [
      [
        "Does my image get uploaded?",
        "No. Image decoding, animation, masking, and export all happen on your device. Your images are never uploaded. Searching for a cover sends search text to Apple and, if needed, MusicBrainz. The selection model downloads from Hugging Face on demand.",
      ],
      [
        "What images can I use?",
        "PNG, JPG, and WEBP files up to 30 MB. Images are resized to a maximum edge of 1080 pixels locally. Only use images you own or have permission to use.",
      ],
      [
        "What can I export?",
        "WebM video, an animated GIF, or a ZIP of PNG frames. WebM depends on your browser’s recording codecs; GIF and PNG are available as alternatives. GIFs export at 480 pixels to keep file sizes manageable.",
      ],
      [
        "Can I animate only part of my cover?",
        "Yes. Under Overlays, paint a region or draw a rectangle or ellipse. Feather softens the edges; invert switches the affected region. Your mask is included in the export.",
      ],
      [
        "Will this work on my phone?",
        "Yes, in a browser with WebGL2. Larger exports take more time and memory on mobile. Keep the tab in the foreground while recording WebM, or use frame-by-frame GIF or PNG export.",
      ],
    ],
  },
};

export const coverCopy = {
  label: "Find a cover by song name",
  placeholder: "song or album name, artist optional",
  loading: "Searching for covers?",
  empty: "No covers found. Try including the artist name.",
  network: "Cover search is unavailable. Check your connection or try again.",
  limited: "Search limit reached. Try again in a minute.",
  blocked: "This cover can't be loaded directly. Download it and drop it in.",
  download: "Open artwork to download",
  rights:
    "Artwork belongs to its rights holders. Use it only where you have the right to.",
  privacy:
    "Your images are never uploaded. Cover search sends search text to Apple's iTunes Search API and, if needed, MusicBrainz. The selection model downloads once from Hugging Face, subject to browser caching.",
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
