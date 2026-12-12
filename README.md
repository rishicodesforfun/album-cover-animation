# Anim Album

A static, browser-only album cover animator. Upload PNG, JPG, or WEBP art, pick one of six WebGL2 effects, tune the style, paint a mask, and export WebM, GIF, or a ZIP of PNG frames. No backend, accounts, analytics, CDN assets, or image uploads.

Only use images you own or have the right to use. Nothing you select in the app is uploaded to a server. Presets stay in localStorage; images and masks are not persisted.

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

- Six effects: Pixelate / Depixelate, Glitch / RGB split, Halftone dots, Wave / ripple, VHS / scanlines, and Ken Burns + parallax.
- Style: opacity, speed, easing, duration, FPS, pixel size, brightness, contrast, saturation, hue, posterize, duotone, grain, vignette, chromatic aberration, scanlines, blend mode, intensity curve, seed, background, crop, and presets.
- Mask: additive brush, rectangle, ellipse, feather, invert, clear. The mask overlay appears only in the editor.
- Undo/redo keeps up to 25 settings/mask snapshots. Changing an image starts a fresh history to avoid incompatible mask dimensions.
- Space plays/pauses; Ctrl/Cmd+Z undoes; Ctrl/Cmd+Shift+Z redoes. In the mask canvas, arrows move the cursor, Shift+arrows moves faster, and Enter paints or places a shape. Double-click a slider to reset its default.
- Save/load local presets by name, or import/export JSON. Import validates known keys and bounded numeric values. Presets contain settings, not artwork or mask pixels.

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
  fragmentShader: `
    uniform float amount;
    // sampleImage handles the shared aspect-ratio crop.
    vec4 effect(vec2 p) {
      return sampleImage(p + vec2(sin(time) * amount * 0.02, 0.));
    }
  `,
};
```

Add one registration statement to `src/effects/index.js`:

```js
import myEffect from "./my-effect.js";
effects.push(myEffect);
```

No UI changes are needed. Parameters become numeric shader uniforms. Select parameters use an `options` array and numeric indices. Shared uniforms include `time`, `phase`, `resolution`, `imageSize`, `seed`, `background`, and `accent`. Shared compositing applies grading and the mask after `effect()`.

## Mask integration

`setMask(canvas)` in `src/engine/mask.js` is the only mask ingress. Pass an image-sized canvas with opaque grayscale pixels: black excludes, white includes, intermediate values feather. Pass `null` to remove it. Call `setMask` again after modifying pixels to refresh GPU textures. Future segmentation tools can call this same API without changing the renderer or effects.

## Decisions and limits

- Default duration is 5 seconds; controls support 3–8 seconds and 24/30/60 FPS.
- Images are limited to 30 MB and 100 megapixels, then resized locally to a maximum edge of 1080px. WebM/PNG export at 1080px maximum; GIF at 480px to keep palette encoding practical on phones.
- WebM is real-time MediaRecorder capture, trying VP9, VP8, then generic WebM. It uses a 2D staging canvas for driver compatibility. Keep the tab visible. Live previews yield GPU time during export. Actual encoded FPS can vary under load.
- GIF/PNG render exact timeline steps at `frame / fps`. GIF timing uses cumulative centisecond rounding; players may impose minimum frame delays, especially at 60 FPS. PNGs are already compressed, so ZIP stores frames without recompressing. The archive stays in memory until download; long, high-FPS exports can consume substantial memory.
- Transparency preserves source alpha; it does not remove an opaque background. GIF has binary alpha, PNG has full alpha. WebM transparency is offered only with VP9, but recording/playback alpha varies by browser and cannot be guaranteed by MIME detection. The UI explains this; use PNG when alpha must be preserved.
- No MP4 option is included; the requested output formats are WebM, GIF, and PNG sequence.
- Loop/ping-pong/once controls preview navigation. Export renders one forward pass. Fractional speeds and stochastic effects may have a visible loop boundary.
- Ken Burns uses luminance as a lightweight parallax depth approximation. No depth/segmentation model is downloaded. Sample artwork is generated from gradients, geometry, and text.
- The landing hero uses the supplied landscape footage with separate desktop and portrait phone encodes and no audio track. Playback pauses offscreen and when the tab is hidden.
- Reduced motion uses a still poster and static thumbnails, disables entrance and scroll animations, and initially pauses the editor. Users can explicitly start playback or export animation.
- The desktop headline uses the requested corrected two-line layout. Mobile follows the three-line reference. Below 900px the preview, horizontal effects, and tabbed control sheet stack with Export fixed at the bottom.
- Local font files come from Fontsource. All visible palette colors are defined in `src/ui/styles/tokens.css`; shader mask black/white values are data, not UI colors.

## Verification

```sh
npx playwright install chromium firefox webkit
npm test
node scripts/browser-probe.mjs
```

Local tests use installed Google Chrome; CI uses Playwright Chromium. The probe covers Chrome (if installed), Chromium, Firefox, and WebKit. See `BROWSER_NOTES.md` for measured results and the Safari testing limitation.

Tests cover all six shaders, mask preview/export pixel parity, PNG archive frame counts, GIF encoding, WebM playback, upload validation/downscaling, keyboard masking, undo/redo, presets, console errors, and responsive overflow. Screenshots at 1440×900, 768×1024, and 390×844 are saved under `artifacts/`. CI runs the build and browser suite and uploads screenshots as a workflow artifact.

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
