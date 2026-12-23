import assert from "node:assert/strict";
import { webkit } from "playwright";
import { openBrowser } from "./browser.mjs";

const useWebKit = process.argv.includes("--webkit");
const browser = useWebKit ? await webkit.launch() : await openBrowser();
const studio = new URL("../dist/index.html", import.meta.url).href;
const errors = [];
const button = (scope,name) => scope.getByRole("button",{name,exact:true});
async function journey(width,height,colorScheme) {
  const phone = width < 500;
  const page = await browser.newPage({
    viewport:{width,height},colorScheme,hasTouch:phone,isMobile:phone,
    offline:!useWebKit,reducedMotion:"reduce",
  });
  if (useWebKit) await page.route(/^https?:/, route=>route.abort());
  page.setDefaultTimeout(5000);
  page.on("pageerror",error=>errors.push(error.message));
  page.on("request",request=>{if(!request.url().startsWith("file:"))errors.push(request.url())});
  const main = page.getByRole("main");
  const press = locator => phone ? locator.tap() : locator.click();
  const click = name => press(button(main,name));
  const toggle = name => press(main.getByRole("checkbox",{name,exact:true}));
  const read = value => main.getByText(value,{exact:true}).first().waitFor();
  const choose = async (name,value) => {
    await press(main.getByRole("combobox",{name,exact:true}));
    await press(page.getByRole("option",{name:value,exact:true}));
  };
  const fits = async () => assert.ok(await main.evaluate(el=>
    el.scrollWidth<=el.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1
  ),"Page overflow at "+width+" on "+page.url());

  await page.goto(studio+"#northbank/dependencies");
  await click("Outage impact");
  await read("296");
  const suppliers = main.getByRole("group",{name:"Suppliers",exact:true});
  const affected = main.getByRole("group",{name:"Affected screenings",exact:true});
  assert.match(await suppliers.innerText(),/Kite Projection[\s\S]*Northlight Hire[\s\S]*Confirmed[\s\S]*row 11[\s\S]*Beam Works[\s\S]*Northlight Hire[\s\S]*Proposed[\s\S]*row 12/);
  assert.match(await affected.innerText(),/After the Rain[\s\S]*184 tickets · H-17[\s\S]*Drift[\s\S]*112 tickets · H-18/);
  assert.doesNotMatch(await main.innerText(),/Power|Relationship register/);
  assert.match(await main.innerText(),/Quote C ·\s*Unverified[\s\S]*row 26/);
  await fits();
  await toggle("Full evening outage");
  await read("184");
  assert.match(await affected.innerText(),/Outside outage window/);
  await toggle("Full evening outage");
  await toggle("Assume verified E09 delivery");
  await read("184");
  assert.match(await affected.innerText(),/After the Rain[\s\S]*184 tickets[\s\S]*Drift[\s\S]*Covered by E09/);
  await toggle("Assume verified E09 delivery");
  await click("Explore relationships");
  await read("42 entities · 68 relationships");
  const network = main.getByRole("group",{name:"Supply relationships",exact:true});
  await press(network.getByRole("button",{name:/^Equipment/}));
  await read("296");
  await click("Collapse group");
  await press(main.getByText("Evidence and access scenarios",{exact:true}));
  await toggle("Add monitoring loop");
  await read("42 entities · 69 relationships");
  await click("Focus L17");
  await read("Kit L17 requires Power");
  await read("Power monitors Kit L17");
  await network.getByRole("button",{name:/^Kit L17.*requires Power/}).waitFor();
  await network.getByRole("button",{name:/^Power.*monitors Kit L17/}).waitFor();
  assert.match(await main.innerText(),/Equipment monitoring log · line 8/);
  await read("296");
  await fits();
  await press(main.getByText(/^View filters ·/));
  await choose("Evidence status","Held");
  await read("296");
  assert.doesNotMatch(await main.innerText(),/Power monitors/);
  await choose("Evidence status","All evidence");
  await toggle("Restrict intermediary");
  await read("41 entities · 64 relationships");
  assert.doesNotMatch(await main.innerHTML(),/Northlight Hire|shares equipment with/);
  await click("Outage impact");
  await read("296");
  assert.match(await suppliers.innerText(),/evidence is incomplete/);
  assert.doesNotMatch(await main.innerHTML(),/Northlight Hire/);
  await click("Reset view");
  await read("42 entities · 68 relationships");
  await click("Outage impact");
  const time=main.getByRole("combobox",{name:"Evidence time",exact:true});
  if (!await time.isVisible())await press(main.getByText(/^Time ·/));
  await choose("Evidence time","13 May · 16:00");
  await read("112");
  assert.match(await main.innerText(),/E09 · No quote on file/);
  assert.equal(await main.getByRole("checkbox",{name:"Assume verified E09 delivery"}).count(),0);
  await choose("Evidence time","14 May · 11:31");
  await read("112");
  assert.match(await main.innerText(),/Expired/);
  await click("Reset view");
  await read("296");

  await page.goto(studio+"#northbank/agreement");
  await click("Compare revisions");
  const comparison=main.getByRole("region",{name:"Changes to projection terms"});
  const contents=async()=>{
    if(!await button(main,"Document contents").isVisible())return main;
    await click("Document contents");
    return page.getByRole("dialog",{name:"Document contents"});
  };
  const outline=await contents();
  await outline.getByLabel("Find in document").fill("equipment");
  await press(button(outline,"4.2 Equipment"));
  const passage=main.locator('[data-part="equipment"]');
  await page.waitForFunction(el=>document.activeElement===el,await passage.elementHandle());
  const source=passage.locator('[data-md-path="hold"]');
  await press(source);
  await main.getByRole("heading",{name:"Hold H-17"}).waitFor();
  await page.goBack();
  await page.waitForFunction(el=>document.activeElement===el,await source.elementHandle());
  await click("Next change");
  await click("Changes only");
  assert.match(await comparison.innerText(),/4.3 Setup/);
  const times=await comparison.locator(".m-revision-pair").evaluate(el=>{
    const copy=el.cloneNode(true);
    copy.querySelectorAll(".sr-only").forEach(n=>n.remove());
    return copy.textContent;
  });
  assert.match(times,/17:30[\s\S]*17:00/);
  await click("Previous change");
  const evidence=button(comparison,"Inspect H-17");
  await press(evidence);
  await main.getByRole("heading",{name:"Hold H-17"}).waitFor();
  if(phone)await page.setViewportSize({width:844,height:390});
  await page.goBack();
  await page.waitForFunction(el=>document.activeElement===el,await evidence.elementHandle());
  if(phone)await page.setViewportSize({width,height});
  assert.equal(await button(comparison,"Changes only").getAttribute("aria-pressed"),"true");
  await fits();
  await page.emulateMedia({media:"print"});
  assert.deepEqual(await comparison.locator(".m-revision-pair strong").allInnerTexts(),[
    "Revision 2 · 7 May · Removed text","Revision 3 · 14 May · Added text",
  ]);
  assert.match(await comparison.innerText(),/4.2 Equipment[\s\S]*Revision 2 · 7 May · Removed[\s\S]*includes[\s\S]*Revision 3 · 14 May · Added[\s\S]*excludes/);
  assert.doesNotMatch(await comparison.innerText(),/@@|Changes only|Inspect H-17/);
  await page.emulateMedia({media:"screen"});
  const restored=await contents();
  assert.equal(await restored.getByLabel("Find in document").inputValue(),"equipment");
  if(restored!==main)await page.keyboard.press("Escape");
  await page.keyboard.press("Shift+m");
  await read("Figures hidden");
  await page.emulateMedia({media:"print"});
  assert.doesNotMatch(await main.innerHTML(),/H-17|projection equipment|Northlight Hire|m-revision-pair/);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("Typed relationships, unique impact, agreement return and print media",width,height,colorScheme);
}

try {
  await journey(1366,768,"light");
  await journey(390,664,"dark");
  await journey(390,844,"light");
  await journey(320,568,"dark");
} finally {await browser.close()}
