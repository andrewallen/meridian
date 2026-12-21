import {
  realpathSync,
  readFileSync,
  writeFileSync,
  mkdtempSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { build } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { openBrowser } from "./browser.mjs";
const size = readFileSync("dist/Meridian-Studio.html").length;
assert.ok(size < 2 * 1024 * 1024);
assert.deepEqual(
  readFileSync("dist/index.html"),
  readFileSync("dist/Meridian-Studio.html"),
);
for (const line of readFileSync("dist/SHA256SUMS", "utf8").trim().split("\n")) {
  const [hash, file] = line.split("  ");
  assert.equal(
    createHash("sha256")
      .update(readFileSync(join("dist", file)))
      .digest("hex"),
    hash,
  );
}
const root = mkdtempSync(join(realpathSync(tmpdir()), "meridian-check-"));
const version = JSON.parse(
  readFileSync("packages/design-system/package.json"),
).version;
execFileSync("tar", [
  "-xzf",
  "dist/Meridian-Source-" + version + ".tar.gz",
  "-C",
  root,
]);
const manifest = JSON.parse(readFileSync(join(root, "manifest.json")));
assert.equal(manifest.version, version);
for (const [pkg, expected] of Object.entries(manifest.versions)) {
  assert.equal(
    JSON.parse(readFileSync(resolve("node_modules", pkg, "package.json")))
      .version,
    expected,
  );
}
for (const [file, hash] of Object.entries(manifest.files))
  assert.equal(
    createHash("sha256")
      .update(readFileSync(join(root, file)))
      .digest("hex"),
    hash,
  );
symlinkSync(resolve("node_modules"), join(root, "node_modules"), "dir");
writeFileSync(
  join(root, "index.html"),
  '<meta charset="utf-8"><div id="app"></div><script type="module" src="/app.tsx"></script>',
);
writeFileSync(
  join(root, "app.tsx"),
  `import React from 'react'
import {createRoot} from 'react-dom/client'
import {About,PageHeader,MetricBand,ComparisonChart,DataTable,Feedback,Panel,Status,Trend,ProtectedField,Modal,Register,initialFilter} from './src'
import './src/theme.css'
import './src/base.css'
import './src/data.css'
import './src/compact.css'
import './src/workspace.css'
function Temporary(){
 const [value,change]=React.useState("FIRST_FIXTURE")
 React.useEffect(()=>{
   const swap=()=>change("SECOND_FIXTURE")
   window.addEventListener("swap",swap)
   return ()=>window.removeEventListener("swap",swap)
 },[])
 return <div id="temp"><ProtectedField value={value} treatment="temporary"/></div>
}
function Records(){
 const [filter,setFilter]=React.useState(initialFilter)
 const [active,open]=React.useState('')
 const rows=['North','South','West'].map(name=>({name,id:name,group:name==='West'?'B':'A',state:'Ready',tone:'ok' as const,detail:'Sample'}))
 return <div className="m-compact">
 <Register tableLabel="Service areas" rows={rows} filter={filter} setFilter={setFilter} labels={['Name','Area','State','Note']} open={r=>open(r.name)}
 controls={{batchSize:2,reset:initialFilter,states:[{value:'All',label:'Any'}],groups:[{value:'',label:'All areas'},{value:'A',label:'Area A'}],matches:()=>true}}/>
 {active && <Modal title={active} close={()=>open('')} side initialWidth={480} tools={<span>Sample tools</span>}>Sample details</Modal>}
 </div>
}
createRoot(document.getElementById('app')!).render(<div className="frame" style={{'--accent':'#364db5'} as React.CSSProperties}><Panel title="Independent sample"><Status tone="ok">Ready</Status><Trend tableLabel="Distances" range={4} period={()=>{}} fixed series={{values:[-4,0,null,6],labels:['A','B','C','D'],base:0,period:'Sample',unit:'periods',format:v=>v+' km'}}/><ProtectedField value="CONCEALED_FIXTURE"/></Panel><Records/><Temporary/>
<PageHeader title="Test observations" description="Test data" />
<MetricBand items={[{label:"Complete",value:0,quality:"verified"},{label:"Estimate",value:3,quality:"provisional"},{label:"Pending",value:null}]}/>
<Feedback kind="loading">Checking readings</Feedback>
<DataTable label="Readings" rows={[{id:"A",v:10},{id:"B",v:null},{id:"C",v:2}]} rowKey={r=>r.id} columns={[{label:"Site",value:r=>r.id},{label:"Count",numeric:true,value:r=>r.v}]} />
<ComparisonChart data={[{label:"Jan",a:-8,b:0},{label:"Feb",a:null,b:3}]} aLabel="Actual" bLabel="Plan" formatVal={String}/>
<ComparisonChart concealed data={[{label:"Jan",a:49876,b:29876}]} aLabel="Private" bLabel="Estimate" formatVal={()=>{throw Error("Concealed value formatted")}}/>
<About version="1.0.0" meridian="0.0.0" environment="Sample" project={{heading:"Sample project",links:[{label:"Sample guide",href:"https://example.org/guide"},{label:"Script address",href:"javascript:alert(1)"},{label:"Plain address",href:"http://example.org/plain"},{label:"Relative address",href:"/guide"}]}}>All samples are invented.</About>
</div>)`,
);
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
  /Juniper Mutual|Mica Collective|Meridian Design Studio/,
);
const b = await openBrowser();
try {
  const p = await b.newPage({ offline: true });
  p.setDefaultTimeout(3000);
  await p.goto(pathToFileURL(file).href);
  const focused = (loc) => loc.evaluate((el) => el === document.activeElement);
  const table = (name) => p.getByRole("table", { name, exact: true });
  assert.ok(await table("Service areas").isVisible());
  const rows = p.locator(".register tbody tr");
  assert.equal(await rows.count(), 2);
  await p.getByText(/Show more/).click();
  assert.equal(await rows.count(), 3);
  await p.getByLabel("Area", { exact: true }).selectOption("A");
  assert.equal(await rows.count(), 2);
  const first = p.getByRole("button", { name: "North" });
  await first.press("Enter");
  await p.getByText("Sample tools").waitFor();
  assert.equal(await p.getByLabel("Inspector width").inputValue(), "480");
  const close = p.getByRole("button", { name: "Close", exact: true });
  assert.ok(await focused(close));
  await p.keyboard.press("Tab");
  assert.ok(await focused(p.getByLabel("Inspector width")));
  await p.keyboard.press("Shift+Tab");
  assert.ok(await focused(close));
  await p.keyboard.press("Escape");
  await p.locator("dialog").waitFor({ state: "hidden" });
  assert.ok(await first.evaluate((el) => el === document.activeElement));
  await p.getByRole("button", { name: "View data" }).click();
  assert.deepEqual(
    await table("Distances").locator("tbody td:nth-child(2)").allInnerTexts(),
    ["-4 km", "0 km", "Missing", "6 km"],
  );
  assert.deepEqual(await p.locator(".hc-val").allInnerTexts(), [
    "0",
    "3",
    "Unavailable",
  ]);
  assert.match(await p.locator(".m-metrics").innerText(), /Verified/);
  assert.match(await p.locator(".m-metrics").innerText(), /Provisional/);
  const count = table("Readings").getByRole("button", { name: "Count" });
  const numbers = table("Readings").locator("tbody td:last-child");
  await count.press("Enter");
  assert.deepEqual(await numbers.allInnerTexts(), ["2", "10", "—"]);
  await count.press("Space");
  assert.deepEqual(await numbers.allInnerTexts(), ["10", "2", "—"]);
  const filter = p.getByLabel("Filter Readings");
  await filter.fill("none");
  await p.getByText(/No records match your filters/).waitFor();
  await p.getByRole("button", { name: "Clear filters" }).click();
  assert.equal(await filter.inputValue(), "");
  assert.deepEqual(await numbers.allInnerTexts(), ["10", "2", "—"]);
  await filter.fill("c");
  assert.deepEqual(await numbers.allInnerTexts(), ["2"]);
  const slider = p.getByRole("slider", { name: "Actual and Plan period" });
  assert.match(
    await slider.getAttribute("aria-valuetext"),
    /Actual -8 · Plan 0/,
  );
  await slider.press("End");
  assert.match(
    await slider.getAttribute("aria-valuetext"),
    /Actual — · Plan 3/,
  );
  await p.locator(".m-comparison summary").first().click();
  assert.deepEqual(
    await table("Actual and Plan").locator("td").allInnerTexts(),
    ["-8", "0", "—", "3"],
  );
  await p.getByText("Missing · Feb Actual",{exact:true}).waitFor();
  const masked = p.locator(".m-comparison").last();
  assert.equal(await masked.locator("svg, input").count(), 0);
  assert.doesNotMatch(await masked.innerHTML(), /49876|29876/);
  const temp = p.locator("#temp");
  await temp.getByRole("button").click();
  assert.match(await temp.innerText(), /FIRST_FIXTURE/);
  await p.evaluate(() => window.dispatchEvent(new Event("swap")));
  await temp.getByText("Show for 10s").waitFor();
  assert.doesNotMatch(await temp.innerHTML(), /FIRST_FIXTURE|SECOND_FIXTURE/);
  await temp.getByRole("button").click();
  assert.match(await temp.innerText(), /SECOND_FIXTURE/);
  await p.keyboard.press("Tab");
  assert.doesNotMatch(await temp.innerHTML(), /SECOND_FIXTURE/);
  assert.doesNotMatch(await p.locator("body").innerHTML(), /CONCEALED_FIXTURE/);
  // About links only absolute https: addresses; the rest stay plain text.
  const about = p.getByRole("region", { name: "Version information" });
  assert.deepEqual(
    await about.getByRole("link").evaluateAll((nodes) =>
      nodes.map((a) => [a.getAttribute("href"), a.target, a.rel, a.referrerPolicy]),
    ),
    [["https://example.org/guide", "_blank", "noopener noreferrer", "no-referrer"]],
  );
  for (const label of ["Script address", "Plain address", "Relative address"])
    await about.getByText(label, { exact: true }).waitFor();
  assert.doesNotMatch(await about.innerHTML(), /javascript:|http:\/\/(?!www\.w3\.org\/)|href="\/guide"/);
  console.log(
    "Independent consumer passed with verified snapshot and local dependencies",
  );
} finally {
  await b.close();
}
