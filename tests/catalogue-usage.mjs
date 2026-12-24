// Test the text the reader receives from the built, offline Studio. No import
// from Studio source or workspace type aliases is available to these modules.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { openBrowser } from "./browser.mjs";

const version = JSON.parse(readFileSync("packages/design-system/package.json")).version;
const studio = new URL("../dist/index.html", import.meta.url).href;
const groups = ["Controls", "Foundations", "Information", "Charts", "Feedback", "Layout and navigation"];
const sources = new Map();
const button = (scope, name) => scope.getByRole("button", { name, exact: true });

async function checkStudio(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: 900 }, reducedMotion: "reduce",
    colorScheme: width === 320 ? "dark" : "light", offline: true,
  });
  const errors = [];
  page.setDefaultTimeout(6000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (/^https?:/.test(request.url())) errors.push(request.url());
  });
  // Exercise the copy action without changing the user's system clipboard.
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", {
    value: { writeText: async text => { window.copied = text; } },
  }));
  await page.goto(studio);
  const seen = new Set();
  for (const group of groups) {
    if (width === 320) await button(page, "Open navigation").click();
    await button(page, group).click();
    await page.getByRole("heading", { level: 1, name: group, exact: true }).waitFor();
    for (const card of await page.locator(".m-specimens > [data-component]:visible").all()) {
      const label = await card.getAttribute("data-component");
      const disclosure = button(card, "Defaults and usage");
      await disclosure.click();
      const usage = card.locator(".m-usage");
      const name = await usage.locator("[data-example]").getAttribute("data-example");
      assert(!seen.has(name), label + " needs a distinct example");
      seen.add(name);
      assert.equal(await button(usage, "Default").getAttribute("aria-pressed"), "true", label);
      await button(usage, "Reproduce and verify · Meridian " + version).waitFor();
      const action = usage.locator("[data-task]").getByRole("button", { name: /^Open / });
      assert(await action.isVisible(), label + " needs a working task");
      for (const mode of ["Default", "Recommended"]) {
        if (mode === "Recommended") await button(usage, mode).click();
        await button(usage, "Read source").click();
        const code = await usage.getByRole("textbox", { name: "src/main.tsx" }).inputValue();
        assert(code.includes("export function " + name + "("), label);
        assert(code.includes("<SurveyApp><" + name + (mode === "Recommended" ? " task" : "") + " /></SurveyApp>"), label);
        assert(code.includes('<About version="Preview"'), label);
        assert.doesNotMatch(code, /<About[^>]*meridian=/);
        assert.doesNotMatch(code, /gallery\.css|m-gallery|\.\.\/|__MERIDIAN_VERSION__/);
        const file = name + mode + ".tsx";
        if (width === 1440) sources.set(file, code);
        else assert.equal(code, sources.get(file), file + " differs by viewport or theme");
        const overflow = await usage.evaluate(el => {
          const root = el.closest("main");
          return [el, root, document.documentElement].map(node => Math.max(0, node.scrollWidth - node.clientWidth - 1));
        });
        assert.deepEqual(overflow, [0, 0, 0], width + " " + label + " " + mode);
        if (label === "Button") {
          await button(usage, "Copy TSX").press("Enter");
          await usage.getByText("Copied", { exact: true }).waitFor();
          assert.equal(await page.evaluate(() => window.copied), code);
        }
      }
      if (label === "Sidebar and toolbar") {
        const pins = usage.getByRole("group", { name: "Pinned", exact: true });
        assert.equal(await button(pins, "Edit pins").count(), 0);
        await button(pins, "Reorder Bay").press("Space");
        await page.keyboard.press("Home");
        await page.keyboard.press("Space");
        const first = pins.locator("[data-pin]").first();
        assert.match(await first.innerText(), /^Bay/);
        await first.click();
        await usage.getByText("Bay record", {exact: true}).waitFor();
        assert.equal(await first.getAttribute("aria-current"),"location");
        assert.equal(await usage.locator('[aria-current="page"]').innerText(),"Sites");
      }
      if (label === "Tooltip and popover") {
        await button(usage, "How totals work").click();
        const selector = page.getByRole("combobox", { name: "Log period" });
        await selector.click();
        await page.getByRole("option", { name: "April" }).click();
        await page.getByText("Only verified logs from April count.", {exact:true}).waitFor();
        await selector.press("Escape");
        await selector.waitFor({state:"hidden"});
      }
      if (label === "Table") {
        await action.click();
        await page.getByRole("heading", { name: "Bookings", level: 1, exact: true }).waitFor();
        await button(page, "Back to Information").click();
        await usage.waitFor();
        assert.equal(await button(usage, "Recommended").getAttribute("aria-pressed"), "true");
      }
      if (label === "Button") {
        await button(usage, "Submit return").press("Space");
        assert(await button(usage, "Submitted").isDisabled());
        await button(usage, "Reset example").press("Enter");
        await button(usage, "Submit").waitFor();
        await button(usage, "Read source").click();
        await page.keyboard.press("Shift+m");
        await button(usage, "Copy TSX").waitFor({ state: "detached" });
        assert.equal(await usage.locator("[data-example], textarea").count(), 0);
        await page.keyboard.press("Shift+m");
        await button(usage, "Copy TSX").waitFor();
      }
      await disclosure.click();
    }
  }
  assert.equal(seen.size, 48);
  assert.deepEqual(errors, []);
  await page.close();
}

function checkPortable() {
  const root = mkdtempSync(join(realpathSync(tmpdir()), "meridian-catalogue-"));
  const run = (path, ...args) => execFileSync(process.execPath, [path, ...args], { cwd: root, stdio: "inherit" });
  try {
    const lib = join(root, "meridian");
    mkdirSync(lib);
    execFileSync("tar", ["-xzf", "dist/Meridian-Source-" + version + ".tar.gz", "-C", lib]);
    run("meridian/tools/start.mjs");
    const pkg = JSON.parse(readFileSync(join(root, "package.json")));
    const manifest = JSON.parse(readFileSync(join(lib, "manifest.json")));
    const modules = join(root, "node_modules");
    mkdirSync(join(modules, "@meridian"), { recursive: true });
    cpSync(lib, join(modules, "@meridian/design-system"), { recursive: true });
    for (const name of new Set([...Object.keys(pkg.devDependencies), ...Object.keys(manifest.versions)])) {
      if (name.startsWith("@")) mkdirSync(join(modules, name.split("/")[0]), { recursive: true });
      symlinkSync(resolve("node_modules", name), join(modules, name), "dir");
    }
    assert.equal(sources.size, 96);
    for (const [name, code] of sources) writeFileSync(join(root, "src", name), code);
    const guide = readFileSync(join(lib, "PORTABLE.md"), "utf8");
    const example = guide.match(/`{3}tsx\n([\s\S]*?)\n`{3}/);
    assert.ok(example, "Keep the one-page starter in the portable guide executable");
    writeFileSync(join(root, "src/main.tsx"), example[1]);
    run("meridian/tools/consumer-check.mjs");
    run("node_modules/typescript/bin/tsc");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const browser = await openBrowser();
try {
  for (const width of [1440, 320]) await checkStudio(browser, width);
} finally {
  await browser.close();
}
checkPortable();
console.log("All 48 catalogue entries render two public examples and all 96 delivered modules pass portable checks.");
