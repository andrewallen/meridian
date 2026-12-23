import assert from "node:assert/strict";
import { build } from "esbuild";
import { AxeBuilder } from "@axe-core/playwright";
import { openBrowser } from "./browser.mjs";

// Use only the public entry points, without any gallery rules or Studio fixture.
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: "tsx",
    contents: `
      import { createRoot } from "react-dom/client";
      import { useState } from "react";
      import {
        ApplicationFrame, BrandMark, Button, DataTable, MetricBand, Panel, PrivacyScope,
        ProtectedField, RecordWorkspace, RecordPreview, Status, Trend, WorkspacePage, useAppearance
      } from "@meridian/design-system";
      import "@meridian/design-system/meridian.css";

      const rows = Array.from({length:24}, (_, i) => ({
        key: String(i), site: "Site " + (i + 1), lead: "Lead " + (i + 1),
        region: i % 2 ? "South" : "North", status: i % 3 ? "Late" : "Received",
        due: "2026-03-" + String(i + 1).padStart(2, "0"),
        count: i === 0 ? null : i - 1,
      }));
      const series = { labels: ["Jan","Feb","Mar","Apr","May"], values: [-4, 0, 6, null, 3],
        base: 1, period: "2026", unit: "months", format: n => n + " marks" };
      function App({masked=false, scope="March", recordKey="A", preview=false,
        variant, advanced=false, long=false, exclude=false, restricted=false}) {
        const settings = useAppearance("evidence");
        const [filter, setFilter] = useState(false);
        const match = filter;
        return <ApplicationFrame settings={settings}>
          <RecordWorkspace scope={scope} preferenceKey="evidence-nav" name="Notebook" mark={<BrandMark/>}
            dark={settings.dark} toggleTheme={settings.toggle} sidebar={{current:"home",label:"Menu",
            onNavigate:()=>{},sections:[{items:[{id:"home",label:"Returns"}]}]}}
            privacy={{masked,onClick:()=>{},title:"Privacy"}} help={{title:"Help"}} about="Fixture">
            <WorkspacePage title="Returns" width="wide">
              <MetricBand items={[{label:"Period",value:scope}]}/>
              <Panel title="Site register">
                <DataTable label="Returns" storageKey="columns" advanced={advanced} pageSize={10}
                  defaultSort={{id:"Due"}} rowKey={r=>r.key} filterKey={String(match)}
                  totalRows={rows.length} onFilteredKeys={keys=>window.keys=keys}
                  onClearFilters={filter ? ()=>setFilter(false) : undefined}
                  filters={<Button onClick={()=>setFilter(!filter)} aria-pressed={filter}>Late only</Button>}
                  rows={rows.filter(r=>(!match || r.status==="Late") && (!exclude || r.key!=="1"))}
                  columns={[
                    {label:"Site", priority:"identifier", value:r=>r.site,
                      format:(_,r)=><RecordPreview onSelect={el=>window.originButton=el}
                        record={{id:r.key,title:r.site,context:"March",value:r.due, summary:"Check the field report",
                          details:<p>Full record</p>,actions:<Button>Read the note</Button>}}/>},
                    {label:"Region", priority:"secondary", value:r=>long ? "BreakwaterMeasurementStation01234567890123456789" : r.region},
                    {label:"Lead", value:r=>r.lead},
                    {label:"Count", numeric:true, value:r=>r.count},
                    {label:"Status", priority:"primary", value:r=>r.status,
                      format:s=><Status tone={s==="Late"?"critical":"ok"}>{s}</Status>},
                    {label:"Due", priority:"primary", value:r=>r.due, format:v=>v.slice(-2)+" Mar"},
                  ]}/>
              </Panel>
              <PrivacyScope masked={restricted}>
                <ProtectedField value="equal-secret" treatment="temporary" recordKey={recordKey}/>
              </PrivacyScope>
              <Panel title="Monthly pattern" treatment="contained">
                <Trend fixed series={series} variant={variant} tableLabel="Marks"
                  pointPreview={preview ? (i, point)=><RecordPreview point={point}
                    record={{id:String(i), title:series.labels[i],context:"Month",
                      value:series.values[i],details:"Monthly evidence"}}/> : undefined}/>
                <Button onClick={()=>settings.change("font", settings.values.font === "System" ? "Serif" : "System")}>
                  Change typeface
                </Button>
              </Panel>
            </WorkspacePage>
          </RecordWorkspace>
        </ApplicationFrame>;
      }
      const root=createRoot(document.getElementById("app"));
      window.show=props=>root.render(<App {...props}/>);
      window.show({});
    `,
  },
  outdir: "in-memory", jsx: "automatic", bundle: true, write: false, minify: true,
});
const output = ext => bundle.outputFiles.find(f => f.path.endsWith(ext)).text;
const browser = await openBrowser();
try {
  const context = await browser.newContext({ offline:true, viewport:{width:1366,height:768}, reducedMotion:"reduce" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(3500);
  await context.route("https://register.invalid/", route => route.fulfill({
    contentType: "text/html", body: '<!doctype html><html lang="en"><title>Evidence</title><body><div id="app"></div></body></html>',
  }));
  await page.goto("https://register.invalid/");
  await page.addStyleTag({content:output(".css")});
  await page.evaluate(() => localStorage.setItem("columns", '{"visibility":{"Site":false,"Count":false}}'));
  await page.addScriptTag({content:output(".js")});
  const role = (kind,name) => page.getByRole(kind,{name,exact:true});
  const button = name => role("button",name);
  const show = props => page.evaluate(props => {
    window.show(props);
    return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  }, props);
  async function audit(registerPage, label) {
    const result = await new AxeBuilder({page: registerPage}).include("[data-register]").analyze();
    assert.deepEqual(result.violations.map(v => [v.id,v.nodes.map(n=>n.target)]), [], label);
  }
  const register = page.locator("[data-register]");
  const search = register.getByRole("searchbox");
  const inline = page.locator(".m-inline-record");
  const resize = async (width, mode) => {
    await page.setViewportSize({width,height:900});
    await page.locator('[data-register="'+mode+'"]').waitFor();
    assert(await register.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.closest("main").scrollWidth <= el.closest("main").clientWidth + 1));
  };
  await role("table","Returns").waitFor();
  assert.equal(await register.locator("tbody tr").count(),10);
  assert.equal(await register.locator("th").count(),6);
  assert.equal(await button("Columns & grouping").count(),0);
  assert.equal(await register.locator('[aria-sort="ascending"]').getAttribute("aria-label"),"Due");
  assert.equal(await page.locator(".m-sec-open, .m-sec-contained, .m-metrics-ruled").count(),3);
  assert.equal(await button("Reset table").isDisabled(),true);
  await audit(page, "Laptop register");
  await button("Next page").click();
  await register.getByText("11–20 of 24").waitFor();
  await button("Late only").click();
  await register.getByText("1–10 of 16").waitFor();
  await button("Due").click();
  await button("Next page").click();
  await button("Site 2").press("Enter");
  await button("Read the note").waitFor();
  assert.equal(await page.evaluate(() => window.originButton.textContent),"Site 2");
  await resize(720,"split");
  await inline.waitFor();
  await inline.getByText("Check the field report").waitFor();
  await audit(page, "Split register");
  assert.equal(await register.locator("th").count(),4);
  assert.match(await inline.innerText(),/Lead 2/);
  assert.match(await inline.innerText(),/\b0\b/);
  assert.equal(await register.locator('[aria-current=true]').count(),1);
  for (const width of [390,320]) {
    await resize(width,"list");
    await role("list","Returns").waitFor();
    assert.match(await register.locator('[aria-current=true]').innerText(),/02 Mar/);
    await button("Read the note").waitFor();
  }
  await audit(page, "Narrow register");
  await button("View details").press("Enter");
  await role("dialog","Site 2").getByText("Full record").waitFor();
  await resize(720,"split");
  await resize(390,"list");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.activeElement.textContent === "Site 2");
  await button("Site 2").press("Enter");
  await inline.waitFor();
  await button("Read the note").press("Escape");
  await inline.waitFor({state:"detached"});
  assert(await button("Site 2").evaluate(el => document.activeElement===el));
  await button("Show full table").click();
  await role("table","Returns").waitFor();
  assert.equal(await register.locator("th").count(),6);
  assert(await register.locator(".m-scroll").evaluate(el => el.clientWidth < el.scrollWidth));
  await button("Show full table").click();
  await register.getByText("11–16 of 16").waitFor();
  await button("Reset table").click();
  await register.getByText("1–10 of 24").waitFor();
  await button("Site 1").click();
  await inline.getByText("Not recorded").waitFor({state:"attached"});
  await search.fill("Lead 2");
  await inline.waitFor({state:"detached"});
  await register.getByText("6 of 24 records").waitFor();
  await search.fill("absent");
  await button("Clear filters").click();
  await button("Site 2").click();
  await show({exclude:true});
  await inline.waitFor({state:"detached"});
  await show({});
  await resize(1366,"table");
  await button("Site 2").click();
  await button("Open in inspector").click();
  await page.locator(".m-inspector-detail").getByText("Full record").waitFor();
  await search.fill("absent");
  await page.getByText("Full record").waitFor({state:"detached"});
  assert(await search.evaluate(el => el === document.activeElement));
  await button("Clear filters").click();
  assert(await search.evaluate(el => el === document.activeElement));
  await button("Site 2").click();
  await button("Open in inspector").click();
  await page.locator(".m-inspector-detail").getByText("Full record").waitFor();
  await show({scope:"April"});
  await page.getByText("Full record").waitFor({state:"detached"});

  for (const change of [{recordKey:"B"}, {scope:"April"}, {restricted:true}, {masked:true}]) {
    await show({});
    await button("Show for 10s").click();
    await page.getByText("equal-secret").waitFor();
    await show(change);
    assert.doesNotMatch(await page.locator("body").innerHTML(),/equal-secret/);
  }
  await show({advanced:true});
  await button("Columns & grouping").waitFor();
  assert.equal(await register.locator("th").count(),5);
  await button("Site 2").waitFor();
  await show({});
  const trend = page.locator(".trend");
  const geometry = async props => {
    await show(props);
    await trend.locator(".m-engine svg path").first().waitFor({state:"attached"});
    return trend.locator(".m-engine svg path").evaluateAll(paths => paths.map(p=>p.getAttribute("d")));
  };
  const defaults = await geometry({});
  // The renderer measures text before it reaches the DOM. Inheriting the
  // right face only when painting leaves the measured label positions stale.
  const checkFont = async family => {
    await page.locator('.frame[data-font="' + family + '"]').waitFor();
    await page.waitForFunction(() => {
      const engine = document.querySelector(".trend .m-engine");
      const labels = engine?.querySelectorAll("svg text");
      return labels?.length && [...labels].every(label =>
        label.style.fontFamily === getComputedStyle(engine).fontFamily);
    });
  };
  await checkFont("System");
  await button("Change typeface").click();
  await checkFont("Serif");
  await button("Change typeface").click();
  await checkFont("System");
  assert.deepEqual(await geometry({variant:"analytical"}),defaults);
  assert.equal(await trend.locator("linearGradient").count(),0);
  for (const variant of [undefined,"default","interactive"]) {
    const plain = await geometry({variant});
    assert.deepEqual(await geometry({variant,preview:true}),plain);
  }
  const cursor = role("slider","Inspect observation");
  await cursor.press("Home");
  await cursor.press("Enter");
  await role("dialog","Jan").waitFor();
  await page.keyboard.press("Escape");
  await role("dialog","Jan").waitFor({state:"hidden"});
  assert(await cursor.evaluate(el => el === document.activeElement));
  await button("View data").click();
  await role("table","Marks").waitFor();
  await page.evaluate(() => window.keys = []);
  await show({masked:true});
  assert.equal(await page.locator("main table, .m-engine").count(),0);
  assert.deepEqual(await page.evaluate(()=>window.keys),[]);
  assert.doesNotMatch(await page.locator("main").innerHTML(),/marks|Site 2|Lead 2|equal-secret/);
  await show({});
  await role("table","Marks").waitFor();
  const touch = await browser.newContext({
    offline: true, hasTouch: true, reducedMotion:"reduce", colorScheme:"dark", viewport:{width:320,height:844},
  });
  const phone = await touch.newPage();
  phone.setDefaultTimeout(3500);
  phone.on("pageerror", e => errors.push(e.message));
  await phone.route("https://register.invalid/", route => route.fulfill({
    contentType:"text/html", body:'<!doctype html><html lang="en"><title>Evidence</title><body><div id="app"></div></body></html>',
  }));
  await phone.goto("https://register.invalid/");
  await phone.addStyleTag({content:output(".css")});
  await phone.addScriptTag({content:output(".js")});
  const mobile = phone.locator('[data-register="list"]');
  await mobile.waitFor();
  await phone.evaluate(() => window.show({advanced:true, long:true}));
  await mobile.getByText(/BreakwaterMeasurement/).first().waitFor();
  const filters = phone.getByRole("button",{name:"Filters",exact:true});
  await filters.tap();
  await phone.getByRole("button",{name:"Late only"}).tap();
  await phone.keyboard.press("Escape");
  await mobile.getByText("16 of 24 records").waitFor();
  await mobile.getByRole("combobox",{name:"Sort"}).selectOption({label:"Due descending"});
  await mobile.getByRole("button",{name:"Site 24",exact:true}).tap();
  await mobile.getByText("Lead 24").waitFor();
  await audit(phone, "Touch targets and dark theme");
  assert(await mobile.evaluate(el => el.scrollWidth <= el.clientWidth + 1 &&
    [...el.querySelectorAll("button:enabled,select")].every(control => {
      const box=control.getBoundingClientRect();
      return box.width>=44 && box.height>=44;
    })));
  await touch.close();
  assert.deepEqual(errors,[]);
  console.log("Responsive evidence, selection, disclosure, defaults and chart encoding passed.");
} finally {
  await browser.close();
}
