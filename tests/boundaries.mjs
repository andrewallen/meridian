import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const cwd = mkdtempSync(join(tmpdir(), "meridian-boundaries-"));
const check = resolve("tools/boundaries.mjs");
try {
  for (const owner of [
    "apps/first",
    "apps/second",
    "examples/demo",
    "packages/shared",
  ]) {
    mkdirSync(join(cwd, owner, "src"), { recursive: true });
    writeFileSync(
      join(cwd, owner, "package.json"),
      JSON.stringify({
        name: "@meridian/" + owner.split("/")[1],
        private: true,
        dependencies: owner.startsWith("apps/")
          ? { "@meridian/shared": "1.0.0" }
          : {},
      }),
    );
  }
  function verify(path, content, error) {
    const file = join(cwd, path);
    writeFileSync(file, content);
    const r = spawnSync(process.execPath, [check], { cwd, encoding: "utf8" });
    if (error) {
      assert.notEqual(r.status, 0);
      assert.match(r.stderr, error);
    } else assert.equal(r.status, 0, r.stderr);
    rmSync(file);
  }
  verify("apps/first/src/a.ts", 'import "@meridian/shared"', null);
  verify(
    "apps/first/src/a.ts",
    'import type {A} from "@meridian/second"',
    /depends on an application/,
  );
  verify(
    "apps/second/src/b.ts",
    'import("../../first/src/a")',
    /leaves its workspace/,
  );
  verify(
    "packages/shared/src/lib.ts",
    'export * from "@meridian/first"',
    /depends on an application/,
  );
  verify(
    "packages/shared/src/base.css",
    '@import "../../../apps/second/src/app.css";',
    /leaves its workspace/,
  );
  verify(
    "apps/first/src/demo.ts",
    'import "@meridian/demo"',
    /depends on an application or example/,
  );
  verify(
    "examples/demo/src/app.ts",
    'import "@meridian/first"',
    /depends on an application or example/,
  );
  verify("apps/first/src/new.tsx", "export const plot = <svg />", /must use Meridian/);
  verify("examples/demo/src/new.tsx", "export const plot = <canvas />", /must use Meridian/);
  for(const example of ["<button/>","<input/>","<table/>","<div style={{padding:1}}/>",'<div className="local"/>','React.createElement("button")'])
    verify("apps/first/src/new.tsx","export const local = "+example,/must use Meridian/);
  verify("examples/demo/src/new.css",".local {color:red}",/must use Meridian/);
  verify("apps/first/src/new.tsx",'import "other-ui"',/unapproved UI dependency/);
  mkdirSync(join(cwd, "packages/design-system"));
  writeFileSync(join(cwd, "packages/design-system/package.json"),
    JSON.stringify({ name: "@meridian/design-system", version: "1.2.0", private: true }));
  mkdirSync(join(cwd, "packages/design-system/src"));
  writeFileSync(join(cwd, "packages/design-system/src/test.css"), ".primary {} .secondary {}");
  verify("apps/first/src/new.tsx", 'const a=<div className={ok?"primary":"secondary"}/>', null);
  verify("apps/first/src/new.tsx", 'const a=<div className={ok?"primary":"custom"}/>', /must use Meridian/);
  verify("packages/design-system/src/duplicate.tsx","const x=<button/>",/must compose shared foundation/);
  verify("apps/first/src/new.tsx",'import "recharts"',/unapproved UI dependency/);
  verify("apps/first/src/new.tsx",'import "@meridian/design-system/ui/button"',/private Meridian path/);
  const src = "packages/design-system/src/";
  for (const sample of [
    'import { CustomChart as Make } from "echarts/charts"',
    'const opts = { media: [{ option: { series: [{type:"custom"}] } }] }',
    'import { EnginePlot } from "./engine"; const plot = <svg/>',
    'import { init } from "echarts/core"; init(host).getModel()',
  ]) verify(src + "chart.tsx", sample, /native ECharts series/);
  verify(src + "chart.tsx", 'const plot = {series: [{type:"bar", stack:"steps"}]}', null);
  const ui = src + "ui/";
  mkdirSync(join(cwd, ui));
  const registry = "https://ui.shadcn.com/r/styles/base-nova";
  const upstream = registry + "/button.json";
  const stock = { upstream, status: "stock", adaptations: [] };
  const manifest = {
    baselineStyle: "base-nova",
    registry,
    lastAudited: "2026-12-13",
    files: { "button.tsx": stock },
  };
  const provenance = ui + "provenance.json";
  const component = ui + "button.tsx";
  const button =
    "// Adapted from " +
    upstream +
    " (MIT, see LICENSE.shadcn).\nexport const Button = <button/>;";
  writeFileSync(join(cwd, provenance), JSON.stringify(manifest));
  verify(component, button, null);
  verify(
    component,
    "export const Button = <button/>",
    /requires Base Nova attribution/,
  );
  for (const fork of ["useComponentStyle()", '"base-{nova,vega,mira}"'])
    verify(component, button + fork, /runtime style forks/);

  writeFileSync(join(cwd, component), button);
  verify(ui + "extra.tsx", button, /untracked in provenance/);
  verify(src + "extra.css", "/* [data-slot=button] */", null);
  verify(
    src + "extra.css",
    '[data-slot = "button"] {}',
    /Unreviewed .*override/,
  );
  verify(src + "theme.css", "[data-slot=new] {}", /Unreviewed .*override/);
  verify(
    src + "theme.css",
    "[data-slot=button] {}".repeat(5),
    /Unreviewed .*override/,
  );
  mkdirSync(join(cwd, "tools"));
  verify(
    "tools/source.mjs",
    'const files = ["src/ui/button.tsx"]',
    /must be listed/,
  );
  verify(
    provenance,
    JSON.stringify({ ...manifest, lastAudited: "2026-02-30" }),
    /Invalid Base Nova metadata/,
  );
  verify(
    provenance,
    JSON.stringify({
      ...manifest,
      files: { ...manifest.files, "old.tsx": stock },
    }),
    /Stale provenance/,
  );
  for (const entry of [
    { ...stock, status: "adapted" },
    { ...stock, adaptations: ["Changed"] },
    { ...stock, upstream: registry + "/input.json" },
  ])
    verify(
      provenance,
      JSON.stringify({ ...manifest, files: { "button.tsx": entry } }),
      /Check upstream/,
    );
  writeFileSync(join(cwd, provenance), JSON.stringify(manifest));

  verify("apps/first/package.json", JSON.stringify({
    name: "@meridian/first", private: true, dependencies: { "@meridian/design-system": "^1.2.0" }
  }), /must pin the exact/);
  console.log("Workspace isolation examples passed");
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
