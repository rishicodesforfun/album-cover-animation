import { config } from "./config.js";
import { normalize } from "./rank.js";
let queue = Promise.resolve(),
  last = 0;
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const literal = (value) => value.replace(/["\\]/g, "\\$&");
function request(query, signal) {
  const next = queue.then(async () => {
    const wait = Math.max(0, config.MB_SPACING_MS - (Date.now() - last));
    if (wait) await delay(wait);
    signal.throwIfAborted();
    const url = new URL("https://musicbrainz.org/ws/2/release-group/");
    url.search = new URLSearchParams({
      query,
      fmt: "json",
      limit: config.MB_LIMIT,
    });
    const fetchOnce = () => {
      signal.throwIfAborted();
      last = Date.now();
      return fetch(url, { signal });
    };
    let response = await fetchOnce();
    if (response.status === 503) {
      await delay(config.MB_RETRY_MS);
      response = await fetchOnce();
    }
    if (!response.ok) throw new Error("MusicBrainz is busy");
    const json = await response.json();
    return (json["release-groups"] ?? [])
      .filter(
        (row) =>
          row.score >= config.MB_SCORE &&
          row["primary-type"] === "Album" &&
          /^[\da-f-]{36}$/i.test(row.id),
      )
      .map((row) => ({
        id: row.id,
        archiveId: row.id,
        title: row.title,
        artist:
          row["artist-credit"]
            ?.map((credit) => credit.name + (credit.joinphrase || ""))
            .join("") ?? "",
        year: row["first-release-date"]?.slice(0, 4),
        art100: `https://coverartarchive.org/release-group/${row.id}/front-250`,
      }));
  });
  queue = next.catch(() => {});
  return next;
}
export const searchReleaseGroups = (term, signal) =>
  request(`releasegroup:"${literal(term)}"`, signal);
export async function findReleaseGroup(title, artist, signal) {
  const hits = await request(
    `releasegroup:"${literal(title)}" AND artist:"${literal(artist)}"`,
    signal,
  );
  return (
    hits.find((hit) => normalize(hit.title) === normalize(title)) ?? hits[0]
  );
}
