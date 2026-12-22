// Build the shipped starter with the locked toolchain, without network access.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { AxeBuilder } from "@axe-core/playwright";
import { createServer } from "vite";
import { openBrowser } from "./browser.mjs";

const root = mkdtempSync(join(realpathSync(tmpdir()), "meridian-start-"));
const { version } = JSON.parse(readFileSync("packages/design-system/package.json"));
const run = (file, ...args) => execFileSync(process.execPath, [file, ...args], { cwd: root, stdio: "pipe" });
const browser = await openBrowser();
try {
  const lib = join(root, "meridian");
  mkdirSync(lib);
  execFileSync("tar", ["-xzf", "dist/Meridian-Source-" + version + ".tar.gz", "-C", lib]);
  run("meridian/tools/start.mjs");
  assert.match(readFileSync(join(root, "AGENTS.md"), "utf8"), /WorkspacePage/);
  assert.throws(() => run("meridian/tools/start.mjs"), /Already present/);
  const pkg = JSON.parse(readFileSync(join(root, "package.json")));
  const modules = join(root, "node_modules");
  mkdirSync(join(modules, "@meridian"), { recursive: true });
  cpSync(lib, join(modules, "@meridian/design-system"), { recursive: true });
  const manifest = JSON.parse(readFileSync(join(lib, "manifest.json")));
  for (const name of new Set([...Object.keys(pkg.devDependencies), ...Object.keys(manifest.versions)])) {
    if (name.startsWith("@")) mkdirSync(join(modules, name.split("/")[0]), { recursive: true });
    symlinkSync(resolve("node_modules", name), join(modules, name), "dir");
  }
  run("meridian/tools/consumer-check.mjs");
  run("node_modules/typescript/bin/tsc");
  // A copied package goes through Vite's dependency optimiser during development.
  const server = await createServer({ root, server: { host: "127.0.0.1", port: 0 } });
  try {
    await server.listen();
    const dev = await browser.newPage();
    const errors = [];
    dev.on("pageerror", e => errors.push(e.message));
    await dev.goto(server.resolvedUrls.local[0]);
    await dev.getByRole("heading", { name: "Returns", exact: true }).waitFor({ timeout: 15000 });
    assert.deepEqual(errors, []);
    await dev.close();
  } finally {
    await server.close();
  }
  run("node_modules/vite/bin/vite.js", "build", "--logLevel", "error");
  for (const [width, colorScheme] of [[1440, "light"], [320, "dark"]]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 }, colorScheme, offline: true, reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.setDefaultTimeout(4000);
    await page.goto(pathToFileURL(join(root, "dist/index.html")).href);
    const main = page.locator("main.m-workspace-main");
    const button = name => page.getByRole("button", { name, exact: true }).first();
    await main.getByRole("heading", { name: "Returns", exact: true }).waitFor();
    const masked = async () => {
      await button("Show figures").waitFor();
      assert.doesNotMatch(await main.innerHTML(), /Brook|Vale|Checked against/);
      assert.equal(await main.locator("table, .plot").count(), 0);
    };
    await masked();
    await button("Show figures").click();
    await main.locator(".plot .m-engine svg").waitFor();
    assert.ok(await main.evaluate(el => el.scrollWidth <= el.clientWidth));
    const violations = (await new AxeBuilder({page}).analyze()).violations;
    assert.deepEqual(violations.map(v => [v.id, v.nodes.map(n => n.target)]), []);
    if (width === 320) await button("Open navigation").click();
    await button("Settings").click();
    const settings = page.getByRole("dialog", {name: "Settings"});
    await settings.waitFor();
    assert.match(await settings.innerText(), /Hide figures when idle/);
    await page.keyboard.press("Escape");
    await settings.waitFor({state:"hidden"});
    const search = main.locator("input[type=search]");
    await search.fill("Brook");
    const record = main.locator("tbody tr button");
    await record.press("Enter");
    const preview = page.getByRole("dialog", {name:"Brook"});
    await preview.waitFor();
    await page.keyboard.press("Escape");
    await preview.waitFor({state:"hidden"});
    assert.equal(await search.inputValue(), "Brook");
    await page.waitForFunction(el => el === document.activeElement, await record.elementHandle());
    await record.press("Enter");
    await preview.waitFor();
    await page.keyboard.press("Shift+M");
    await preview.waitFor({state:"hidden"});
    await masked();
    assert.deepEqual(errors, []);
    await context.close();
    console.log("Portable starter passed", width, colorScheme);
  }
} finally {
  await browser.close();
  rmSync(root, {recursive: true, force: true});
}
