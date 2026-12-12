import { coverCopy as copy } from "./content.js";
import { escapeHTML, toast } from "./components.js";
import { loadImage } from "../engine/image.js";

const starts = [];
const normalize = (text) =>
  String(text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const trusted = (value) => {
  try {
    const u = new URL(value);
    return u.protocol === "https:" &&
      (u.hostname.endsWith(".mzstatic.com") ||
        u.hostname === "coverartarchive.org")
      ? u.href
      : null;
  } catch {
    return null;
  }
};
const artworkSize = (url, size) =>
  url.replace("100x100bb", `${size}x${size}bb`);
class RateLimit extends Error {}

async function json(url, signal) {
  const response = await fetch(url, { signal, cache: "no-store" });
  if ([403, 429].includes(response.status)) throw new RateLimit();
  if (!response.ok) throw new Error(response.status);
  return response.json();
}

export async function findCovers(query, signal) {
  const now = Date.now();
  while (starts.length && starts[0] <= now - 60000) starts.shift();
  if (starts.length >= 20) throw new RateLimit();
  starts.push(now, now);
  const terms = new URLSearchParams({ term: query, limit: "25" });
  const apple = await Promise.allSettled(
    ["song", "album"].map((entity) =>
      json(`https://itunes.apple.com/search?${terms}&entity=${entity}`, signal),
    ),
  );
  signal.throwIfAborted();
  const rows = apple.flatMap((result) =>
    result.status === "fulfilled" ? (result.value.results ?? []) : [],
  );
  let covers = rows
    .map((row) => ({
      title: row.trackName || row.collectionName,
      artist: row.artistName,
      album: row.collectionName,
      art: trusted(row.artworkUrl100),
      apple: true,
    }))
    .filter((row) => row.art);
  if (!covers.length) {
    if (apple.some((result) => result.reason instanceof RateLimit))
      throw new RateLimit();
    const escaped = query.replace(/["\\]/g, "\\$&");
    const mb = new URLSearchParams({
      query: `release:"${escaped}" OR recording:"${escaped}"`,
      fmt: "json",
      limit: "25",
    });
    try {
      const result = await json(
        `https://musicbrainz.org/ws/2/release/?${mb}`,
        signal,
      );
      covers = (result.releases ?? [])
        .filter((row) => /^[a-f\d-]{36}$/i.test(row.id))
        .map((row) => ({
          title: row.title,
          album: row.title,
          artist: row["artist-credit"]
            ?.map((a) => a.name + (a.joinphrase || ""))
            .join(""),
          art: `https://coverartarchive.org/release/${row.id}/front-250`,
        }));
    } catch (error) {
      signal.throwIfAborted();
      if (
        apple.every((result) => result.status === "fulfilled") &&
        error.message === "404"
      )
        return [];
      throw error;
    }
  }
  const q = normalize(query);
  const rank = (row) => {
    const title = normalize(row.title),
      artist = normalize(row.artist),
      album = normalize(row.album);
    if (
      [title, album].some(
        (name) => q === `${name} ${artist}` || q === `${artist} ${name}`,
      )
    )
      return 3;
    if (q === title || q === album) return 2;
    return q
      .split(" ")
      .every((word) => `${title} ${artist} ${album}`.includes(word))
      ? 1
      : 0;
  };
  covers.sort((a, b) => rank(b) - rank(a));
  return [...new Map(covers.map((row) => [row.art, row]).reverse()).values()]
    .reverse()
    .slice(0, 20);
}

async function openCover(cover, signal) {
  const urls = cover.apple
    ? [artworkSize(cover.art, 1000), artworkSize(cover.art, 600)]
    : [cover.art.replace(/front-250$/, "front-1200"), cover.art];
  for (const url of urls) {
    const response = await fetch(url, {
      mode: "cors",
      cache: "no-store",
      signal,
    });
    if (response.status === 404) continue;
    if (!response.ok) break;
    const blob = await response.blob();
    return loadImage(
      new File([blob], "cover", { type: blob.type.split(";")[0] }),
    );
  }
  throw new Error(copy.blocked);
}

export function mountCoverSearch(root, select) {
  root.innerHTML = `<label class="control">${copy.label}<input type="search" aria-label="${copy.label}" placeholder="${copy.placeholder}"></label><p class="inline-error" role="status"></p><div class="cover-results"></div><p class="keyboard-note cover-rights" hidden>${copy.rights}</p>`;
  const input = root.querySelector("input"),
    message = root.querySelector("[role=status]");
  const results = root.querySelector(".cover-results"),
    rights = root.querySelector(".cover-rights");
  let timer,
    pending,
    artworkRequest,
    covers = [];
  const urls = new Set();
  const images = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      images.unobserve(target);
      const signal = pending.signal;
      fetch(target.dataset.art, { mode: "cors", cache: "no-store", signal })
        .then((response) => (response.ok ? response.blob() : null))
        .then((blob) => {
          if (!blob || !target.isConnected) return;
          const url = URL.createObjectURL(blob);
          urls.add(url);
          target.src = url;
        })
        .catch(() => {});
    }
  });
  function releaseThumbnails() {
    images.disconnect();
    for (const url of urls) URL.revokeObjectURL(url);
    urls.clear();
  }
  function notice(text, announce = true) {
    if (!text && document.querySelector("#toast")?.textContent === copy.loading)
      toast("");
    message.textContent = text;
    if (text && announce) toast(text);
  }
  input.oninput = () => {
    clearTimeout(timer);
    pending?.abort();
    artworkRequest?.abort();
    releaseThumbnails();
    results.replaceChildren();
    rights.hidden = true;
    notice("");
    const query = input.value.trim();
    if (!query) return;
    timer = setTimeout(async () => {
      const controller = (pending = new AbortController());
      const signal = AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(10000),
      ]);
      notice(copy.loading);
      results.innerHTML = '<span class="cover-skeleton"></span>'.repeat(4);
      try {
        covers = await findCovers(query, signal);
        if (controller.signal.aborted) return;
        notice(covers.length ? "" : copy.empty);
        results.innerHTML = covers
          .map(
            (cover, i) =>
              `<button type="button" data-cover="${i}"><img data-art="${escapeHTML(cover.art)}" alt=""><strong>${escapeHTML(cover.title)}</strong><span>${escapeHTML(cover.artist || "")}</span><span>${escapeHTML(cover.album || "")}</span></button>`,
          )
          .join("");
        results
          .querySelectorAll("img")
          .forEach((image) => images.observe(image));
        rights.hidden = !covers.length;
      } catch (error) {
        if (controller.signal.aborted) return;
        results.replaceChildren();
        notice(error instanceof RateLimit ? copy.limited : copy.network);
      }
    }, 400);
  };
  results.onclick = async (event) => {
    const button = event.target.closest("[data-cover]");
    if (!button) return;
    const cover = covers[button.dataset.cover];
    artworkRequest?.abort();
    const controller = (artworkRequest = new AbortController());
    try {
      notice(copy.loading, false);
      const image = await openCover(
        cover,
        AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
      );
      if (!controller.signal.aborted) select(image);
    } catch {
      if (controller.signal.aborted) return;
      notice(copy.blocked);
      const link = document.createElement("a");
      link.href = cover.apple ? artworkSize(cover.art, 600) : cover.art;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = copy.download;
      message.append(" ", link);
    }
  };
  return () => {
    clearTimeout(timer);
    pending?.abort();
    artworkRequest?.abort();
    releaseThumbnails();
  };
}
