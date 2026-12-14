import { config } from "./config.js";
import { trusted } from "./itunes.js";
const kinds = {
  Front: "front",
  Back: "back",
  Booklet: "booklet",
  Medium: "disc",
};
export async function getImages(id, signal) {
  const response = await fetch(
    `https://coverartarchive.org/release-group/${id}`,
    { mode: "cors", signal },
  );
  if (response.status === 404) return [];
  if (!response.ok) throw new Error("Archive unavailable");
  const { images = [] } = await response.json();
  const options = images
    .flatMap((image) => {
      const kind = image.types?.map((type) => kinds[type]).find(Boolean);
      const thumbs = image.thumbnails ?? {};
      const clean = (url) => trusted(url?.replace(/^http:/, "https:"), true);
      const thumb = clean(thumbs[250] ?? thumbs[500] ?? image.image);
      const full = clean(thumbs[1200] ?? thumbs[500] ?? image.image);
      return kind && thumb && full
        ? [
            {
              id: String(image.id),
              label:
                kind === "disc"
                  ? "Disc"
                  : kind[0].toUpperCase() + kind.slice(1),
              kind,
              thumb,
              full,
              fallback: clean(thumbs[500] ?? image.image),
              source: "archive",
            },
          ]
        : [];
    })
    .slice(0, config.MAX_ARCHIVE);
  return (
    await Promise.all(
      options.map(async (option) => {
        try {
          const probe = await fetch(option.thumb, { mode: "cors", signal });
          await probe.body?.cancel();
          return probe.ok &&
            probe.headers.get("content-type")?.startsWith("image/")
            ? option
            : null;
        } catch {
          return null;
        }
      }),
    )
  ).filter(Boolean);
}
