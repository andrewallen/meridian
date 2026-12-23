import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { AxeBuilder } from "@axe-core/playwright";
import { openBrowser } from "./browser.mjs";
import { build } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const root = mkdtempSync(join(realpathSync(tmpdir()), "meridian-workspace-"));
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const design = json("packages/design-system/package.json");
const app = `
import React, {useState} from "react";
import {createRoot} from "react-dom/client";
import {House, MapPin} from "lucide-react";
import {
  About, ApplicationFrame, BrandMark, Button, DataTable, KeyValueList, MetricBand,
  Panel, RecordPreview, RecordWorkspace, Trend, WorkspaceGrid, notify, useAppearance,
  TargetBar, ScatterPlot, WaterfallChart, SankeyDiagram, Matrix, EChart, analyticalInteractions, echartsCatalog, usePrivacy,
} from "./src";
import "./src/meridian.css";
if (![TargetBar, ScatterPlot, WaterfallChart, SankeyDiagram, Matrix, EChart].every(Boolean) || analyticalInteractions.length !== 5 || !echartsCatalog.length)
  throw new Error("Missing chart export in the portable catalogue");

const rows = ["Hollow", "Glen"].map((name, i) => ({id:name, name, zone:"South", count:i + 3}));
const site = {
  id:"Hollow", title:"Hollow", context:"Survey site", value:"Recorded",
  source:"field-notes.csv", details:<KeyValueList rows={[["Zone","South"],["Visits",3]]}/>,
};
function App(){
  const settings = useAppearance("standalone-survey");
  // One masked source. Charts and tables inherit it without a concealed prop.
  const privacy = usePrivacy();
  const masked = privacy.masked;
  const [current, select] = useState("home");
  return <ApplicationFrame settings={settings}>
    <RecordWorkspace scope={current}
      name="Survey" mark={<BrandMark/>} preferenceKey="standalone-survey-sidebar"
      destinations={<nav aria-label="Survey"><Button aria-pressed={true}><MapPin size={16}/>Sites</Button></nav>}
      sidebar={{label:"Survey sections", current, onNavigate:select, sections:[{items:[
        {id:"home",label:"Home",icon:<House/>},{id:"sites",label:"Sites",icon:<MapPin/>}]}]}}
      commands={[{id:"sites",label:"Site register",tag:"Survey",run:()=>select("sites")}]}
      dark={settings.dark} toggleTheme={settings.toggle}
      privacy={{...privacy.control, title:masked ? "Show figures" : "Hide figures"}}
      help={{title:"Help · Survey", whyUse:"Review the fictional site records."}}
      about={<About version="1.0.0" meridian="${design.version}" environment="Fixture">All sites are fictional.</About>}>
      <main className="m-workspace-main" tabIndex={-1}>
        <h1>Site survey</h1>
        <MetricBand items={[{label:"Sites", value:masked ? "Hidden" : "2"}, {label:"Region", value:"South"}]}/>
        <WorkspaceGrid variant="equal">
          <Panel title="Scope">
            <KeyValueList rows={[["Region","South"],["Sites",masked ? "Hidden" : rows.length]]}/>
            <RecordPreview record={site}/>
          </Panel>
          <Panel title="Distances">
            <Trend tableLabel="Site distances" fixed range={4} period={()=>{}}
              series={{labels:["Jan","Feb","Mar","Apr"],values:[-3,0,null,4],base:0,
                period:"2026",unit:"months",format:n=>n+" km"}}/>
          </Panel>
        </WorkspaceGrid>
        <Panel title="Counts">
          <DataTable label="Survey counts" rows={rows} rowKey={r=>r.id}
            columns={[{label:"Site",value:r=>r.name},{label:"Count",value:r=>r.count,numeric:true,sum:true}]}/>
          <Button emphasis="primary" onClick={()=>notify("Survey saved",{detail:"Field notes stored.",tone:"ok"})}>Save survey</Button>
        </Panel>
      </main>
    </RecordWorkspace>
  </ApplicationFrame>;
}
createRoot(document.getElementById("app")!).render(<App/>);
`;

async function bundle() {
  execFileSync("tar", [
    "-xzf",
    `dist/Meridian-Source-${design.version}.tar.gz`,
    "-C",
    root,
  ]);
  const manifest = json(join(root, "manifest.json"));
  assert.equal(manifest.version, design.version);
  assert.deepEqual(
    Object.keys(manifest.versions).sort(),
    [
      ...Object.keys(design.dependencies),
      ...Object.keys(design.peerDependencies),
      "typescript",
    ].sort(),
  );
  for (const [pkg, version] of Object.entries({
    ...manifest.versions,
    ...manifest.buildTools,
  }))
    assert.equal(
      json(resolve("node_modules", pkg, "package.json")).version,
      version,
      pkg,
    );
  assert.ok(manifest.files["src/workspace-shell.tsx"]);
  assert.ok(manifest.files["src/meridian.css"]);
  assert.ok(manifest.files["src/standard.css"]);
  assert.ok(!manifest.files["src/gallery.css"]);
  assert.doesNotMatch(readFileSync(join(root, "src/workspace.css"),"utf8"),/m-gallery-/);
  for (const [file, hash] of Object.entries(manifest.files))
    assert.equal(
      createHash("sha256")
        .update(readFileSync(join(root, file)))
        .digest("hex"),
      hash,
      file,
    );

  symlinkSync(resolve("node_modules"), join(root, "node_modules"), "dir");
  writeFileSync(
    join(root, "index.html"),
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Site survey</title></head><body><div id="app"></div><script type="module" src="/app.tsx"></script></body></html>',
  );
  writeFileSync(join(root, "app.tsx"), app);
  writeFileSync(
    join(root, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        module: "ESNext",
        moduleResolution: "Bundler",
        strict: true,
        skipLibCheck: true,
        jsx: "react-jsx",
        noEmit: true,
      },
      include: ["app.tsx", "src"],
    }),
  );
  execFileSync(resolve("node_modules/.bin/tsc"), ["--project", root], {
    stdio: "inherit",
  });
  await build({
    root,
    configFile: false,
    logLevel: "error",
    plugins: [viteSingleFile()],
  });
  const file = join(root, "dist/index.html");
  // The shared About carries no owner repository into a consumer's build.
  // The chart engine's own error messages do name its public repository.
  assert.doesNotMatch(readFileSync(file, "utf8"), /github\.com\/(?!apache\/echarts|ecomfe\/)/);
  assert.doesNotMatch(
    readFileSync(file, "utf8"),
    /Juniper Mutual|Mica Collective|Meridian Design Studio|Moonlight Pier|Lantern Bay|Rowan Quay|Civic Rail|Birch|Copper|Quartz|\bReed\b|Fictional review|EX-0[1-4]|<script[^>]+src=/,
  );
  return pathToFileURL(file).href;
}

async function check(page, url, width, dark) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.url() !== url) errors.push(r.url());
  });
  page.setDefaultTimeout(5000);
  await page.goto(url);
  const loc = (selector) => page.locator(selector);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const dialog = (name) => page.getByRole("dialog", { name, exact: true });
  // The documented starting point: default Workspace layout and one stylesheet.
  const frame = loc(`.frame.m-workspace.m-compact[data-dark="${dark}"]`);
  await frame.locator(".m-workspace-navigation main.m-workspace-main").waitFor();
  assert.equal(
    await frame.evaluate((el) =>
      getComputedStyle(el).getPropertyValue("--accent").trim(),
    ),
    dark ? "#91aaff" : "#3654b5",
  );
  async function layout(selectors, styles = {}) {
    for (const selector of selectors.split(", ")) {
      const result = await loc(selector).evaluateAll(
        (els, expected) =>
          els.map((el) => {
            const { width, height } = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return {
              visible: width > 0 && height > 0,
              overflow: Math.max(el.scrollWidth - el.clientWidth, 0),
              styles: Object.fromEntries(
                Object.keys(expected).map((k) => [k, style[k]]),
              ),
            };
          }),
        styles,
      );
      assert.ok(result.length, selector);
      for (const item of result)
        assert.deepEqual(
          item,
          { visible: true, overflow: 0, styles },
          selector,
        );
    }
  }
  async function audit() {
    const { violations } = await new AxeBuilder({ page }).analyze();
    assert.deepEqual(
      violations.map((v) => [
        v.id,
        v.nodes.map((n) => [n.target, n.failureSummary]),
      ]),
      [],
      `${width}px dark=${dark}`,
    );
  }

  // Figures start concealed and never reach the page until the reader asks.
  const main = loc("main.m-workspace-main");
  assert.equal(await main.getByText("Hidden", { exact: true }).count(), 2);
  assert.doesNotMatch(await main.innerText(), /\b4 km\b/);
  // The chart and the table receive the masked state from the workspace alone.
  await main.getByText("Trend hidden while masking is on.", { exact: true }).waitFor();
  assert.equal(await main.locator(".plot, table").count(), 0);
  assert.doesNotMatch(await main.innerHTML(), /km|Glen/);
  await audit();
  await button("Show figures").click();
  await button("Hide figures").waitFor();
  await loc(".plot .m-engine > [aria-hidden] svg").waitFor();
  await page.getByRole("table", { name: "Survey counts", exact: true }).waitFor();
  assert.equal(await main.getByText("Hidden", { exact: true }).count(), 0);
  await layout(
    "html, .frame, main.m-workspace-main, .m-metrics, .m-panel, .m-key-values, .trend, div.m-table",
  );
  await layout(".grid-2", { display: "grid" });
  await layout(".plot", { position: "relative" });
  await layout(".plot .m-engine > [aria-hidden] svg");
  await audit();

  // Flat destinations go straight to the page. Pinned opens a labelled group.
  const rail = loc(".m-workspace-left");
  if (width === 1280) {
    assert.equal(await rail.getAttribute("data-open"), "true");
    await button("Collapse sidebar").click();
    assert.equal(await rail.getAttribute("data-open"), "false");
    assert.equal((await rail.boundingBox()).width, 60);
    assert.equal(await rail.evaluate(el => el.inert), false);
    // The page marker updates before focus moves to the reading surface.
    // Verify both before focusing the next shortcut and pressing Enter.
    const pageFocused = () => page.waitForFunction(() =>
      document.activeElement?.matches("main.m-workspace-main"),
    );
    const sites = rail.getByRole("button", { name: "Sites", exact: true });
    await sites.press("Enter");
    await rail.locator('[aria-label="Sites"][aria-current="page"]').waitFor();
    await pageFocused();
    assert.equal(await page.getByRole("dialog").count(), 0);
    await rail.getByRole("button", { name: "Home", exact: true }).press("Enter");
    await rail.locator('[aria-label="Home"][aria-current="page"]').waitFor();
    await pageFocused();
    const pinned = rail.getByRole("button", { name: "Pinned", exact: true });
    await pinned.press("Enter");
    await dialog("Pinned").getByRole("button", { name: "Sites", exact: true }).waitFor();
    await audit();
    await page.keyboard.press("Escape");
    await page.waitForFunction(el => el === document.activeElement, await pinned.elementHandle());
    await button("Expand sidebar").click();
    assert.equal(await rail.getAttribute("data-open"), "true");
  } else {
    assert.equal(await rail.count(), 0);
    await button("Open navigation").click();
    const drawer = dialog("Survey");
    await drawer.getByRole("button", { name: "Sites", exact: true }).last().waitFor();
    await audit();
    await page.keyboard.press("Escape");
    await drawer.waitFor({ state: "hidden" });
  }

  // Search runs an authorised command and moves the selection.
  await page.keyboard.press("Control+k");
  const search = page.getByRole("combobox");
  await search.fill("register");
  await page.getByRole("option", { name: /Site register/ }).waitFor();
  await audit();
  await page.keyboard.press("Enter");
  await search.waitFor({ state: "hidden" });
  if (width === 1280)
    assert.equal(
      await rail.locator('[aria-current="page"]').innerText(),
      "Sites",
    );

  // A record opens beside its trigger and focus returns on dismissal.
  const record = main.getByRole("button", { name: "Hollow", exact: true });
  await record.click();
  if (width === 1280) await button("View details").click();
  const detail = dialog("Hollow");
  await detail.waitFor();
  assert.match(await detail.innerText(), /field-notes\.csv/);
  await layout("html, dialog[open]");
  await audit();
  await page.keyboard.press("Escape");
  await detail.waitFor({ state: "hidden" });
  assert(await record.evaluate((el) => el === document.activeElement));

  await button("Save survey").click();
  const saved = page.getByRole("region", { name: "Notifications" }).getByRole("dialog");
  await saved.getByText("Field notes stored.").waitFor();
  assert.deepEqual(
    await saved.evaluate((el) => [Boolean(el.closest(".frame")), getComputedStyle(el).backgroundColor !== "rgba(0, 0, 0, 0)"]),
    [true, true],
  );
  await layout("html");
  await audit();
  await saved.hover();
  await button("Close toast").click();
  await saved.waitFor({ state: "detached" });

  if (width !== 1280) await button("Open navigation").click();
  await button("About Survey").click();
  const about = dialog("About Survey");
  await about.waitFor();
  assert.match(await about.innerText(), /Application version\s+1\.0\.0/);
  assert.match(await about.innerText(), new RegExp(design.version.replaceAll(".", "\\.")));
  // Without a project prop About names no repository and links nowhere.
  assert.equal(await about.locator(".m-project, a").count(), 0);
  assert.doesNotMatch(await about.innerHTML(), /github\.com|https?:\/\/(?!www\.w3\.org\/)/);
  await audit();
  await page.keyboard.press("Escape");
  await about.waitFor({ state: "hidden" });
  assert.deepEqual(errors, []);
}

try {
  const url = await bundle();
  const browser = await openBrowser();
  try {
    for (const width of [1280, 320])
      for (const dark of [false, true]) {
        const context = await browser.newContext({
          offline: true,
          reducedMotion: "reduce",
          viewport: { width, height: 800 },
          colorScheme: dark ? "dark" : "light",
        });
        await check(await context.newPage(), url, width, dark);
        await context.close();
      }
    console.log(
      "Independent core WorkspaceNavigation consumer passed offline in both themes at 1280 and 320px with zero axe violations",
    );
  } finally {
    await browser.close();
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
