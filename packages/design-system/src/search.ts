const clean = (s: string) =>
  s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
function near(a: string, b: string) {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++;
  return a.length === b.length
    ? a.slice(i + 1) === b.slice(i + 1) ||
        (a[i] === b[i + 1] &&
          b[i] === a[i + 1] &&
          a.slice(i + 2) === b.slice(i + 2))
    : a.slice(i + Number(a.length > b.length)) ===
        b.slice(i + Number(b.length > a.length));
}
export function rank<
  T extends { id?: string; name: string; tag: string; keywords?: string[] },
>(entries: T[], input: string) {
  const identifier = input.trim().toLowerCase();
  const query = clean(input);
  if (!query) {
    if (!identifier) return entries;
    const exact = entries.filter(
      (entry) => entry.id?.toLowerCase() === identifier,
    );
    return exact.length ? exact : entries;
  }
  const score = (x: T) => {
    if (x.id?.toLowerCase() === identifier) return -1;
    const name = clean(x.name),
      words = clean([name, x.tag, ...(x.keywords ?? [])].join(" ")).split(" ");
    if (name === query) return 0;
    if (
      x.keywords?.some(
        (k) => clean(k).replaceAll(" ", "") === query.replaceAll(" ", ""),
      )
    )
      return 1;
    if (name.startsWith(query)) return 2;
    if (name.includes(query)) return 3;
    const terms = query.split(" ");
    if (terms.every((t) => words.some((w) => w.startsWith(t)))) return 4;
    if (terms.every((t) => words.some((w) => w.startsWith(t) || near(t, w))))
      return 5;
    return Infinity;
  };
  return entries
    .map((x) => ({ x, s: score(x) }))
    .filter(({ s }) => isFinite(s))
    .sort((a, b) => a.s - b.s)
    .map(({ x }) => x);
}
