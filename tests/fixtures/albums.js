export const coverFixture = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+Xl2sAAAAASUVORK5CYII=",
  "base64",
);
const album = (name, id) => ({
  collectionId: id,
  collectionName: name,
  artistName: "Fixture Artist",
  releaseDate: "2024-02-02",
  artworkUrl100: `https://images.mzstatic.com/fixture/${id}/100x100bb.png`,
});
export async function albumRoutes(
  page,
  results = [album("Evening Sky", 1), album("Evening Sky (Deluxe Edition)", 2)],
) {
  const headers = { "access-control-allow-origin": "*" };
  await page.route("https://itunes.apple.com/search?**", (route) =>
    route.fulfill({ json: { results }, headers }),
  );
  await page.route("https://musicbrainz.org/ws/2/**", (route) =>
    route.fulfill({ json: { "release-groups": [] }, headers }),
  );
  await page.route("https://images.mzstatic.com/**", (route) =>
    route.fulfill({ contentType: "image/png", body: coverFixture, headers }),
  );
}
