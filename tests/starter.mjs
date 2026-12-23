// Build the shipped starter with the locked toolchain, without network access.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { AxeBuilder } from "@axe-core/playwright";
import { webkit } from "playwright";
import { createServer } from "vite";
import { openBrowser } from "./browser.mjs";
import { checkParity } from "./parity.mjs";
import { workingJourney } from "./journey.mjs";
import { notebookPins } from "./adoption43.mjs";

const root = mkdtempSync(join(realpathSync(tmpdir()), "meridian-start-"));
const { version } = JSON.parse(readFileSync("packages/design-system/package.json"));
const run = (file, ...args) => execFileSync(process.execPath, [file, ...args], { cwd: root, stdio: "pipe" });
const webkitOnly = process.argv.includes("--webkit");
const browser = webkitOnly ? await webkit.launch() : await openBrowser();
try {
  const lib = join(root, "meridian");
  mkdirSync(lib);
  execFileSync("tar", ["-xzf", "dist/Meridian-Source-" + version + ".tar.gz", "-C", lib]);
  run("meridian/tools/start.mjs");
  assert.match(readFileSync(join(root, ".npmrc"), "utf8"), /^install-links=false$/m);
  assert.match(readFileSync(join(root, "AGENTS.md"), "utf8"), /WorkspacePage/);
  for (const target of ["DESIGN.md", "PORTABLE.md", "MIGRATION.md"]) {
    assert.ok(readFileSync(join(root, "AGENTS.md"), "utf8").includes("](meridian/" + target));
    assert.ok(readFileSync(join(lib, target), "utf8").length > 0);
  }
  assert.throws(() => run("meridian/tools/start.mjs"), /Already present/);
  const pkg = JSON.parse(readFileSync(join(root, "package.json")));
  const modules = join(root, "node_modules");
  mkdirSync(join(modules, "@meridian"), { recursive: true });
  const installed = join(modules, "@meridian/design-system");
  if (webkitOnly) symlinkSync(lib, installed, "dir");
  else cpSync(lib, installed, { recursive: true });
  const manifest = JSON.parse(readFileSync(join(lib, "manifest.json")));
  for (const name of new Set([...Object.keys(pkg.devDependencies), ...Object.keys(manifest.versions)])) {
    if (name.startsWith("@")) mkdirSync(join(modules, name.split("/")[0]), { recursive: true });
    symlinkSync(resolve("node_modules", name), join(modules, name), "dir");
  }
  run("meridian/tools/consumer-check.mjs");
  run("node_modules/typescript/bin/tsc");
  // A copied package goes through Vite's dependency optimiser during development.
  if (!webkitOnly) await checkDevelopment();
  run("node_modules/vite/bin/vite.js", "build", "--logLevel", "error");
  assert.match(pkg.scripts.build, /node meridian\/tools\/notices\.mjs/);
  run("meridian/tools/notices.mjs");
  const html = readFileSync(join(root, "dist/index.html"), "utf8");
  for (const notice of ["Meridian " + version, "shadcn/ui", "Tailwind CSS", "echarts " + manifest.versions.echarts])
    assert.ok(html.includes(notice), "Missing application notice for " + notice);
  const built = pathToFileURL(join(root, "dist/index.html")).href;
  await notebookPins(browser, built);
  if (!webkitOnly) await checkProduction(built);
} finally {
  await browser.close();
  rmSync(root, {recursive: true, force: true});
}

async function checkDevelopment() {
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
}

async function checkProduction(built) {
  await checkParity(browser, built);
  await workingJourney(browser, built, false);
  for (const [width, colorScheme] of [[1440, "light"], [320, "dark"]]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 }, colorScheme, offline: true, reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.setDefaultTimeout(4000);
    await page.goto(built);
    const main = page.getByRole("main");
    const button = name => page.getByRole("button", { name, exact: true }).first();
    await main.getByRole("heading", { name: "Returns", exact: true }).waitFor();
    const masked = async () => {
      await button("Show figures").waitFor();
      assert.doesNotMatch(await main.innerHTML(), /Brook|Vale|Checked against/);
      assert.equal(await main.locator("table, .plot").count(), 0);
    };
    await masked();
    await button("Show figures").click();
    await main.getByText("214 of 240 received").waitFor();
    assert.ok(await main.evaluate(el => el.scrollWidth <= el.clientWidth));
    const violations = (await new AxeBuilder({page}).analyze()).violations;
    assert.deepEqual(violations.map(v => [v.id, v.nodes.map(n => n.target)]), []);
    if (width === 320) await button("Open navigation").click();
    await button("About Notebook").click();
    const about = page.getByRole("dialog", {name: "About Notebook"});
    await about.getByText(version, {exact: true}).waitFor();
    await page.keyboard.press("Escape");
    await about.waitFor({state:"hidden"});
    if (width === 320) await button("Open navigation").click();
    await button("Settings").click();
    const settings = page.getByRole("dialog", {name: "Settings"});
    await settings.waitFor();
    assert.match(await settings.innerText(), /Hide figures when idle/);
    await page.keyboard.press("Escape");
    await settings.waitFor({state:"hidden"});
    const navigate = async name => {
      if (width === 320) await button("Open navigation").click();
      await button(name).click();
      await main.getByRole("heading", { level:1, name, exact:true }).waitFor();
    };
    await navigate("Overview");
    await main.locator(".m-engine svg").first().waitFor();
    await button("Check coverage 214 received").click();
    await main.getByRole("heading", {name:"Regional coverage",exact:true}).waitFor();
    await button("Compare regions").click();
    await main.getByRole("heading", { level:1, name:"Regional review" }).waitFor();
    await main.locator(".plot .m-engine svg").first().waitFor();
    assert.match(await main.innerText(), /December had no submissions/);
    await main.getByRole("button", { name: "Review overdue" }).click();
    await main.getByText("8 of 240 records", {exact:true}).waitFor();
    await button("Brook").click();
    await button("View site").click();
    await main.getByRole("heading", {name:"Reporting chain"}).waitFor();
    const note = main.getByRole("textbox",{name:"Session note"});
    await note.fill("");
    assert.ok(await button("Save in session").isDisabled());
    await note.fill("Review replacement");
    await main.getByText("Saved · Removed text",{exact:true}).waitFor();
    await main.getByText("Draft · Added text",{exact:true}).waitFor();
    assert.doesNotMatch(await main.innerText(),/No newline at end|@@/);
    await button("Discard draft").click();
    assert.equal(await note.inputValue(),"Escalated on 27 March");
    await note.fill("Review replacement");
    await button("Save in session").click();
    await button("Back to Returns").click();
    await main.getByText("8 of 240 records", {exact:true}).waitFor();
    await main.getByRole("combobox", {name:"Reporting period"}).click();
    await page.getByRole("option", {name:"February 2026"}).click();
    await main.getByText("240 of 240 received", {exact:true}).waitFor();
    assert.equal(await main.getByRole("button", {name:"Review overdue"}).count(), 0);
    await page.keyboard.press("Shift+M");
    await masked();
    assert.deepEqual(errors, []);
    await context.close();
    console.log("Portable starter passed", width, colorScheme);
  }
}
