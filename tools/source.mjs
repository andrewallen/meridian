import {
  readFileSync,
  writeFileSync,
  cpSync,
  mkdirSync,
  lstatSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
const design = "packages/design-system/";
const pkg = JSON.parse(
  readFileSync(design + "package.json"),
);
const { version, peerDependencies: dependencies } = pkg;
const original = (file) =>
  file === "LICENSE.tailwindcss" ? "node_modules/tailwindcss/LICENSE" :
  file.startsWith("src/") || ["components.json", "LICENSE.shadcn"].includes(file)
    ? design + file : file;
const dir = "dist/meridian-" + version;
mkdirSync(dir, { recursive: true });
const hash = (path) =>
  createHash("sha256").update(readFileSync(path)).digest("hex");
const files = [
  "PORTABLE.md",
  "MIGRATION.md",
  "LICENSE",
  "CONSUMER.md",
  "DESIGN.md",
  "REVIEW.md",
  "EVALUATION.md",
  "COVERAGE.md",
  "tools/consumer-check.mjs",
  "tools/conformance.mjs",
  "tools/start.mjs",
  "tools/notices.mjs",
  "starter/main.tsx",
  "starter/page.tsx",
  "starter/data.ts",
  "src/workspace-page.tsx",
  "src/workspace-settings.tsx",
  "components.json",
  "LICENSE.shadcn",
  "LICENSE.tailwindcss",
  "src/tailwind.css",
  "src/foundation.css",
  "src/foundation.tsx",
  "src/portal.tsx",
  "src/linking.tsx",
  "src/surfaces.tsx",
  "src/page-help.tsx",
  "src/ui/alert.tsx",
  "src/ui/badge.tsx",
  "src/ui/breadcrumb.tsx",
  "src/ui/button.tsx",
  "src/ui/card.tsx",
  "src/ui/checkbox.tsx",
  "src/ui/cn.ts",
  "src/ui/collapsible.tsx",
  "src/ui/dropdown-menu.tsx",
  "src/ui/empty.tsx",
  "src/ui/input-group.tsx",
  "src/ui/input.tsx",
  "src/ui/label.tsx",
  "src/ui/native-select.tsx",
  "src/ui/pagination.tsx",
  "src/ui/popover.tsx",
  "src/ui/progress.tsx",
  "src/ui/provenance.json",
  "src/ui/radio-group.tsx",
  "src/ui/select.tsx",
  "src/ui/skeleton.tsx",
  "src/ui/slider.tsx",
  "src/ui/switch.tsx",
  "src/ui/table.tsx",
  "src/ui/tabs.tsx",
  "src/ui/textarea.tsx",
  "src/ui/toast.tsx",
  "src/ui/toggle-group.tsx",
  "src/ui/toggle.tsx",
  "src/ui/tooltip.tsx",

  "src/primitives.tsx",
  "src/analytical.tsx",
  "src/register.css",
  "src/information.tsx",
  "src/appearance.tsx",
  "src/interaction.ts",
  "src/visuals.tsx",
  "src/controls.tsx",
  "src/diagrams.tsx",
  "src/flow-shared.tsx",
  "src/sankey.tsx",
  "src/waterfall.tsx",
  "src/waterfall-series.ts",
  "src/flow-plumbing.tsx",
  "src/flow.css",
  "src/chart.tsx",
  "src/chart-model.ts",
  "src/chart.css",
  "src/echart-host.ts",
  "src/echart.tsx",
  "src/echart-parts.ts",
  "src/echart-catalog.ts",
  "src/chart-tools.tsx",
  "src/exploration.tsx",
  "src/exploration.css",
  "src/workspace-pins.tsx",
  "src/workspace-shell.tsx",
  "src/workspace-base.css",
  "src/workspace-layout.css",
  "src/compact.css",
  "src/components.tsx",
  "src/index.ts",
  "src/records.tsx",
  "src/workspace-navigation.tsx",
  "src/format.ts",
  "src/chart-series.ts",
  "src/engine.tsx",
  "src/table-model.ts",
  "src/patterns.tsx",
  "src/document.tsx",
  "src/theme.css",
  "src/workspace.tsx",
  "src/workspace.css",
  "src/standard.css",
  "src/meridian.css",
];
for (const file of files) {
  if (!lstatSync(original(file)).isFile())
    throw Error("Expected a regular source file: " + file);
  cpSync(original(file), dir + "/" + file);
}
const versions = Object.fromEntries(
  [
    ...Object.keys(dependencies),
    ...Object.keys(
      JSON.parse(readFileSync(design + "package.json")).dependencies,
    ),
    "typescript",
  ].map((name) => [
    name,
    JSON.parse(readFileSync("node_modules/" + name + "/package.json")).version,
  ]),
);
// Ship a local npm package with the compiled foundation and public API.
// Studio's catalogue stylesheet and workspace build scripts stay in the repo.
const portable = {
  name: pkg.name, version, private: true, license: pkg.license, type: pkg.type,
  sideEffects: pkg.sideEffects,
  exports: Object.fromEntries(Object.entries(pkg.exports).filter(([key]) => key !== "./gallery.css")),
  dependencies: pkg.dependencies, peerDependencies: pkg.peerDependencies,
};
writeFileSync(dir + "/package.json", JSON.stringify(portable, null, 2) + "\n");
files.push("package.json");
const starterTools = Object.fromEntries(
  ["@types/react", "@types/react-dom", "vite", "vite-plugin-singlefile"].map(name =>
    [name, JSON.parse(readFileSync("node_modules/" + name + "/package.json")).version]),
);
const manifest = {
  starterTools,
  version,
  versions,
  buildTools: JSON.parse(readFileSync(design + "package.json")).devDependencies,
  files: Object.fromEntries(files.map((f) => [f, hash(dir + "/" + f)])),
};
writeFileSync(dir + "/manifest.json", JSON.stringify(manifest, null, 2) + "\n");
const bundle = "Meridian-Source-" + version + ".tar.gz";
writeFileSync("dist/" + bundle, archive(["manifest.json", ...files]));

// A reproducible ustar archive written here rather than by the system tar, so
// GNU tar and bsdtar cannot differ. Entries are sorted, owned by 0:0 with no
// names, mode 0644, and stamped with one fixed time. The gzip header carries no
// time or name and an unknown operating system, so equal files give equal bytes.
function archive(names) {
  const mtime = 1767225600; // 2026-01-01T00:00:00Z
  const blocks = [];
  for (const name of [...names].sort()) {
    if (!/^[\x21-\x7e]{1,99}$/.test(name))
      throw Error("Archive path must be short printable ASCII: " + name);
    const data = readFileSync(dir + "/" + name);
    const header = Buffer.alloc(512);
    const field = (value, offset, length) => header.write(value, offset, length, "ascii");
    const octal = (value, offset, length) =>
      field(value.toString(8).padStart(length - 1, "0"), offset, length - 1);
    field(name, 0, 100);
    octal(0o644, 100, 8);
    octal(0, 108, 8);
    octal(0, 116, 8);
    octal(data.length, 124, 12);
    octal(mtime, 136, 12);
    field("        ", 148, 8);
    field("0", 156, 1);
    field("ustar\0" + "00", 257, 8);
    octal(0, 329, 8);
    octal(0, 337, 8);
    const sum = header.reduce((total, byte) => total + byte, 0);
    field(sum.toString(8).padStart(6, "0") + "\0 ", 148, 8);
    blocks.push(header, data, Buffer.alloc((512 - (data.length % 512)) % 512));
  }
  blocks.push(Buffer.alloc(1024));
  const tar = Buffer.concat(blocks);
  // Pad to whole 10240-byte records, as tar itself does.
  const padded = Buffer.concat([tar, Buffer.alloc((10240 - (tar.length % 10240)) % 10240)]);
  const gzip = gzipSync(padded, { level: 9 });
  gzip.writeUInt32LE(0, 4); // no modification time
  gzip[9] = 255; // operating system unknown, whatever zlib was built for
  return gzip;
}
