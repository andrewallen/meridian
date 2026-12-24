import assert from "node:assert/strict";
import { mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { AxeBuilder } from "@axe-core/playwright";
import { build } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { openBrowser } from "./browser.mjs";

// Exercise a tall hierarchy, independent of Studio's catalogue and CSS.
const root = mkdtempSync(join(realpathSync(tmpdir()), "meridian-navigation-"));
const app = `
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { House, Inbox, ChartLine, File, Folder } from "lucide-react";
import {
  ApplicationFrame, BrandMark, Button, RecordPreview, RecordWorkspace, WorkspacePage,
  WorkspaceSettings, useAppearance, usePrivacy
} from "@meridian/design-system";
import "@meridian/design-system/meridian.css";

function App() {
  const [environment, change] = useState("local");
  const settings = useAppearance("notebook", false, { environment, legacySidebarKey: "notebook.rail" });
  const privacy = usePrivacy({ startMasked: false });
  const [open, setOpen] = useState(false);
  const [current, onNavigate] = useState("north");
  const [idle, onIdleChange] = useState("5 minutes");
  const sections = [
    { items: [{ id:"home", label:"Overview", icon:<House/> }] },
    { title: "Operations", collapsible: true, icon:<Inbox/>, items:
      Array.from({length: 14}, (_, i) => ({ id:"site"+i, label:"Field site "+i, icon:<File/> })) },
    { title: "Analysis", collapsible: true, defaultExpanded: false, icon:<ChartLine/>, items: [
      { id:"reports", label:"Saved reports", icon:<Folder/>, children: [
        { id:"north", label:"North region review", aliases:"uplands" },
        { id:"late", label:"Late submissions", count:0 },
        ...(!privacy.masked ? [{ id:"private", label:"Restricted site" }] : []),
      ]},
      { id:"trend", label:"Trends", icon:<ChartLine/> }
    ]},
  ];
  return <ApplicationFrame settings={settings}>
    <RecordWorkspace name="Notebook" mark={<BrandMark/>} preferenceKey="notebook.rail" scope={current}
      back={{ label:"Overview", onClick:() => onNavigate("home") }}
      sidebar={{ label:"Directory", current, sections, onNavigate,
        ...(location.hash === "#reject" ? {
          pinned:["north","trend","late"], onReorderPins:() => false,
        } : {pinned:["north"]}) }}
      dark={settings.dark} toggleTheme={settings.toggle} privacy={privacy.control}
      toggleSettings={() => setOpen(true)} about="Fictional field reports"
      help={{title:"Field help", whyUse:"Inspect a survey."}}>
      <WorkspacePage title={current}>
        {!privacy.masked && <RecordPreview record={{
          id:"sample", title:"Field sample", context:"Reading", value:"Filed",
          details:Array.from({length:32}, (_,i) => <p key={i}>Measurement {i}</p>),
        }} />}
        <Button onClick={() => change(environment === "local" ? "lab" : "local")}>Switch environment</Button>
        {Array.from({length:40}, (_,i) => <p key={i}>Field note {i}</p>)}
      </WorkspacePage>
      {open && <WorkspaceSettings settings={settings} close={() => setOpen(false)}
        idle={idle} onIdleChange={onIdleChange}><p>Fictional reports</p></WorkspaceSettings>}
    </RecordWorkspace>
  </ApplicationFrame>;
}
createRoot(document.getElementById("root")).render(<App/>);
`;

const browser = await openBrowser();
try {
  symlinkSync(resolve("node_modules"), join(root, "node_modules"), "dir");
  writeFileSync(join(root, "index.html"), '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Notebook</title></head><body><div id="root"></div><script type="module" src="/app.tsx"></script></body></html>');
  writeFileSync(join(root, "app.tsx"), app);
  await build({ root, configFile: false, logLevel: "error", plugins: [viteSingleFile()] });
  const url = pathToFileURL(join(root, "dist/index.html")).href;
  const errors = [];
  const context = await browser.newContext({
    offline: true, viewport: { width: 1366, height: 768 }, reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.on("pageerror", e => errors.push(e.message));
  async function audit(selector) {
    const { violations } = await new AxeBuilder({ page }).include(selector).analyze();
    assert.deepEqual(violations.map(v => [v.id, v.nodes.map(n => n.target)]), [], selector);
  }
  page.setDefaultTimeout(4000);
  const button = (name, scope = page) => scope.getByRole("button", { name, exact: true });
  const resize = width => page.setViewportSize({ width, height: 768 });
  const active = selector => page.waitForFunction(selector => document.activeElement.matches(selector), selector);
  const key = "meridian:v4:local:notebook";
  const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
  await page.goto(url);
  await button("Collapse sidebar").waitFor();
  const route = page.locator('.sidebar .nav-btn[aria-current=page]:not([data-pin])');
  await route.waitFor();
  const main = page.locator("main");
  const nav = page.locator(".m-nav-scroll");
  const rail = page.locator(".m-workspace-left");
  const dialog = page.getByRole("dialog");
  const press = key => page.keyboard.press(key);
  assert.equal((await rail.boundingBox()).width, 240);
  await audit(".m-nav-dock");
  assert.equal(await route.innerText(), "North region review");
  assert.ok(await nav.evaluate(el => el.scrollTop > 0), "reveal the active child below the fold");
  const backControl = page.getByRole("button",{name:"Back to Overview",exact:true});
  assert.equal(await backControl.innerText(),"");
  assert.equal(await backControl.locator("svg").count(),1);
  assert.equal(await rail.getByRole("button",{name:"Collapse sections"}).count(),0);
  const path = page.getByRole("navigation", { name:"Workspace path" });
  assert.equal(await path.locator("[aria-current]").count(), 1);
  await main.evaluate(el => { el.scrollTop = 200; });
  await button("Saved reports", path).click();
  await active("main");
  assert.equal(await main.evaluate(el => el.scrollTop), 0);
  await page.locator("[data-pin]").click();
  await active("main");
  assert.equal(await main.evaluate(el => el.scrollTop), 200);
  await route.click();
  await active("main");
  assert.equal(await main.evaluate(el => el.scrollTop), 0);

  await button("Collapse sidebar").focus();
  await press("Control+Backslash");
  await active('[aria-label="Expand sidebar"]');
  assert.equal((await rail.boundingBox()).width, 60);
  assert.equal((await saved()).sidebar, "Collapsed");
  await button("Analysis").click();
  await dialog.waitFor();
  await audit(".m-rail-flyout");
  assert.equal(await route.innerText(), "North region review");
  await press("Escape");
  await active('[aria-label="Analysis"]');
  await button("Analysis").click();
  await button("Late submissions 0", dialog).click();
  await active("main");
  assert.equal(await main.locator("h1").innerText(), "late");
  await button("Pinned").click();
  await button("North region review", dialog).click();
  await active("main");
  assert.equal(await main.locator("h1").innerText(), "north");
  await press("Control+k");
  const input = page.getByRole("combobox", { name: "Search" });
  await active(".cmd-input");
  await input.fill("uplands");
  assert.equal(await page.getByRole("option").filter({ hasText:"North region review" }).count(), 1);
  await press("Enter");
  await press("Control+k");
  await active(".cmd-input");
  assert.match(await page.getByRole("option").first().innerText(), /Recent/);
  await input.fill("restricted site");
  assert.match(await page.getByRole("option").first().innerText(), /Restricted site/);
  await press("Escape");
  await press("Shift+m");
  await press("Control+k");
  await active(".cmd-input");
  assert.doesNotMatch(await dialog.innerText(), /Restricted site|Recent/);
  await press("Escape");
  await button("Expand sidebar").click();
  await button("Help").click();
  await active('.m-workspace-inspector [aria-label="Close"]');
  await button("Resize inspector").click();
  const slider = page.getByRole("slider");
  await slider.focus();
  await press("ArrowRight");
  assert.equal(await slider.getAttribute("aria-valuenow"), "370");
  await press("Escape");
  await active('[aria-label="Resize inspector"]');
  await resize(1060);
  await button("Open navigation").waitFor();
  assert.equal((await rail.boundingBox()).width, 60);
  assert.equal((await saved()).sidebar, "Expanded");
  await resize(800);
  await page.getByRole("dialog", { name: "Field help" }).waitFor();
  await resize(1366);
  await active('.m-workspace-inspector [aria-label="Close"]');
  assert.equal((await rail.boundingBox()).width, 240);
  await press("Escape");
  await active('[aria-label="Help"]');
  // Help borrows the panel. Returning restores only a still-permitted record.
  await press("Shift+m");
  await button("Field sample").click();
  await button("Open in inspector").click();
  const body = page.locator(".m-inspector-body");
  await body.getByText("Measurement 4", { exact:true }).waitFor();
  await body.evaluate(el => { el.scrollTop = 120; });
  await button("Help").click();
  assert.doesNotMatch(await body.innerText(), /Measurement/);
  await button("Close", page.locator(".m-inspector-heading")).click();
  await body.getByText("Measurement 4", { exact:true }).waitFor();
  assert.equal(await body.evaluate(el => el.scrollTop), 120);
  await active('[aria-label="Help"]');
  await button("Help").click();
  await press("Shift+m");
  await button("Close", page.locator(".m-inspector-heading")).click();
  assert.equal(await page.locator(".m-workspace-inspector").getAttribute("data-open"), "false");
  assert.doesNotMatch(await page.locator("body").innerText(), /Measurement/);
  await button("Dark mode").click();
  await resize(320);
  await button("Open navigation").click();
  await dialog.waitFor();
  await audit(".m-navigation-drawer dialog");
  await press("Escape");
  await active('[aria-label="Open navigation"]');
  await button("Open navigation").click();
  await button("North region review", dialog).last().click();
  await active("main");
  assert.equal((await saved()).sidebar, "Expanded");
  await button("Open navigation").click();
  await button("Settings", dialog).click();
  await audit(".m-preferences");
  await button("Done").click();
  await active('[aria-label="Open navigation"]');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  await resize(1366);
  await button("Switch environment").click();
  await button("Dark mode").waitFor();
  await button("Switch environment").click();
  await button("Light mode").waitFor();

  // Leave 3.x keys intact. A deliberate compact setting wins over a dormant
  // appearance choice. Hidden fields and session privacy survive a personal reset.
  await page.evaluate(key => {
    localStorage.removeItem(key);
    localStorage.setItem("notebook", JSON.stringify({ sidebar:"Expanded", theme:"Dark", base:"Zinc", palette:"invalid" }));
    localStorage.setItem("notebook.rail", "compact");
  }, key);
  await page.reload();
  await button("Expand sidebar").waitFor();
  assert.equal((await saved()).palette, "Indigo");
  await button("Settings").click();
  await button("Keyboard shortcuts", dialog).click();
  assert.match(await dialog.innerText(), /Shift\+M/);
  await button("Workspace", dialog).click();
  await active('.m-settings-body h2');
  await button("Restore defaults").click();
  assert.ok(await button("Restore defaults").isDisabled());
  assert.ok(await button("Reset idle time").isEnabled());
  await button("Done").click();
  await active('[aria-label="Settings"]');
  assert.equal((await saved()).base, "Zinc");
  assert.equal((await saved()).theme, "System");
  await page.reload();
  await button("Collapse sidebar").waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem("notebook.rail")), "compact");
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("notebook")).theme), "Dark");
  await page.evaluate(key => localStorage.setItem(key, "{"), key);
  await page.reload();
  await button("Collapse sidebar").waitFor();
  assert.equal((await saved()).base, "Slate");
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new Error("disabled"); } });
  });
  await page.reload();
  await button("Collapse sidebar").click();
  await button("Expand sidebar").waitFor();
  await button("Settings").click();
  await dialog.getByText(/Storage is unavailable/).waitFor();
  const reject = await context.newPage();
  reject.setDefaultTimeout(4500);
  reject.on("pageerror", error=>errors.push(error.message));
  await reject.goto(url+"#reject");
  const group=reject.getByRole("group",{name:"Pinned",exact:true});
  await button("Reorder Trends",group).waitFor();
  const before=await group.locator("[data-pin]").allInnerTexts();
  assert.equal(before.length,3);
  const grip=button("Reorder Trends",group);
  await grip.press("Space");
  await reject.keyboard.press("Home");
  await reject.keyboard.press("Space");
  await group.getByText("Order not saved. Try again.",{exact:true}).waitFor();
  assert.deepEqual(await group.locator("[data-pin]").allInnerTexts(),before);
  assert.equal(await button("Edit pins",group).count(),0);
  await grip.press("Space");
  await reject.keyboard.press("ArrowUp");
  await reject.keyboard.press("Escape");
  assert.deepEqual(await group.locator("[data-pin]").allInnerTexts(),before);
  assert.equal(await button("Undo pin order",group).count(),0);
  await reject.close();
  assert.deepEqual(errors, []);
  console.log("Workspace navigation, focus, privacy and scoped preference migration passed.");
} finally {
  await browser.close();
  rmSync(root, { recursive: true, force: true });
}
