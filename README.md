# phanim

A browser-only photo animator for website backgrounds and covers. Upload PNG, JPG, or WEBP art, pick from 24 WebGL2 effects, animate individual regions, tune the style, and export WebM, GIF, or a ZIP of PNG frames. No backend, accounts, analytics, CDN assets, or image uploads.

Your images are never uploaded. Cover search sends search text to [Apple's iTunes Search API](https://performance-partners.apple.com/search-api) and to MusicBrainz when Apple has no matches or is unreachable. Artwork comes from those providers and the Cover Art Archive. Selecting an element downloads the [SlimSAM model](https://huggingface.co/Xenova/slimsam-77-uniform) from Hugging Face on demand. The model uses the browser's cache and inference runs locally. Artwork belongs to its rights holders. Use it only where you have the right to.

## Run

Requires Node.js 22 and npm.

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:5173/anim-album/**.

```sh
npm run build
npm run preview
```

Production output is `dist/`, with a default public path of `/anim-album/`. No source maps are emitted.

## Deploy to GitHub Pages

In `rishicodesforfun/album-cover-animation`, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions** once. Then:

```sh
git push origin main
```

`.github/workflows/deploy.yml` builds and deploys on pushes to `main`. The workflow overrides Vite's base with the repository name, so this repository's destination is **https://rishicodesforfun.github.io/album-cover-animation/**. This is the expected URL, not a claim that the local checkout has been published.

Reproduce the Pages build locally:

```sh
npm run build -- --base=/album-cover-animation/
npm run preview
```

Redeploy an already-pushed commit using the workflow's Run workflow button, or:

```sh
gh workflow run deploy.yml --ref main
gh run list --workflow deploy.yml
```

## Editor

- Browse 24 effects across Motion, Distort, Digital, and Light. Search by name or filter by category. One shared renderer draws low-resolution thumbnails for visible cards.
- Style: opacity, speed, easing, duration, FPS, pixel size, brightness, contrast, saturation, hue, posterize, duotone, grain, vignette, chromatic aberration, scanlines, blend mode, intensity curve, seed, background, crop, and presets.
- Mask: additive brush, rectangle, ellipse, feather, invert, clear. The mask overlay appears only in the editor.
- Undo/redo keeps up to 25 settings/mask snapshots. Changing an image starts a fresh history to avoid incompatible mask dimensions.
- Space plays/pauses; Ctrl/Cmd+Z undoes; Ctrl/Cmd+Shift+Z redoes. In the mask canvas, arrows move the cursor, Shift+arrows moves faster, and Enter paints or places a shape. Double-click a slider to reset its default.
- Save/load local presets by name, or import/export JSON. Presets include styles and compact PNG masks for the element layers. The image fingerprint detects a different cover. Enable **Reuse on a new image** to keep layer settings and reselect regions. Presets made before layers still load.

## Add an effect

Create `src/effects/my-effect.js`:

```js
export default {
  id: "my-effect",
  name: "My effect",
  params: [
    {
      key: "amount",
      label: "Amount",
      type: "range",
      min: 0,
      max: 1,
      step: 0.01,
      default: 0.5,
    },
  ],
  tags: ["motion"],
  needsPlate: true,
  glsl: `
    uniform float amount;
    // sampleImage handles the shared aspect-ratio crop.
    vec4 effect(vec2 p) {
      return sampleImage(p + vec2(sin(2. * PI * u_time) * amount * 0.02, 0.));
    }
  `,
};
```

Add one registration line to `src/effects/index.js`:

```js
import myEffect from "./my-effect.js";
effects.push(myEffect);
```

No UI changes are needed. Parameters become numeric shader uniforms. Select parameters use an `options` array and numeric indices. Shared uniforms include `u_tex`, `u_mask`, `u_plate`, `u_time`, `u_intensity`, `u_center`, `u_bbox`, and `u_seed`. Return RGBA from `effect(vec2 p)`. Prefer `sampleImage` for image sampling so source crop and transformed mask coverage follow the same coordinates. `needsPlate` exposes a filled background where an element moves. Use closed cycles in `u_time` for seamless effects.

## Tweak the scene

Signal Hill lives in `src/scene/`. The grid, frame budget, loop length, particle counts, and motion timings are in `config.js`. Shape and motion live in individual modules under `layers/`. The seasonal color stops are in `src/ui/styles/tokens.css` and the per-mood modifiers are in `moods.js`. In development, the browser console reports a rolling render cost when the scene is visible. The scene switches to fewer columns and particles when it exceeds the frame budget.

## Theming

Ink and Paper follow the system preference until you choose a theme using the header toggle. Set the accent in the corresponding block in `src/ui/styles/tokens.css`. Update the hover, text, soft, and focus variants as needed and run `node scripts/contrast-check.mjs`.

To add a theme, copy a theme block, change its `data-theme` name and colors, then add the name to the choices in `src/ui/theme.js` and the contrast check.

## Cover search

Find a cover on the landing page or in **Change image**. The app debounces requests by 400 ms, runs both Apple entity searches, deduplicates artwork, ranks matches, and shows up to 20 results. The rolling per-tab limit allows 20 Apple requests per minute. The selected image is fetched with CORS and resized using the same loader as a local upload. Chrome loaded 1000px artwork from Apple's CDN during the live probe. A 404 retries at 600px. Providers can reject image access on individual results. In that case use **Open artwork to download**, then drop in your local copy. The app does not keep cover results or thumbnails in persistent storage.

## Element layers

Choose **Elements ? Select element**, add positive and negative points, and confirm the dashed selection. Right-click, Alt-click, or the **Negative point** toggle adds a negative point. With the preview focused, arrows move the crosshair and Enter adds a point. SlimSAM runs in a worker, tries WebGPU then WASM, and reuses one image embedding for repeated selections. If the model can't run, paint or draw in **Mask** and choose **Add mask as layer**. This also works to assign a fresh region to a selected style retained from a different image.

Whole image stays at the bottom of the stack. The editor supports eight layers total, and it lowers preview resolution to 640px with three or more element layers. Export still uses the selected format's full configured resolution. Effects and parameters apply to the selected layer. Drag the layer rows or use their arrow buttons to reorder. Suggested styles use names such as Face, Title, and Background as hints. Layer edits can be undone and redone.

The background plate uses an approximately 8px dilation and a downsampled nearest-neighbor fill, then smooths the fill on upscale. Each plate is built from the original still image, independently of other layers. A higher layer's plate can cover overlapping lower-layer motion. On busy backgrounds the fill looks smeared. True inpainting is not included. The model weights are cached by the browser. The runtime and a fresh model download can together exceed the model progress caption's approximate size.

## Mask integration

`setMask(canvas)` in `src/engine/mask.js` is the only mask ingress. Pass an image-sized canvas with opaque grayscale pixels: black excludes, white includes, intermediate values feather. Pass `null` to remove it. Call `setMask` again after modifying pixels to refresh GPU textures. Future segmentation tools can call this same API without changing the renderer or effects.

## Decisions and limits

- Default duration is 5 seconds; controls support 3–8 seconds and 24/30/60 FPS.
- Images are limited to 30 MB and 100 megapixels, then resized locally to a maximum edge of 1080px. WebM/PNG export at 1080px maximum; GIF at 480px to keep palette encoding practical on phones.
- WebM is real-time MediaRecorder capture, trying VP9, VP8, then generic WebM. It uses a 2D staging canvas for driver compatibility. Keep the tab visible. Live previews yield GPU time during export. Actual encoded FPS can vary under load.
- GIF/PNG render exact timeline steps at `frame / fps`. GIF timing uses cumulative centisecond rounding; players may impose minimum frame delays, especially at 60 FPS. PNGs are already compressed, so ZIP stores frames without recompressing. The archive stays in memory until download; long, high-FPS exports can consume substantial memory.
- Transparency preserves source alpha; it does not remove an opaque background. GIF has binary alpha, PNG has full alpha. WebM transparency is offered only with VP9, but recording/playback alpha varies by browser and cannot be guaranteed by MIME detection. The UI explains this; use PNG when alpha must be preserved.
- No MP4 option is included; the requested output formats are WebM, GIF, and PNG sequence.
- Loop/ping-pong/once controls preview navigation. Export renders one forward pass. Fractional speeds change the pacing within closed cycles. Random overlays and fade-in/out intensity curves can still show a boundary.
- Zoom pulse uses luminance as a lightweight parallax depth approximation. No depth/segmentation model is downloaded. Sample artwork is generated from gradients, geometry, and text.
- The landing hero draws Signal Hill from a glyph atlas and seeded terrain. It pauses offscreen and when the tab is hidden.
- Reduced motion uses a still scene and static thumbnails, disables entrance and scroll animations, and initially pauses the editor. Users can explicitly start playback or export animation.
- The desktop headline uses the requested corrected two-line layout. Mobile follows the three-line reference. Below 900px the preview, horizontal effects, and tabbed control sheet stack with Export fixed at the bottom.
- Local font files come from Fontsource. All visible palette colors are defined in `src/ui/styles/tokens.css`; shader mask black/white values are data, not UI colors.

## Verification

```sh
npx playwright install chromium firefox webkit
npm test
node scripts/browser-probe.mjs
```

Local tests use installed Google Chrome; CI uses Playwright Chromium. The probe covers Chrome (if installed), Chromium, Firefox, and WebKit. See `BROWSER_NOTES.md` for measured results and the Safari testing limitation.

Tests cover all 24 shaders, cover search, element layers, mask preview/export pixel parity, PNG archive frame counts, GIF encoding, WebM playback, upload validation/downscaling, keyboard masking, undo/redo, presets, console errors, and responsive overflow. Screenshots at 1440×900, 768×1024, and 390×844 are saved under `artifacts/`. CI runs the build and browser suite and uploads screenshots as a workflow artifact.

## Structure

```text
src/engine/       Renderer, shared shaders, image loading, mask API
src/effects/      One module per effect, plus registry
src/export/       WebM, GIF and PNG sequence export
src/ui/           Landing/editor, controls, presets, history, masking, copy
src/ui/styles/    Tokens, app styles and mobile styles
tests/           Browser/rendering integration checks
scripts/         Cross-browser codec probe
```
