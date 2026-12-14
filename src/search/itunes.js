import { config } from "./config.js";
import { RateLimit, limiter } from "./limiter.js";
export const countryCode = () =>
  navigator.language
    .split("-")
    .find((item, i) => i && /^[a-z]{2}$/i.test(item))
    ?.toUpperCase() || "US";
export function trusted(value, archive = false) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    if (url.hostname.endsWith(".mzstatic.com")) return url.href;
    if (
      archive &&
      (url.hostname === "coverartarchive.org" ||
        url.hostname.endsWith(".archive.org") ||
        url.hostname === "archive.org")
    )
      return url.href;
  } catch {
    /* Reject malformed addresses. */
  }
  return null;
}
export const artworkSize = (url, size) =>
  url.replace(/\d+x\d+(?=bb)/, `${size}x${size}`);
async function search(
  query,
  { country = countryCode(), signal, kind = "typeahead" } = {},
  entity,
) {
  limiter.take(kind);
  const params = new URLSearchParams({
    term: query,
    media: "music",
    entity,
    country,
    limit: config.APPLE_LIMIT,
  });
  const res = await fetch(`https://itunes.apple.com/search?${params}`, {
    signal,
  });
  if (res.status === 403 || res.status === 429) throw new RateLimit();
  if (!res.ok) throw new Error("Apple search unavailable");
  const { results = [] } = await res.json();
  return results
    .map((row) => ({
      id: row.collectionId ?? row.trackId,
      title:
        entity === "song"
          ? (row.trackName ?? row.collectionName)
          : row.collectionName,
      album: row.collectionName,
      artist: row.artistName ?? "",
      year: row.releaseDate?.slice(0, 4),
      art100: trusted(row.artworkUrl100),
      country,
    }))
    .filter((row) => row.art100 && row.title);
}
export const searchAlbums = (query, options) => search(query, options, "album");
export const searchSongs = (query, options) =>
  search(query, { ...options, kind: "explicit" }, "song");
