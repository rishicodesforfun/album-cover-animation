export const normalize = (text) =>
  String(text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const edition =
  /\s*(?:\([^)]*(?:deluxe|expanded|remaster|anniversary|bonus|special|edition)[^)]*\)|\[[^\]]*(?:deluxe|expanded|remaster|anniversary|bonus|special|edition)[^\]]*\]|\s[-–—]\s(?:\d+\s*)?(?:remaster|deluxe|expanded|anniversary).*)$/i;
export const baseTitle = (title) => {
  let base = title.trim();
  while (edition.test(base)) base = base.replace(edition, "").trim();
  return base;
};
export const albumKey = ({ title, artist }) =>
  normalize(baseTitle(title)) + "|" + normalize(artist);
export function score(row, query) {
  const title = normalize(row.title),
    base = normalize(baseTitle(row.title));
  const both = `${title} ${normalize(row.artist)}`;
  if (title === query || base === query) return 3;
  if (title.startsWith(query)) return 2;
  return query.split(" ").every((word) => both.includes(word)) ? 1 : 0;
}
export function groupEditions(rows, query) {
  const albums = rows.filter(
    (row) => !/\s[-–]\s(?:single|ep)$/i.test(row.title),
  );
  const groups = new Map();
  const ranked = [...(albums.length ? albums : rows)].sort(
    (a, b) => score(b, query) - score(a, query),
  );
  for (const row of ranked) {
    const key = albumKey(row);
    const group = groups.get(key);
    if (!group) groups.set(key, { ...row, editions: [row] });
    else if (!group.editions.some((item) => item.art100 === row.art100))
      group.editions.push(row);
  }
  return [...groups.values()];
}
