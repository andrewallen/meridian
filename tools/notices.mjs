import {
  appendFileSync,
  readFileSync,
  copyFileSync,
  mkdirSync,
  existsSync,
  realpathSync,
  readdirSync,
} from "node:fs";
import { resolve, dirname, join } from "node:path";
// Run after the single-file build in the Studio or independent application root.
const studio = process.argv.includes("--studio");
const base = resolve(studio ? "../.." : ".");
const designDir = join(base, studio ? "packages/design-system" : "meridian");
const seen = new Set(),
  notices = new Map();
function visit(pkg, dir) {
  let root = resolve(dir);
  while (!existsSync(join(root, "node_modules", pkg, "package.json"))) {
    if (root === dirname(root)) throw Error("Unresolved dependency " + pkg);
    root = dirname(root);
  }
  const path = realpathSync(join(root, "node_modules", pkg));
  if (seen.has(path)) return;
  seen.add(path);
  const meta = JSON.parse(readFileSync(join(path, "package.json")));
  const file = readdirSync(path).find((name) =>
    /^licen[cs]e(\.(md|txt))?$/i.test(name),
  );
  if (!file) throw Error("Missing licence for " + pkg);
  // Apache-2.0 packages may carry a NOTICE that must travel with the licence.
  const notice = join(path, "NOTICE");
  const text =
    readFileSync(join(path, file), "utf8") +
    (existsSync(notice) ? "\n" + readFileSync(notice, "utf8") : "");
  notices.set(text, [...(notices.get(text) || []), pkg + " " + meta.version]);
  for (const dep of Object.keys(meta.dependencies || {})) visit(dep, path);
}
const design = JSON.parse(readFileSync(join(designDir, "package.json")));
const roots = [
  ...Object.keys(design.peerDependencies),
  ...Object.keys(design.dependencies),
];
const licence = (folder, name) => readFileSync(join(folder, name), "utf8");
notices.set(licence(studio ? base : designDir, "LICENSE"), ["Meridian " + design.version]);
notices.set(licence(designDir, "LICENSE.shadcn"), ["shadcn/ui · Base Nova"]);
if (studio) visit("tailwindcss", base);
else notices.set(licence(designDir, "LICENSE.tailwindcss"), ["Tailwind CSS · compiled foundation"]);
for (const root of roots)
  visit(root, studio ? designDir : join(base, "node_modules", design.name));
const text = Array.from(
  notices,
  ([content, names]) => names.join(", ") + "\n" + content,
).join("\n");
appendFileSync(
  "dist/index.html",
  "\n<!-- Bundled notices\n" + text.replaceAll("--", "—") + "\n-->\n",
);
if (studio) {
  mkdirSync("../../dist", { recursive: true });
  copyFileSync("dist/index.html", "../../dist/index.html");
}
