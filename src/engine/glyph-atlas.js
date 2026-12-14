export const glyphRamp = " .:-=+*#%@";

// Bitmap glyphs give every WebGL context the same atlas, including exporters
// created before the page font has loaded. Each tile has transparent padding.
const glyphs = [
  [0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 4, 4],
  [0, 4, 4, 0, 4, 4, 0],
  [0, 0, 0, 31, 0, 0, 0],
  [0, 0, 31, 0, 31, 0, 0],
  [0, 4, 4, 31, 4, 4, 0],
  [0, 21, 14, 31, 14, 21, 0],
  [10, 10, 31, 10, 31, 10, 10],
  [25, 25, 2, 4, 8, 19, 19],
  [14, 17, 23, 21, 23, 16, 15],
];
export const glyphTile = [7, 9];
export const glyphPixels = new Uint8Array(glyphs.length * 7 * 9);
glyphs.forEach((rows, glyph) => {
  rows.forEach((row, y) => {
    for (let x = 0; x < 5; x++) {
      const pixel = (y + 1) * glyphs.length * 7 + glyph * 7 + x + 1;
      glyphPixels[pixel] = row & (16 >> x) ? 255 : 0;
    }
  });
});
