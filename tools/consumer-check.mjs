// Run from an independent application root after installing the reviewed archive.
// This is a source review aid. It cannot authenticate its own archive or verify
// what the application actually renders or discloses.
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import ts from "typescript";
import { inventory } from "./conformance.mjs";

const entry = "@meridian/design-system";
const css = entry + "/meridian.css";
const installed = "node_modules/" + entry;
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const digest = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
const errors = new Set();
const report = (message) => errors.add(message);

function verifySource(pkg) {
  if (!/^file:(?:\.\/)?meridian\/?$/.test(pkg.dependencies?.[entry]))
    report("package.json must declare " + entry + " as file:./meridian");
  const manifest = "meridian/manifest.json";
  if (pkg.meridian?.manifestSha256 !== digest(manifest))
    throw Error("package.json meridian.manifestSha256 does not match the extracted manifest");
  const { files, version } = json(manifest);
  for (const name of ["package.json", "src/index.ts", "src/meridian.css"])
    if (!Object.hasOwn(files, name)) throw Error("Missing manifest entry: " + name);
  const design = json("meridian/package.json");
  if (!version || pkg.meridian.version !== version || design.version !== version || design.name !== entry)
    report("package.json meridian.version must match the manifest and " + entry);
  // npm can install the new local archive while leaving its previous version
  // in the lockfile. Check both link and physical-copy lockfile formats.
  if (existsSync("package-lock.json")) {
    const lock = json("package-lock.json");
    const record = lock.packages?.[installed];
    const locked = record?.link ? lock.packages[record.resolved]?.version : record?.version;
    if (locked !== version)
      report("package-lock.json must record " + entry + " " + version +
        ". Refresh it with npm install, review the diff, then run npm ci.");
  }
  const roots = ["meridian"];
  if (realpathSync(installed) !== realpathSync("meridian")) roots.push(installed);
  for (const root of roots) {
    if (digest(root + "/manifest.json") !== pkg.meridian.manifestSha256)
      report(root + "/manifest.json differs from the reviewed manifest");
    for (const [name, hash] of Object.entries(files)) {
      const file = root + "/" + name;
      if (!lstatSync(file, { throwIfNoEntry: false })?.isFile() || digest(file) !== hash)
        report(file + " is missing or differs from the reviewed source");
    }
    // Extra files can change extensionless imports even if all hashes match.
    for (const item of readdirSync(root + "/src", { recursive: true, withFileTypes: true })) {
      if (item.isDirectory()) continue;
      const file = relative(root, resolve(item.parentPath, item.name)).split(sep).join("/");
      if (!Object.hasOwn(files, file)) report(root + "/" + file + " is outside the manifest");
    }
  }
  return version;
}

function allowedImports(pkg) {
  const allowed = new Set([entry, "react", "react-dom", "lucide-react"]);
  const runtime = { ...pkg.dependencies, ...pkg.peerDependencies, ...pkg.optionalDependencies };
  const domain = pkg.meridian.domainDependencies ?? [];
  if (!Array.isArray(domain)) throw Error("meridian.domainDependencies must be an array of package names");
  // Domain packages require explicit consumer review. Engine and UI packages
  // belong to Meridian even when the consumer has a separate reason to use one.
  const ui = /^(?:@(?:meridian|base-ui|radix-ui|mui|chakra-ui|emotion|headlessui|shadcn|tanstack\/react-table)(?:\/|$)|echarts|zrender|recharts|d3(?:-|$)|chart\.js|tailwindcss|tailwind-merge|clsx|class-variance-authority|styled-components|react-markdown|remark-gfm|rehype-)/;
  for (const name of domain) {
    if (!Object.hasOwn(runtime, name) || ui.test(name))
      report("Invalid domain dependency in package.json: " + name);
    else allowed.add(name);
  }
  for (const [name, spec] of Object.entries(runtime))
    if (!allowed.has(name) || /^npm:/.test(spec))
      report("package.json has an unapproved dependency: " + name);
  for (const name of Object.keys(pkg.devDependencies ?? {}))
    if (ui.test(name)) report("package.json has an unapproved UI dependency: " + name);
  return allowed;
}

function checkHtml() {
  // The starter uses Vite's plain HTML entry. Check common ways to add a
  // second presentation layer outside the TypeScript files we scan.
  for (const file of readdirSync(".").filter((name) => /\.html?$/i.test(name))) {
    const html = readFileSync(file, "utf8").replace(/<!--[\s\S]*?-->/g, "");
    for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
      if (/^<style\b|\sstyle\s*=|^<link\b.*\bstylesheet\b/is.test(tag))
        report(file + " must use the public Meridian stylesheet only");
      if (/^<(?:button|input|select|textarea|table|dialog|svg|canvas|meter|progress|details|iframe)\b/i.test(tag))
        report(file + " must use Meridian for controls and drawings");
      if (/^<script\b/i.test(tag)) {
        const script = tag.match(/\ssrc\s*=\s*["']?([^\s"'<>]+)/i)?.[1];
        if (!script || !/^(?:\.?\/)?src\/[\w./-]+\.[cm]?[jt]sx?$/.test(script) ||
            script.includes("..") || !existsSync(script.replace(/^\//, "")))
          report(file + " must load application scripts from src/");
      }
    }
  }
}

function checkApplication(pkg) {
  checkHtml();
  const allowed = allowedImports(pkg);
  const components = new Set(["ApplicationFrame", "RecordWorkspace", "WorkspacePage", "WorkspaceSettings"]);
  const hooks = new Set(["useAppearance", "usePrivacy"]);
  let stylesheet = false;

  function inspect(source) {
    const bindings = new Map();
    const namespaces = new Set();
    const file = source.fileName;
    for (const d of source.parseDiagnostics)
      report(file + ":" + (source.getLineAndCharacterOfPosition(d.start).line + 1) +
        " " + ts.flattenDiagnosticMessageText(d.messageText, " "));
    for (const node of source.statements) {
      if (!ts.isImportDeclaration(node)) continue;
      const spec = node.moduleSpecifier.text;
      if (spec === css && !node.importClause) stylesheet = true;
      if (spec !== entry || node.importClause?.isTypeOnly) continue;
      const imports = node.importClause?.namedBindings;
      if (!imports) continue;
      if (ts.isNamespaceImport(imports)) namespaces.add(imports.name.text);
      else for (const item of imports.elements)
        if (!item.isTypeOnly)
          bindings.set(item.name.text, (item.propertyName ?? item.name).text);
    }
    function binding(node) {
      if (ts.isIdentifier(node)) return bindings.get(node.text);
      if (ts.isPropertyAccessExpression(node) && namespaces.has(node.expression.getText()))
        return node.name.text;
    }
    function checkImport(spec, location) {
      if (typeof spec !== "string") return report(location + " must use literal import paths");
      if (spec === entry || spec === css) return;
      if (spec.startsWith(entry + "/")) return report(location + " imports a private Meridian path: " + spec);
      if (/\.(?:css|s[ac]ss|pcss|less|styl)(?:[?#]|$)/i.test(spec))
        return report(location + " imports a separate stylesheet: " + spec);
      if (/^\.\.?\//.test(spec)) {
        const path = relative("src", resolve(dirname(file), spec));
        if (path === ".." || path.startsWith(".." + sep) || path.split(sep).includes("node_modules"))
          report(location + " imports outside consumer src/: " + spec);
        return;
      }
      const name = spec.split("/").slice(0, spec.startsWith("@") ? 2 : 1).join("/");
      if (!allowed.has(name)) report(location + " imports an unapproved dependency: " + spec);
    }
    return (node, location) => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        components.delete(binding(node.tagName));
        if (["details", "summary", "a", "iframe", "link"].includes(node.tagName.getText()))
          report(location + " must use Meridian for " + node.tagName.getText());
      }
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
        if (node.moduleSpecifier) checkImport(node.moduleSpecifier.text, location);
      }
      if (ts.isExternalModuleReference(node)) checkImport(node.expression.text, location);
      if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument))
        checkImport(node.argument.literal.text, location);
      if (ts.isCallExpression(node)) {
        hooks.delete(binding(node.expression));
        if (node.expression.kind === ts.SyntaxKind.ImportKeyword || node.expression.getText() === "require") {
          const spec = node.arguments[0];
          if (!spec || !ts.isStringLiteralLike(spec)) report(location + " must use literal import paths");
          else checkImport(spec.text, location);
        }
      }
      if (ts.isObjectLiteralElementLike(node) && node.name) {
        const key = node.name.text;
        // A domain record can itself have type "custom" or a graphic field.
        const chartContext = ts.findAncestor(node, parent =>
          ["option", "options", "series"].includes(parent.name?.text));
        if (key === "renderItem" || (chartContext && (key === "graphic" ||
          (key === "type" && node.initializer?.text === "custom"))))
          report(location + " must use native chart series through Meridian");
      }
    };
  }
  inventory(".", { design: "meridian/src", inspect, report });
  if (!stylesheet) report("src/ must import " + css + " for its side effects");
  for (const name of [...components, ...hooks])
    report("src/ must import and use " + name + " from " + entry);
}

try {
  const pkg = json("package.json");
  const version = verifySource(pkg);
  if (!errors.size) checkApplication(pkg);
  if (!errors.size) console.log("Meridian " + version + " consumer source checks passed");
} catch (error) {
  report(error.message);
}
if (errors.size) {
  console.error("Meridian consumer exceptions:\n- " + [...errors].join("\n- "));
  process.exitCode = 1;
}
