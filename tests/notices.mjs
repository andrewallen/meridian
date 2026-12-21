import {
  appendFileSync,
  readFileSync,
  copyFileSync,
  mkdirSync,
  existsSync,
  readdirSync,
} from "node:fs";
import { resolve, dirname, join } from "node:path";
const studio = process.argv.includes("--studio");
const seen = new Set(),
  notices = new Map();
function visit(pkg, dir) {
  let root = resolve(dir);
  while (!existsSync(join(root, "node_modules", pkg, "package.json"))) {
    if (root === dirname(root)) throw Error("Unresolved dependency " + pkg);
    root = dirname(root);
  }
  const path = join(root, "node_modules", pkg);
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
const design = JSON.parse(
  readFileSync("../../packages/design-system/package.json"),
);
const roots = [
  ...Object.keys(design.peerDependencies),
  ...Object.keys(design.dependencies),
  "tailwindcss",
];
notices.set(
  readFileSync("../../packages/design-system/LICENSE.shadcn", "utf8"),
  ["shadcn/ui · Base Nova · Meridian"],
);
for (const root of roots) visit(root, "../..");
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
