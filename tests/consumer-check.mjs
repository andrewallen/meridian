// Exercise the shipped command from outside the repository. Deliberately keep
// separate installed and extracted trees so a stale npm install is observable.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = mkdtempSync(join(tmpdir(), "meridian-consumer-check-"));
const entry = "@meridian/design-system";
const { version } = JSON.parse(readFileSync("packages/design-system/package.json"));
const file = (path) => join(root, path);
const put = (path, contents) => writeFileSync(file(path), contents);
const check = (...expected) => {
  const result = spawnSync(process.execPath, ["meridian/tools/consumer-check.mjs"], {
    cwd: root, encoding: "utf8",
  });
  assert.equal(result.status, expected.length ? 1 : 0, result.stderr || result.stdout);
  for (const pattern of expected) assert.match(result.stderr, pattern);
  if (!expected.length) assert.match(result.stdout, /consumer source checks passed/);
};

try {
  const installed = "node_modules/" + entry;
  cpSync("dist/meridian-" + version, file("meridian"), { recursive: true });
  cpSync(file("meridian"), file(installed), { recursive: true });
  symlinkSync(resolve("node_modules/typescript"), file("node_modules/typescript"), "dir");
  const manifestSha256 = createHash("sha256")
    .update(readFileSync(file("meridian/manifest.json"))).digest("hex");
  const pkg = {
    dependencies: { [entry]: "file:./meridian", "fixture-data": "1.0.0" },
    meridian: { version, manifestSha256, domainDependencies: ["fixture-data"] },
  };
  const writePackage = (overrides = {}) =>
    put("package.json", JSON.stringify({ ...pkg, ...overrides }));
  writePackage();
  mkdirSync(file("src"));
  const html = '<!doctype html><script type="module" src="/src/main.tsx"></script>';
  put("index.html", html);
  const app = `
    import "@meridian/design-system/meridian.css";
    import { ApplicationFrame as Frame, usePrivacy as mask } from "@meridian/design-system";
    import * as M from "@meridian/design-system";
    import "fixture-data/records";
    const row = { type: "custom", graphic: "photo", id: "#123456" };
    export function App() {
      const privacy = mask(), settings = M.useAppearance("sample");
      return <Frame settings={settings}>
        <M.RecordWorkspace privacy={privacy.control} settings={<M.WorkspaceSettings />}>
          <M.WorkspacePage><div className="m-workspace-main"/></M.WorkspacePage>
        </M.RecordWorkspace>
      </Frame>;
    }`;
  put("src/main.tsx", app);
  check();
  for (const link of [false, true]) {
    const lock = v => put("package-lock.json", JSON.stringify({ packages: {
      [installed]: link ? { resolved: "meridian", link } : { version: v },
      ...(link ? { meridian: { version: v } } : {}),
    }}));
    lock("3.4.1");
    check(/package-lock.json must record/);
    lock(version);
    check();
  }

  put("index.html", '<link rel="stylesheet" href="outside.css"><button style="color:red"></button><script src="/other.ts"></script>');
  check(/public Meridian stylesheet/, /controls and drawings/, /scripts from src/);
  put("index.html", "<style>p{color:red}</style><script>start()</script>");
  check(/public Meridian stylesheet/, /scripts from src/);
  put("index.html", html);

  writePackage({ meridian: { ...pkg.meridian, version: "0.0.0" } });
  check(/meridian.version/);
  writePackage({ meridian: { ...pkg.meridian, manifestSha256: "bad" } });
  check(/manifestSha256/);
  writePackage({ dependencies: { ...pkg.dependencies, [entry]: "^1.0", echarts: "1" } });
  check(/file:\.\/meridian/);
  writePackage({
    dependencies: { ...pkg.dependencies, echarts: "1", "react-markdown": "1", "other-ui": "1" },
    devDependencies: { recharts: "1" },
    meridian: { ...pkg.meridian, domainDependencies: ["fixture-data", "echarts", "react-markdown"] },
  });
  check(/Invalid domain dependency.*echarts/, /Invalid domain dependency.*react-markdown/, /unapproved dependency.*other-ui/, /UI dependency.*recharts/);
  writePackage();

  put("src/main.tsx", app.replace(/import ".*css";/, "").replace("mask()", "null")
    .replace("<M.WorkspaceSettings />", "null"));
  check(/import .*meridian.css/, /usePrivacy/, /WorkspaceSettings/);
  put("src/main.tsx", app);
  put("src/local.scss", ".other {}");
  put("src/local.tsx", `
    import "@meridian/design-system/src/ui/button";
    import "../meridian/src/index";
    import "./extra.css";
    import type {A} from "echarts/core";
    export * from "@base-ui/react";
    void import("other-ui");
    require("recharts");
    const options = {series: [{type: "custom", renderItem() {}, color: "#123456"}]};
    const page = <div className="nonstandard" style={{margin:0}} onClick={()=>{}}>
      <button/><svg/><canvas/>
    </div>;`);
  check(/local.scss.*stylesheet/, /local.tsx:2.*private Meridian/, /outside consumer src/,
    /separate stylesheet/, /echarts\/core/, /@base-ui/, /other-ui/, /recharts/, /native chart series/,
    /className/, /for style\b/, /interaction/, /for button/, /drawing/, /for canvas/, /for colour/);
  rmSync(file("src/local.scss"));
  rmSync(file("src/local.tsx"));
  put(installed + "/src/index.ts", "export {}");
  put("meridian/src/extra.ts", "");
  rmSync(file("meridian/src/meridian.css"));
  check(/node_modules.*index.ts.*differs/, /extra.ts.*outside the manifest/, /meridian.css.*missing/);
  console.log("Portable consumer source checks passed positive and negative fixtures");
} finally {
  rmSync(root, { recursive: true, force: true });
}
