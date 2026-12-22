// Keep workspace edges explicit, including type imports and CSS imports.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import ts from "typescript";
import { verify } from "./conformance.mjs";

const workspaces = new Map();
for (const kind of ["apps", "examples", "packages"]) {
  if (!existsSync(kind)) continue;
  for (const folder of readdirSync(kind, { withFileTypes: true })) {
    if (!folder.isDirectory()) continue;
    const root = resolve(kind, folder.name);
    const pkg = JSON.parse(readFileSync(root + "/package.json", "utf8"));
    if (!pkg.private || !pkg.name || workspaces.has(pkg.name))
      throw Error("Expected unique private workspace: " + root);
    workspaces.set(pkg.name, { root, pkg, kind });
  }
}

function check(owner, file, spec) {
  if (spec.startsWith(".") || spec.startsWith("/")) {
    const path = relative(owner.root, resolve(dirname(file), spec));
    if (path === ".." || path.startsWith(".." + sep))
      throw Error(file + " leaves its workspace: " + spec);
    return;
  }
  const name = spec
    .split("/")
    .slice(0, spec.startsWith("@") ? 2 : 1)
    .join("/");
  if (
    name === "@meridian/design-system" &&
    spec !== name &&
    !Object.hasOwn(
      workspaces.get(name)?.pkg.exports || {},
      spec.replace(name, "."),
    )
  )
    throw Error(file + " imports a private Meridian path: " + spec);
  const target = workspaces.get(name);
  if (target && target.kind !== "packages")
    throw Error(file + " depends on an application or example: " + name);
  if (
    name.startsWith("@meridian/") &&
    (!target || !(name in (owner.pkg.dependencies || {})))
  )
    throw Error(file + " requires a declared local dependency: " + name);
}

function portableFiles() {
  const path = "tools/source.mjs";
  if (!existsSync(path)) return;
  // Inspect the literal list without running the archive builder.
  const script = ts.createSourceFile(
    path,
    readFileSync(path, "utf8"),
    ts.ScriptTarget.Latest,
  );
  const files = script.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => statement.declarationList.declarations)
    .find(({ name }) => name.text === "files")?.initializer;
  if (!files || !ts.isArrayLiteralExpression(files))
    throw Error("Expected an explicit files array in " + path);
  return new Set(
    files.elements.filter(ts.isStringLiteral).map((item) => item.text),
  );
}

function checkVendor(ui) {
  const manifest = ui + "/provenance.json";
  if (!existsSync(manifest)) throw Error("Missing " + manifest);
  const { baselineStyle, registry, lastAudited, files } = JSON.parse(
    readFileSync(manifest, "utf8"),
  );
  if (
    baselineStyle !== "base-nova" ||
    registry !== "https://ui.shadcn.com/r/styles/base-nova" ||
    typeof lastAudited !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(lastAudited) ||
    !Number.isFinite(Date.parse(lastAudited)) ||
    new Date(lastAudited).toISOString().slice(0, 10) !== lastAudited ||
    !files ||
    typeof files !== "object" ||
    Array.isArray(files)
  )
    throw Error("Invalid Base Nova metadata in " + manifest);

  const portable = portableFiles();
  const names = new Set();
  for (const entry of readdirSync(ui, { withFileTypes: true })) {
    if (!entry.isFile())
      throw Error("Expected a regular vendor file: " + entry.name);
    names.add(entry.name);
  }
  for (const name of Object.keys(files))
    if (!names.has(name) || name === "provenance.json")
      throw Error("Stale provenance.json entry: " + name);
  for (const name of names) {
    const path = ui + "/" + name;
    if (portable && !portable.has("src/ui/" + name))
      throw Error(path + " must be listed in tools/source.mjs");
    if (name === "provenance.json") continue;
    if (!Object.hasOwn(files, name))
      throw Error(path + " is untracked in provenance.json");
    if (!name.endsWith(".tsx")) continue;
    const text = readFileSync(path, "utf8");
    const attribution = text
      .split(/\r?\n/, 3)
      .join("\n")
      .match(
        /^\/\/ Adapted from (https:\/\/ui\.shadcn\.com\/r\/styles\/base-nova\/[a-z0-9-]+\.json) \(MIT, see LICENSE\.shadcn\)\./m,
      );
    if (!attribution)
      throw Error(
        path + " requires Base Nova attribution within the first three lines",
      );
    if (
      /StyleContext|useComponentStyle|base-\{nova,vega,mira\}|ComponentStyle/.test(
        text,
      )
    )
      throw Error(path + " must not introduce runtime style forks");
    const { upstream, status, adaptations } = files[name] ?? {};
    if (
      upstream !== attribution[1] ||
      !["stock", "adapted"].includes(status) ||
      !Array.isArray(adaptations) ||
      (status === "adapted") !== adaptations.length > 0
    )
      throw Error(
        "Check upstream, status and adaptations in provenance.json for " + name,
      );
  }
}

const slotLimits = {
  "theme.css": {
    badge: 1,
    button: 4,
    card: 2,
    checkbox: 1,
    input: 2,
    "native-select": 2,
    skeleton: 1,
    tabs: 1,
    "tabs-list": 1,
    "tabs-trigger": 4,
  },
};

function checkSlots(path, text) {
  if (path === "foundation.css" || path === "tailwind.css") return;
  const remaining = new Map(Object.entries(slotLimits[path] ?? {}));
  const css = text.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [selector, slot] of css.matchAll(
    /\[\s*data-slot\s*=\s*["']?([^\s"'\]]*)[^\]]*\]/gi,
  )) {
    if (!remaining.get(slot))
      throw Error(
        "Unreviewed [data-slot=...] override in " +
          path +
          " (" +
          selector +
          "). Prefer Tailwind tokens or update the reviewed boundary list.",
      );
    remaining.set(slot, remaining.get(slot) - 1);
  }
}

for (const owner of workspaces.values()) {
  const manifest = owner.root + "/package.json";
  for (const field of [
    "dependencies",
    "peerDependencies",
    "optionalDependencies",
    "devDependencies",
  ]) {
    for (const [name, value] of Object.entries(owner.pkg[field] || {})) {
      check(owner, manifest, name);
      if (
        name === "@meridian/design-system" &&
        value !== workspaces.get(name)?.pkg.version
      )
        throw Error(manifest + " must pin the exact local Meridian version");
      if (/^(file:|link:|npm:@meridian\/)/.test(value))
        throw Error("Use a named workspace dependency: " + name);
    }
  }
  if (owner.kind !== "packages") {
    const baseline = owner.root + "/presentation.json";
    verify(
      owner.root,
      existsSync(baseline) ? JSON.parse(readFileSync(baseline)) : {},
    );
    for (const name of Object.keys(owner.pkg.dependencies || {}))
      if (
        ![
          "@meridian/design-system",
          "react",
          "react-dom",
          "lucide-react",
        ].includes(name) &&
        !workspaces.has(name)
      )
        throw Error(manifest + " unapproved presentation dependency " + name);
  }
  const source = owner.root + "/src";
  const vendor =
    owner.pkg.name === "@meridian/design-system" && existsSync(source + "/ui");
  if (vendor) checkVendor(source + "/ui");
  for (const path of readdirSync(source, { recursive: true })) {
    const file = source + "/" + path;
    if (!/\.(?:[cm]?[jt]sx?|css)$/.test(file)) continue;
    const text = readFileSync(file, "utf8");
    if (
      owner.pkg.name === "@meridian/design-system" &&
      file.endsWith(".tsx") &&
      !path.startsWith("ui" + sep) &&
      /<(?:button|input|textarea|select|table|progress)\b/.test(text)
    )
      throw Error(file + " must compose shared foundation controls");
    if (file.endsWith(".css")) {
      if (vendor) checkSlots(path, text);
      for (const m of text.matchAll(
        /@import\s+(?:url\(\s*)?["']?([^"'\s;)]+)/g,
      ))
        check(owner, file, m[1]);
    } else {
      // Catch custom drawing at source, including nested ECharts media options.
      // Keep the public option callback compatible with existing integrations.
      if (!path.startsWith("ui" + sep) && (
        /\b(?:CustomChart|renderItem)\b|\btype\s*:\s*["']custom["']/.test(text) ||
        (/from ["'](?:echarts\/|\.\/engine["'])/.test(text) && /<(?:svg|canvas)\b|\bgraphic\s*:|\.getModel\s*\(/.test(text))
      )) throw Error(file + " must use native ECharts series and public chart APIs");
      if (owner.kind !== "packages" && /[jt]sx$/.test(file)) {
        const key = relative(".", file).split(sep).join("/");
        if (/<(?:svg|canvas)\b/.test(text))
          throw Error(key + " must use Meridian for new charts or drawings");
      }
      for (const item of ts.preProcessFile(text, true, true).importedFiles) {
        check(owner, file, item.fileName);
        if (
          owner.kind !== "packages" &&
          !item.fileName.startsWith(".") &&
          !/^(?:react(?:-dom)?(?:\/[^/]+)?|lucide-react|@meridian\/[^/]+(?:\/.*)?)$/.test(
            item.fileName,
          )
        )
          throw Error(
            file + " imports an unapproved UI dependency: " + item.fileName,
          );
      }
    }
  }
}
console.log("Workspace boundaries passed:", ...workspaces.keys());
