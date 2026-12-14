import { config } from "./config.js";
import { artworkSize, countryCode, searchAlbums } from "./itunes.js";
import { baseTitle, albumKey } from "./rank.js";
import { findReleaseGroup } from "./musicbrainz.js";
export const appleVariant = (row, region = false) => ({
  id: row.id,
  label: region ? `${row.title} · US` : row.title,
  kind: "front",
  thumb: row.art100,
  full: artworkSize(row.art100, 1000),
  fallback: artworkSize(row.art100, 600),
  source: "apple",
});
export async function resolveVariants(album, signal) {
  const archiveSignal = AbortSignal.any([
    signal,
    AbortSignal.timeout(config.ARCHIVE_TIMEOUT_MS),
  ]);
  const archive = async () => {
    const id =
      album.archiveId ??
      (
        await findReleaseGroup(
          baseTitle(album.album ?? album.title),
          album.artist,
          archiveSignal,
        )
      )?.id;
    if (!id) return [];
    const { getImages } = await import("./caa.js");
    return getImages(id, archiveSignal);
  };
  const regional = async () => {
    if (album.archiveId || countryCode() === "US") return [];
    const found = await searchAlbums(
      `${baseTitle(album.album ?? album.title)} ${album.artist}`,
      { country: "US", signal, kind: "explicit" },
    );
    return found
      .filter(
        (row) =>
          albumKey(row) ===
          albumKey({ ...album, title: album.album ?? album.title }),
      )
      .map((row) => appleVariant(row, true));
  };
  const [extra, catalog] = await Promise.all([
    archive().catch(() => []),
    regional().catch(() => []),
  ]);
  signal.throwIfAborted();
  const editions = album.archiveId
    ? []
    : (album.editions ?? [album]).map((row) => appleVariant(row));
  const unique = new Set();
  return [...editions, ...catalog, ...extra].filter((row) => {
    if (unique.has(row.full)) return false;
    unique.add(row.full);
    return true;
  });
}
