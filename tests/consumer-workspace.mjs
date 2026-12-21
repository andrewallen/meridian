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
import {TargetBar, ScatterPlot, WaterfallChart, SankeyDiagram, Matrix} from "./src/core";
if (![TargetBar, ScatterPlot, WaterfallChart, SankeyDiagram, Matrix].every(Boolean))
  throw new Error("Missing chart export in the portable catalogue");
import {House, MapPin, Orbit} from "lucide-react";
import {
  ApplicationFrame, ApplicationBar, useAppearance, Shell, WorkspaceSidebar,
  WorkspaceSidebarFooter, WorkspaceToolbar, WorkspaceMain, WorkspaceGrid,
  PageHeader, DetailPanel, KeyValueList, Facts, EntityLink, Register, initialFilter,
  Trend, AnalyticalTable, Modal, InspectorBody, SourceReference,
} from "./src";
${process.argv.includes("--legacy-css") ? `import "./src/workspace-base.css";
import "./src/theme.css";
import "./src/compact.css";
import "./src/workspace.css";
import "./src/workspace-layout.css";` : 'import "./src/meridian.css";'}

const rows = ["Hollow", "Glen"].map((name, i) => ({
  id:name, name, group:"South", state:"Ready", tone:"ok" as const,
  detail:"Recorded", count:i,
}));
function App(){
  const settings = useAppearance("standalone-survey", true);
  const [compact, collapse] = useState(innerWidth <= 820);
  const [expanded, expand] = useState(false);
  const [masked, mask] = useState(true);
  const [current, select] = useState("home");
  const [detail, inspect] = useState("");
  const [paged, page] = useState(initialFilter);
  const [filtered, filter] = useState(initialFilter);
  const register = {rows, labels:["Site","Zone","State","Note"], open:(r:{name:string})=>inspect(r.name)};
  return <ApplicationFrame ${process.argv.includes("--legacy-css") ? 'layout="workspace"' : ""} settings={settings}>
    <ApplicationBar name="Survey" icon={<Orbit/>} description="Site survey" settings={settings}
      configure={()=>inspect("Preferences")} about={()=>inspect("About")} />
    <Shell root={null} content={null} compact={compact}
      navigation={<WorkspaceSidebar label="Survey" compact={compact}
        identity={{name:"Survey"}}
        sections={[
          {items:[{id:"home",label:"Home",icon:<House/>}]},
          {title:"Perspectives",collapsible:true,defaultExpanded:true,items:[{id:"overview",label:"Overview",icon:<Orbit/>}]},
          {title:"Directory",items:[{id:"sites",label:"Sites",icon:<MapPin/>}]}
        ]}
        current={current} onNavigate={select}
        directoryToggle={{expanded,onChange:expand,afterSection:2,showLabel:"Registers",hideLabel:"Registers",disclosure:true}}
        footer={<WorkspaceSidebarFooter meta="Local survey" status={{tone:"ok",label:"Verified",onClick:()=>inspect("Checks")}}/>}/>}
      bar={<WorkspaceToolbar compact={compact} onToggle={()=>collapse(!compact)}
        breadcrumbs={[{label:"Survey",onSelect:()=>select("home")},{label:current}]}
        search={{label:"Find sites",shortcut:"Ctrl K",onClick:()=>inspect("Find sites")}}
        privacy={{masked,onClick:()=>mask(!masked)}}/>}
      overlays={detail && <Modal title={detail} close={()=>inspect("")} side>
        <InspectorBody><KeyValueList rows={[["Selection",detail]]}/>
          <SourceReference>field-notes.csv</SourceReference></InspectorBody>
      </Modal>}>
      <WorkspaceMain>
        <PageHeader title="Site survey"/>
        <WorkspaceGrid variant="equal">
          <DetailPanel title="Scope">
            <Facts rows={[["Region","South"]]}/>
            <KeyValueList rows={[["Sites",rows.length]]}/>
            <EntityLink label="Hollow" sub="View notes" onOpen={()=>inspect("Hollow")}/>
          </DetailPanel>
          <DetailPanel title="Distances">
            <Trend tableLabel="Site distances" fixed range={4} period={()=>{}}
              series={{labels:["Jan","Feb","Mar","Apr"],values:[-3,0,null,4],base:0,
                period:"2026",unit:"months",format:n=>n+" km"}}/>
          </DetailPanel>
        </WorkspaceGrid>
        <DetailPanel title="Sites">
          <Register {...register} tableLabel="Survey sites" filter={paged} setFilter={page}/>
        </DetailPanel>
        <DetailPanel title="Reviews">
          <Register {...register} tableLabel="Review sites" filter={filtered} setFilter={filter}
            controls={{batchSize:1,reset:initialFilter,states:[{value:"All",label:"Any"}],
            groups:[{value:"",label:"All zones"}],matches:()=>true}}/>
        </DetailPanel>
        <DetailPanel title="Counts">
          <AnalyticalTable label="Survey counts" storageKey="survey.columns.v1" rows={rows}
            rowKey={r=>r.id} columns={[{label:"Site",value:r=>r.name},
            {label:"Count",value:r=>r.count,numeric:true,sum:true}]}/>
        </DetailPanel>
      </WorkspaceMain>
    </Shell>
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
  const frame = loc(`.frame.m-workspace.m-compact[data-dark="${dark}"]`);
  await frame.locator(".m-titlebar > .lucide-orbit").waitFor();
  assert.equal(
    await frame.evaluate((el) =>
      getComputedStyle(el).getPropertyValue("--accent").trim(),
    ),
    dark ? "#65c9c5" : "#0f6b70",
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
  await loc(".plot .m-engine > svg").waitFor();
  assert.equal(await loc(".overview .trend").count(), 0);
  await layout(
    "html, .frame, main, .main-area, .panel, .m-facts, .m-key-values, .register, .trend, .m-analysis",
  );
  await layout(
    ".bar, .m-tools, .entry, .m-facts > div, .kv-row, .filters, .register-tools, .months",
    { display: "flex" },
  );
  await layout(".bar .m-breadcrumb, .cmd-trigger, .privacy-btn");
  await layout(".grid-2", { display: "grid" });
  await layout(".plot", { position: "relative" });
  await layout(".plot .m-engine > svg");
  for (const name of ["Survey sites", "Review sites", "Survey counts"])
    assert(await page.getByRole("table", { name, exact: true }).isVisible());
  await audit();

  const toggle = button("Toggle navigation");
  const nav = loc(".sidebar");
  if (width === 320) {
    assert(await nav.isHidden());
    await toggle.click();
  }
  await layout(".sidebar, .sidebar-foot, .build-status");
  await nav.locator("div.m-sidebar-identity:first-child .mark ellipse").waitFor();
  assert.equal(await nav.locator(".m-sidebar-identity-text").innerText(), "Survey");
  const perspectives = button("Perspectives");
  assert.equal(await perspectives.getAttribute("aria-expanded"), "true");
  await button("Overview").waitFor();
  await perspectives.click();
  assert.equal(await perspectives.getAttribute("aria-expanded"), "false");
  assert.equal(await button("Overview").count(), 0);
  await perspectives.click();
  assert.equal(await perspectives.getAttribute("aria-expanded"), "true");
  await button("Overview").waitFor();
  const registers = button("Registers");
  assert.equal(await registers.getAttribute("aria-expanded"), "false");
  await registers.click();
  assert.equal(await registers.getAttribute("aria-expanded"), "true");
  await button("Sites").waitFor();
  if (width === 1280) {
    await toggle.click();
    await layout(".slim .sidebar[data-compact=true], .m-directory-toggle");
    assert.equal((await loc("aside").boundingBox()).width, 58);
    assert(await loc(".sidebar-foot").isHidden());
  }
  await audit();
  await registers.press("Enter");
  assert.equal(await button("Sites").count(), 0);
  assert.equal(await registers.getAttribute("aria-expanded"), "false");
  await layout("html, .bar, main");
  if (width === 320) await toggle.press("Enter");
  const link = loc(".entry");
  await link.press("Enter");
  await page.getByRole("dialog", { name: "Hollow" }).waitFor();
  await layout("html, dialog");
  await layout(".drawer-body", { overflowY: "auto" });
  await layout(".source-box", { borderTopStyle: "solid" });
  assert.equal(await loc(".source-box").innerText(), "field-notes.csv");
  await audit();
  await page.keyboard.press("Escape");
  await loc("dialog").waitFor({ state: "hidden" });
  assert(await link.evaluate((el) => el === document.activeElement));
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
      "Independent Workspace consumer passed offline in both themes at 1280 and 320px with zero axe violations",
    );
  } finally {
    await browser.close();
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
