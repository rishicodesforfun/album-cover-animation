export const content = {
  hero: {
    eyebrow: "ANIM ALBUM: RUNS IN YOUR BROWSER",
    lead: "Drop in an album cover, pick an effect, export a 5-second clip. Your images stay in your browser.",
  },
  effects: {
    eyebrow: "SIX WAYS TO MAKE A SCENE",
    title: "Still art. New energy.",
    description:
      "From subtle movement to a small digital breakdown. Pick your frequency.",
  },
  why: {
    eyebrow: "SMALL TOOL. NO STRINGS.",
    title: "All yours. All local.",
    cards: [
      {
        icon: "lock",
        title: "Your cover stays here.",
        body: "Every pixel is processed in your browser. No accounts, no cloud storage, no upload queue.",
      },
      {
        icon: "spark",
        title: "A little control goes a long way.",
        body: "Six effects, precise sliders, and masks. Make the whole cover move, or just a small part of it.",
      },
      {
        icon: "download",
        title: "Made to leave the tab.",
        body: "Download a WebM clip, a looping GIF, or a sequence of PNGs. Yours to use, without a watermark.",
      },
    ],
  },
  faq: {
    eyebrow: "BEFORE YOU DROP THE NEEDLE",
    title: "Good questions.",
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
        "Yes. Open the Mask tab and paint a region or draw a rectangle or ellipse. Feather softens the edges; invert switches the affected region. Your mask is included in the export.",
      ],
      [
        "Will this work on my phone?",
        "Yes, in a browser with WebGL2. Larger exports take more time and memory on mobile. Keep the tab in the foreground while recording WebM, or use frame-by-frame GIF or PNG export.",
      ],
    ],
  },
  footer: "Built for covers that have somewhere to go.",
};

export const coverCopy = {
  label: "Find a cover by song name",
  placeholder: "song or album name, artist optional",
  loading: "Finding covers?",
  empty: "Nothing found. Try the artist's name too.",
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
