import { resolve } from "node:path";
import ts from "typescript";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, existsSync } from "node:fs";
const digest = (value) =>
  createHash("sha256").update(value).digest("hex").slice(0, 20);
const controls = new Set([
  "input",
  "button",
  "select",
  "textarea",
  "table",
  "dialog",
  "canvas",
  "progress",
  "meter",
  "style",
]);
// The portable check reports every exception with a source location. Studio
// keeps its existing reviewed inventory and fails on new exceptions.
export function inventory(root, {
  design = "packages/design-system/src",
  report,
  inspect,
} = {}) {
  const result = {};
  const classes = new Set();
  if (existsSync(design))
    for (const file of readdirSync(design).filter((name) =>
      name.endsWith(".css") && name !== "foundation.css" && name !== "tailwind.css",
    )) {
      const css = readFileSync(design + "/" + file, "utf8");
      for (const [, name] of css.matchAll(/\.([\w-]+)/g)) classes.add(name);
    }
  // Accept only complete tokens. Never infer classes from arbitrary expressions.
  function standard(node) {
    if (!node) return false;
    if (ts.isJsxExpression(node) || ts.isParenthesizedExpression(node))
      return standard(node.expression);
    const known = (text) =>
      text.split(/\s+/).every((token) => !token || classes.has(token));
    if (ts.isStringLiteralLike(node)) return known(node.text);
    if (ts.isConditionalExpression(node))
      return standard(node.whenTrue) && standard(node.whenFalse);
    if (ts.isTemplateExpression(node)) {
      const head = node.head.text;
      return (
        (!head || /\s$/.test(head)) &&
        known(head) &&
        node.templateSpans.every(
          ({ expression, literal }, i) =>
            standard(expression) &&
            (!literal.text ||
              (/^\s/.test(literal.text) &&
                (i === node.templateSpans.length - 1 ||
                  /\s$/.test(literal.text)) &&
                known(literal.text))),
        )
      );
    }
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === "join" &&
      node.arguments.length === 1 &&
      ts.isStringLiteral(node.arguments[0]) &&
      node.arguments[0].text === " "
    ) {
      const filter = node.expression.expression;
      return (
        ts.isCallExpression(filter) &&
        ts.isPropertyAccessExpression(filter.expression) &&
        filter.expression.name.text === "filter" &&
        filter.arguments.length === 1 &&
        filter.arguments[0].getText() === "Boolean" &&
        ts.isArrayLiteralExpression(filter.expression.expression) &&
        filter.expression.expression.elements.every(standard)
      );
    }
    return false;
  }
  for (const name of readdirSync(root + "/src", { recursive: true }).sort()) {
    if (!/\.(?:css|s[ac]ss|less|styl|pcss|[cm]?[jt]sx?)$/i.test(name)) continue;
    const path = root + "/src/" + name,
      text = readFileSync(path, "utf8");
    const counts = {};
    let location = path;
    const record = (type, value) => {
      if (report) return report(location + " must use Meridian for " + type);
      const key = type + " " + digest(value);
      counts[key] = (counts[key] || 0) + 1;
    };
    if (!/\.[cm]?[jt]sx?$/i.test(name)) record("stylesheet", text);
    else {
      const source = ts.createSourceFile(
        path,
        text,
        ts.ScriptTarget.Latest,
        true,
      );
      const check = inspect?.(source);
      const visit = (node) => {
        if (report)
          location = path + ":" + (source.getLineAndCharacterOfPosition(node.getStart()).line + 1);
        const reject = (what) => {
          if (report) return report(location + " must use Meridian for " + what);
          throw Error(
            path +
              ":" +
              (source.getLineAndCharacterOfPosition(node.getStart()).line + 1) +
              " must use Meridian for " +
              what,
          );
        };
        check?.(node, location);
        if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
          const tag = node.tagName.getText();
          if (controls.has(tag)) reject(tag);
          if (tag === "svg") record("drawing", node.parent.getText());
          for (const attr of node.attributes.properties) {
            if (!ts.isJsxAttribute(attr)) continue;
            const key = attr.name.getText();
            if (key === "className" && standard(attr.initializer)) continue;
            if (["style", "className", "dangerouslySetInnerHTML"].includes(key))
              record(key, attr.getText());
            if (
              /^[a-z]/.test(tag) &&
              [
                "onClick",
                "onPointerDown",
                "onKeyDown",
                "onTouchStart",
                "onTouchEnd",
              ].includes(key)
            )
              record("interaction", tag + key + attr.getText());
          }
        }
        if (
          ts.isStringLiteralLike(node) &&
          /(#[a-f0-9]{3,8}\b|(?:rgb|hsl)a?\()/i.test(node.text) &&
          (!report || ts.findAncestor(node, parent =>
            /(?:colou?r|fill|stroke|background|accent|palette|style)$/i.test(parent.name?.text ?? "")))
        )
          record("colour", node.text);
        if (
          ts.isCallExpression(node) &&
          /(^|\.)(createElement|createElementNS)$/.test(
            node.expression.getText(),
          )
        ) {
          for (const arg of node.arguments)
            if (
              ts.isStringLiteral(arg) &&
              (controls.has(arg.text) || arg.text === "svg")
            )
              reject(arg.text);
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
    }
    if (resolve(root) !== resolve("apps/studio")) {
      const violation = Object.keys(counts).find(
        (k) => !k.startsWith("className "),
      );
      if (violation) throw Error(path + " must use Meridian for " + violation);
    }
    if (Object.keys(counts).length) result[name] = counts;
  }
  return result;
}
export function verify(root, baseline) {
  const current = inventory(root);
  for (const [file, entries] of Object.entries(current))
    for (const [key, count] of Object.entries(entries)) {
      if (count > (baseline[file]?.[key] || 0))
        throw Error(
          root + "/src/" + file + " must use Meridian for new " + key,
        );
    }
  if (JSON.stringify(current) !== JSON.stringify(baseline))
    throw Error(
      root +
        " has retired presentation exceptions. Remove obsolete entries from its baseline.",
    );
}
