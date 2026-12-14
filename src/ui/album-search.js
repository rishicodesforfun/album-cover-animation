import { icon } from "./icons.js";
import { escapeHTML } from "./components/text.js";
import { toast } from "./components/toast.js";
import { config } from "../search/config.js";
import {
  suggest,
  variants,
  fetchArtwork,
  decodeArtwork,
} from "../search/index.js";
import { RateLimit } from "../search/limiter.js";
import { artworkSize } from "../search/itunes.js";

let nextId = 0;
const examples = ["Rumours", "Blonde", "OK Computer", "Discovery", "Currents"];
function matchTitle(title, query) {
  const index = title.toLowerCase().indexOf(query.toLowerCase());
  if (index < 0 || !query) return escapeHTML(title);
  return (
    escapeHTML(title.slice(0, index)) +
    "<strong>" +
    escapeHTML(title.slice(index, index + query.length)) +
    "</strong>" +
    escapeHTML(title.slice(index + query.length))
  );
}

export function mountAlbumSearch(root, { select, upload, rotate = false }) {
  const id = `album-options-${++nextId}`;
  root.innerHTML = `
    <div class="album-field">${icon("search")}
      <input type="search" role="combobox" aria-label="Search for an album" aria-autocomplete="list" aria-controls="${id}" aria-expanded="false" autocomplete="off" placeholder="Search an album: Rumours">
    </div>
    <div class="album-dropdown glass glass-3" hidden>
      <div id="${id}" role="listbox" aria-label="Albums"></div>
      <p class="album-status" role="status"></p>
      <div class="album-alternatives"><button type="button" data-songs>Search songs instead</button><button type="button" data-local>Not here? Upload your own</button></div>
    </div>`;
  const input = root.querySelector("input");
  const list = root.querySelector('[role="listbox"]');
  const menu = root.querySelector(".album-dropdown");
  const status = root.querySelector(".album-status");
  let rows = [],
    active = -1,
    query = "",
    sequence = 0,
    timer,
    searching,
    choosing,
    prefetch,
    dwell,
    primed,
    primedId,
    placeholder = 0;
  let choosingRow = false,
    mounted = true;
  const compact = matchMedia("(max-width: 639px)");

  function stopPrefetch() {
    clearTimeout(dwell);
    prefetch?.abort();
    primed = null;
    primedId = null;
  }
  function show(open) {
    menu.hidden = !open;
    input.setAttribute("aria-expanded", String(open));
    if (!open) {
      input.removeAttribute("aria-activedescendant");
      stopPrefetch();
    }
  }
  function variantFor(row) {
    return row.archiveId
      ? {
          full: row.art100.replace(/front-250$/, "front-500"),
          fallback: row.art100,
        }
      : {
          full: artworkSize(row.art100, 1000),
          fallback: artworkSize(row.art100, 600),
        };
  }
  function focusRow(index) {
    active = index;
    for (const [i, node] of [...list.children].entries())
      node.setAttribute("aria-selected", String(i === active));
    input.setAttribute("aria-activedescendant", `${id}-${index}`);
    stopPrefetch();
    const row = rows[index];
    dwell = setTimeout(() => {
      prefetch = new AbortController();
      primedId = row.id;
      primed = fetchArtwork(
        variantFor(row),
        AbortSignal.any([
          prefetch.signal,
          AbortSignal.timeout(config.TIMEOUT_MS),
        ]),
      );
      primed.catch(() => {});
    }, config.PREFETCH_DWELL_MS);
  }
  function reset() {
    clearTimeout(timer);
    searching?.abort();
    choosing?.abort();
    stopPrefetch();
    sequence++;
    rows = [];
    active = -1;
    choosingRow = false;
    input.removeAttribute("aria-activedescendant");
    list.replaceChildren();
    status.textContent = "";
    status.classList.remove("has-error");
  }
  async function run(kind) {
    reset();
    query = input.value.trim();
    if (query.length < config.MIN_CHARS) {
      show(false);
      return;
    }
    show(true);
    const request = (searching = new AbortController());
    const number = sequence;
    const signal = AbortSignal.any([
      request.signal,
      AbortSignal.timeout(config.TIMEOUT_MS),
    ]);
    list.innerHTML =
      '<div class="album-skeleton" aria-hidden="true"></div>'.repeat(3);
    status.textContent = "Searching…";
    try {
      const results = (await suggest(query, signal, kind)).slice(
        0,
        compact.matches ? config.MOBILE_ROWS : config.MAX_ROWS,
      );
      if (number !== sequence) return;
      rows = results;
      list.innerHTML = rows
        .map(
          (row, i) => `
        <div class="album-option" role="option" aria-selected="false" id="${id}-${i}" data-row="${i}">
          <img width="48" height="48" loading="lazy" src="${escapeHTML(row.art100)}" alt="">
          <span><span class="album-title">${matchTitle(row.title, query)}</span><small>${escapeHTML([row.artist, row.year].filter(Boolean).join(" / "))}</small></span>
          ${/deluxe/i.test(row.title) ? '<span class="album-tag">Deluxe</span>' : ""}
        </div>`,
        )
        .join("");
      status.textContent = rows.length
        ? `${rows.length} results`
        : "Nothing found. Try the artist's name too.";
    } catch (error) {
      if (number !== sequence) return;
      list.replaceChildren();
      status.textContent =
        error instanceof RateLimit
          ? error.hint === "explicit"
            ? "Press Enter to search"
            : "Search limit reached. Try again in a minute."
          : signal.aborted
            ? "Search timed out. Try again."
            : "Search is unavailable. Check your connection and try again.";
    }
  }
  async function pick(index) {
    const row = rows[index];
    if (!row || choosingRow) return;
    choosingRow = true;
    const warm = primedId === row.id ? primed : null;
    if (!warm) stopPrefetch();
    menu.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    const request = (choosing = new AbortController());
    try {
      const signal = AbortSignal.any([
        request.signal,
        AbortSignal.timeout(config.TIMEOUT_MS),
      ]);
      const options = await variants(row, signal);
      request.signal.throwIfAborted();
      const fallback = variantFor(row);
      const initial = warm?.catch(() =>
        fetchArtwork(options[0] ?? fallback, signal),
      );
      let blob;
      if (options.length > 1) {
        const { pickArtwork } = await import("./artwork-picker.js");
        blob = await pickArtwork(row, options, request.signal, initial);
      } else
        blob = await (initial ?? fetchArtwork(options[0] ?? fallback, signal));
      if (!blob) return;
      const image = await decodeArtwork(blob);
      if (request.signal.aborted) return;
      toast(`Loaded ${row.title}`);
      select(image, row);
    } catch {
      if (request.signal.aborted) return;
      show(true);
      status.textContent = "This cover could not be loaded. ";
      status.classList.add("has-error");
      const link = document.createElement("a");
      link.href = variantFor(row).fallback;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Download it and drop it in";
      status.append(link);
      toast("This cover could not be loaded.");
    } finally {
      if (choosing === request) choosingRow = false;
    }
  }
  input.oninput = () => {
    reset();
    if (input.value.trim().length < config.MIN_CHARS) {
      show(false);
      return;
    }
    timer = setTimeout(() => run("typeahead"), config.DEBOUNCE_MS);
  };
  input.onfocus = () => {
    if (rows.length && !choosingRow) show(true);
  };
  input.onkeydown = (event) => {
    const key = event.key;
    if (key === "Escape" && !menu.hidden) {
      event.preventDefault();
      show(false);
      active = -1;
      return;
    }
    if (key === "Enter") {
      event.preventDefault();
      if (active >= 0 && !menu.hidden) pick(active);
      else run("explicit");
      return;
    }
    if (!rows.length || !["ArrowDown", "ArrowUp", "Home", "End"].includes(key))
      return;
    event.preventDefault();
    show(true);
    const index =
      key === "Home"
        ? 0
        : key === "End"
          ? rows.length - 1
          : active < 0
            ? key === "ArrowDown"
              ? 0
              : rows.length - 1
            : (active + rows.length + (key === "ArrowDown" ? 1 : -1)) %
              rows.length;
    focusRow(index);
  };
  list.onclick = (event) => {
    const row = event.target.closest("[data-row]");
    if (row) pick(Number(row.dataset.row));
  };
  list.onpointermove = (event) => {
    const node = event.target.closest("[data-row]");
    if (
      node &&
      event.pointerType !== "touch" &&
      Number(node.dataset.row) !== active
    )
      focusRow(Number(node.dataset.row));
  };
  root.querySelector("[data-songs]").onclick = () => {
    input.focus();
    run("songs");
  };
  root.querySelector("[data-local]").onclick = upload;
  const dismiss = (event) => {
    if (!root.contains(event.target)) {
      show(false);
      active = -1;
    }
  };
  document.addEventListener("pointerdown", dismiss);
  root.addEventListener("focusout", (event) => {
    if (
      event.relatedTarget &&
      !root.contains(event.relatedTarget) &&
      !choosingRow
    )
      show(false);
  });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const cycle = rotate
    ? setInterval(() => {
        if (
          !mounted ||
          reduced.matches ||
          document.hidden ||
          document.activeElement === input ||
          input.value
        )
          return;
        placeholder = (placeholder + 1) % examples.length;
        input.placeholder = `Search an album: ${examples[placeholder]}`;
      }, config.PLACEHOLDER_MS)
    : 0;
  return () => {
    mounted = false;
    reset();
    clearInterval(cycle);
    document.removeEventListener("pointerdown", dismiss);
  };
}
