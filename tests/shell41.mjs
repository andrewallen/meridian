// The same offline acceptance journey runs in both engines. WebKit is a
// separate lane, never a substitute for iPhone Safari or VoiceOver checks.
import assert from "node:assert/strict";
import { webkit } from "playwright";
import { openBrowser } from "./browser.mjs";

const useWebKit = process.argv.includes("--webkit");
const browser = useWebKit ? await webkit.launch() : await openBrowser();
const studio = new URL("../dist/index.html", import.meta.url).href;
const legacy = new URL("../dist/compat/apps/studio/dist/index.html#finance", import.meta.url).href;
const sizes = [[320,568],[375,667],[390,664],[390,844],[393,659],[428,746],[430,932],[844,390]];
const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const errors = [];

async function sample(options) {
  // WebKit's offline flag also blocks the local file itself. Block all HTTP
  // explicitly there and retain the independent network request assertion.
  const page = await browser.newPage({ offline:!useWebKit, reducedMotion:"reduce", ...options });
  if (useWebKit) await page.route(/^https?:/, route => route.abort());
  page.setDefaultTimeout(6000);
  page.on("pageerror", e => errors.push(e.message));
  page.on("request", r => { if (!r.url().startsWith("file:")) errors.push(r.url()); });
  return page;
}

async function help(page, url, allSizes) {
  await page.goto(url);
  const trigger = button(page, "Help");
  await trigger.press("Enter");
  const body = page.locator("dialog.side .m-help-body");
  await body.waitFor();
  const close = button(page.locator("dialog.side"), "Close");
  const layouts = allSizes ? sizes : [[390,664]];
  for (const [width,height] of layouts) {
    await page.setViewportSize({ width, height });
    // Resize content while the sheet is already open, including rotation.
    await page.evaluate(async width => {
      document.documentElement.style.fontSize = width === 320 ? "200%" : "125%";
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, width);
    const result = await body.evaluate(el => {
      const rectangles = Array.from(el.children, child => child.getBoundingClientRect());
      const overlaps = rectangles.some((box,i) => i && box.top < rectangles[i-1].bottom - .5);
      const overflow = el.scrollWidth - el.clientWidth;
      const pageWide = document.documentElement.scrollWidth > innerWidth;
      el.scrollTop = el.scrollHeight;
      const end = el.lastElementChild.getBoundingClientRect().bottom;
      const outer = el.closest("dialog").getBoundingClientRect();
      return {overlaps, overflow, pageWide, bottom: end <= Math.min(innerHeight, outer.bottom) + 1};
    });
    assert.deepEqual(result,{overlaps:false,overflow:0,pageWide:false,bottom:true},url + " " + width + "×" + height);
    const rect = await close.boundingBox();
    assert.ok(rect && rect.y >= 0 && rect.y + rect.height <= height && rect.x + rect.width <= width);
  }
  await close.click();
  await body.waitFor({ state:"hidden" });
  await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Help");
}

async function settingsAndPins(mobile) {
  const page = await sample(mobile
    ? { viewport:{width:390,height:664}, isMobile:true, hasTouch:true, colorScheme:"dark" }
    : { viewport:{width:1440,height:900}, colorScheme:"light" });
  // Allow the select to mount its portal before releasing the mouse.
  const press = el => mobile ? el.tap() : el.click({delay:110});
  const navigation = page.locator(mobile ? ".m-navigation-drawer dialog" : ".m-workspace-left");
  const openNav = async () => {
    if (mobile) await press(button(page,"Open navigation"));
    await navigation.waitFor();
  };
  const settings = page.getByRole("dialog",{name:"Settings",exact:true});
  const field = name => settings.getByRole("combobox",{name,exact:true});
  await page.goto(studio+"#northbank/schedule");
  await openNav();
  await press(button(navigation,"Settings"));
  for (const [label,value] of [["Accent colour","Teal"],["Density","Comfortable"]]) {
    await press(field(label));
    if (mobile) {
      await settings.getByRole("option").first().waitFor();
      assert.ok(await settings.getByRole("option").evaluateAll(items => items.every(el => el.offsetHeight >= 44)));
    }
    await press(settings.getByRole("option",{name:value,exact:true}));
    assert.ok(await settings.isVisible());
    assert.match(await field(label).innerText(),new RegExp(value));
  }
  await field("Accent colour").press("Enter");
  await settings.getByRole("listbox").waitFor();
  await page.keyboard.press("Escape");
  await settings.getByRole("listbox").waitFor({state:"hidden"});
  assert.ok(await settings.isVisible());
  await page.keyboard.press("Escape");
  await settings.waitFor({state:"hidden"});
  await page.reload();
  await openNav();
  await press(button(navigation,"Settings"));
  assert.match(await field("Accent colour").innerText(),/Teal/);
  if (mobile) await press(button(settings,"Close"));
  else await page.mouse.click(5,5);
  await settings.waitFor({state:"hidden"});

  for (const [id,label,target] of [["schedule","Schedule","Tonight’s screenings"],["equipment","Equipment","Kit L17"]]) {
    await page.goto(studio+"#northbank/"+id);
    await openNav();
    const name = "Manage pins for "+label;
    const star = button(navigation,name+". Pinned: "+target);
    await star.waitFor();
    assert.equal(await star.locator("svg").getAttribute("fill"),"currentColor");
    assert.equal(await star.evaluate(el=>getComputedStyle(el).opacity),"1");
    await press(star);
    if (mobile) {
      await page.getByRole("menuitem").first().waitFor();
      assert.ok(await page.getByRole("menuitem").evaluateAll(items => items.every(el => el.offsetHeight >= 44)));
    }
    const toggle = name => press(page.getByRole("menuitem",{name,exact:true}));
    await toggle("Pin "+label);
    await press(button(navigation,name+". Pinned: "+label+", "+target));
    await toggle("Unpin "+target);
    await press(button(navigation,name+". Pinned: "+label));
    await toggle("Unpin "+label);
    const empty = button(navigation,name);
    assert.equal(await empty.locator("svg").getAttribute("fill"),"none");
    await press(empty);
    await toggle("Pin "+target);
    await star.waitFor();
    assert.ok(page.url().endsWith("#northbank/"+id));
    if (mobile) {
      await page.keyboard.press("Escape");
      await navigation.waitFor({state:"hidden"});
    }
  }
  await page.reload();
  await openNav();
  await button(navigation,"Manage pins for Equipment. Pinned: Kit L17").waitFor();
  await page.close();
}

// Follow the same controls all the way back. A restored page title or scroll
// position alone cannot tell us that a decision link lost keyboard focus.
async function linkedReturn() {
  const page = await sample({ viewport:{width:390,height:664}, hasTouch:true, isMobile:true });
  const main = page.getByRole("main");
  const tap = name => button(main,name).tap();
  const heading = name => main.getByRole("heading",{level:1,name,exact:true}).waitFor();
  const focused = async name => page.waitForFunction(el=>el===document.activeElement,await button(main,name).elementHandle());
  await page.goto(studio+"#northbank/today");
  await tap("Tonight’s screenings");
  const filter = main.getByRole("searchbox",{name:"Filter Screenings"});
  await filter.fill("Rain");
  await main.getByText("1 of 4 records").waitFor();
  await tap("After the Rain");
  await button(page,"View screening").tap();
  await tap("Change 02");
  await tap("Revision 3 · Clause 4.2");
  await tap("Compare revisions");
  await tap("Changes only");
  await tap("Inspect H-17");
  await heading("Hold H-17");
  await page.setViewportSize({width:844,height:390});
  await page.goBack();
  await focused("Inspect H-17");
  await page.goForward();
  await heading("Hold H-17");
  await page.setViewportSize({width:390,height:664});
  const previousVisit = button(page,"Back to Lantern hire · Revision 3");
  assert.equal(await previousVisit.innerText(), "");
  assert.equal(await previousVisit.locator("svg").count(), 1);
  await previousVisit.tap();
  await focused("Inspect H-17");
  assert.equal(await button(main,"Changes only").getAttribute("aria-pressed"), "true");
  await button(page,"Back to Change 02").tap();
  await focused("Revision 3 · Clause 4.2");
  await page.goBack();
  await heading("After the Rain");
  await focused("Change 02");
  await page.goBack();
  await heading("Tonight’s screenings");
  await focused("After the Rain");
  assert.equal(await filter.inputValue(),"Rain");
  await page.close();
}

async function liveSections() {
  const page = await sample({viewport:{width:390,height:664}, hasTouch:true, isMobile:true});
  const main = page.getByRole("main");
  const location = page.locator(".m-location");
  const path = page.getByRole("dialog",{name:"Current location"});
  await page.goto(studio+"#northbank/today");
  const visibleAction = async name => {
    const action = button(main,name);
    await action.waitFor();
    const box = await action.boundingBox();
    assert.ok(box.y >= 0 && box.height >= 44 && box.y + box.height <= 664, name+" "+JSON.stringify(box));
  };
  await visibleAction("Review venue change");
  assert.match(await main.locator(".m-decisions").innerText(), /184 tickets for 160 places/);
  assert.equal(await main.getByRole("combobox").count(), 0);
  const uplift = button(main,"11:00 Review the uplift Finance Review");
  await uplift.tap();
  await visibleAction("Inspect Change 02");
  await location.tap();
  assert.match(await location.getAttribute("aria-label"),/Briefing.*Today/);
  const selected = button(path,"Go to Selected · PO-104 · Change 02");
  await selected.waitFor();
  assert.equal(await selected.textContent(), "Selected · PO-104 · Change 02");
  assert.match(await location.getAttribute("aria-label"), /PO-104 · Change 02/);
  assert.doesNotMatch(await path.innerText(),/After the Rain/);
  await selected.tap();
  await page.waitForFunction(()=>document.activeElement?.textContent==="PO-104 · Change 02");
  await button(main,"Inspect Change 02").tap();
  await button(page,"Back to Today").tap();
  await button(main,"Inspect Change 02").waitFor();
  assert.equal(await uplift.getAttribute("aria-pressed"),"true");
  await page.goto(studio+"#northbank/cash");
  await visibleAction("Inspect INV-208");
  // Standalone actions in panel tools, action rows and notices can omit emphasis.
  for (const [route, label] of [["order","Lantern account"],["order","Review Change 02"],["reconciliation","Find B-0001"]]) {
    await page.goto(studio+"#northbank/"+route);
    const control = button(main, label);
    await control.waitFor();
    const bounds = await control.boundingBox();
    assert.ok(bounds.width >= 44 && bounds.height >= 44, label+" "+JSON.stringify(bounds));
  }
  await page.goto(studio+"#northbank/change");
  await main.getByText("Approval checks",{exact:true}).waitFor();
  for (const width of [320,390]) {
    await page.setViewportSize({width,height:664});
    const label = main.locator(".kv-k").filter({hasText:/^Lantern$/});
    assert.ok(await label.evaluate(e => e.offsetHeight <= parseFloat(getComputedStyle(e).lineHeight)+1));
    assert.ok(await main.getByRole("textbox",{name:"Reviewer"}).evaluate(e => parseFloat(getComputedStyle(e).fontSize)>=16));
  }
  await page.goto(studio+"#northbank/dependencies");
  await location.tap();
  await button(path,"Go to Relationship register").waitFor();
  await page.keyboard.press("Escape");
  await button(main,"Outage impact").tap();
  await location.tap();
  await button(path,"Go to Kit L17 · outage impact").waitFor();
  assert.doesNotMatch(await path.innerText(),/Relationship register/);
  await page.keyboard.press("Escape");
  await page.goto(studio+"#northbank/agreement");
  await button(main,"Compare revisions").tap();
  await location.tap();
  await button(path,"Go to Projection terms").waitFor();
  await button(path,"Go to 4.2 Equipment").waitFor();
  assert.doesNotMatch(await path.innerText(),/Equipment obligation/);
  await page.keyboard.press("Escape");
  await page.goto(studio+"#northbank/report");
  await location.tap();
  await button(path,"Go to 4 Cash and reserves").tap();
  await page.waitForFunction(()=>document.activeElement?.matches('[data-part][aria-label="4 Cash and reserves"]'));
  await button(page,"Help").tap();
  const body = page.locator("dialog.side .m-help-body");
  await body.getByText("4 Cash and reserves",{exact:true}).waitFor();
  assert.match(await body.innerText(),/£15,000 reserve/);
  assert.match(await body.innerText(),/INV-208/);
  await body.getByText("How this page is built",{exact:true}).tap();
  await body.getByText(/ApplicationFrame and RecordWorkspace/).waitFor();
  const catalogueReturn = async section => {
    const reportTop = await main.evaluate(el=>el.scrollTop);
    await body.getByText("Catalogue · Document",{exact:true}).tap();
    await main.locator('[data-component="Document"]').first().waitFor();
    await page.goBack();
    await main.getByRole("heading",{name:"Management report",level:1}).waitFor();
    await location.getByText(section,{exact:true}).waitFor();
    assert.ok(Math.abs(reportTop - await main.evaluate(el=>el.scrollTop)) < 2);
    await button(page,"Help").tap();
    await body.getByText(section,{exact:true}).waitFor();
    await page.keyboard.press("Escape");
  };
  await catalogueReturn("4 Cash and reserves");
  await location.tap();
  await button(path,"Go to 8 Sources").tap();
  await location.getByText("8 Sources",{exact:true}).waitFor();
  await button(page,"Help").tap();
  await catalogueReturn("8 Sources");
  await button(page,"Hide figures").tap();
  await button(page,"Help").tap();
  await body.waitFor();
  assert.doesNotMatch(await body.innerText(),/INV-208|£15,000|4 Cash and reserves|8 Sources/);
  await page.close();

  const direct = await sample({viewport:{width:390,height:844}, hasTouch:true, isMobile:true});
  await direct.goto(studio+"#northbank/change");
  await button(direct,"Back to PO-104").tap();
  await direct.getByRole("heading",{level:1,name:"PO-104"}).waitFor();
  await button(direct,"Back to Commitments").tap();
  await direct.getByRole("heading",{level:1,name:"Commitments"}).waitFor();
  await direct.close();
}

try {
  await linkedReturn();
  await liveSections();
  await settingsAndPins(false);
  await settingsAndPins(true);
  const phone = await sample({ viewport:{width:390,height:664}, hasTouch:true, isMobile:true });
  if (!useWebKit) await help(phone, legacy, true);
  for (const id of ["report","screening","schedule","cash"]) {
    await phone.setViewportSize({width:390,height:664});
    await help(phone, studio + "#northbank/" + id, true);
  }
  await phone.setViewportSize({width:320,height:568});
  await phone.goto(studio + "#northbank/change");
  const location = phone.locator(".m-location");
  await location.waitFor();
  assert.match(await location.getAttribute("aria-label"), /Finance.*Commitments.*PO-104.*Change 02/);
  await phone.evaluate(() => {document.documentElement.style.fontSize = "200%";});
  await location.press("Enter");
  const path = phone.getByRole("dialog",{name:"Current location"});
  await path.waitFor();
  assert.match(await path.innerText(),/Northbank Festival/);
  await button(path,"PO-104").scrollIntoViewIfNeeded();
  assert.equal(await path.evaluate(el=>el.scrollWidth - el.clientWidth), 0);
  await phone.keyboard.press("Escape");
  await phone.waitForFunction(()=>document.activeElement?.matches(".m-location"));
  await phone.evaluate(() => { document.documentElement.style.fontSize = ""; });
  await button(phone,"Open navigation").tap();
  const drawer = phone.locator(".m-navigation-drawer dialog");
  await drawer.waitFor();
  const current = drawer.locator('[aria-current="page"]');
  await current.waitFor();
  assert.equal((await current.innerText()).trim(), "Commitments");
  assert.ok(await current.evaluate(item => {
    const pane = item.closest(".m-nav-scroll").getBoundingClientRect();
    const rect = item.getBoundingClientRect();
    return rect.top >= pane.top - 1 && rect.bottom <= pane.bottom + 1;
  }), "Drawer reveals the active destination");
  const finance = button(drawer,"Finance");
  const briefing = button(drawer,"Briefing");
  assert.equal(await button(drawer,"Collapse sections").count(),0);
  await briefing.tap();
  assert.equal(await briefing.getAttribute("aria-expanded"),"true");
  assert.equal(await finance.getAttribute("aria-expanded"),"true");
  await finance.tap();
  assert.equal(await finance.getAttribute("aria-expanded"),"false");
  assert.equal(await briefing.getAttribute("aria-expanded"),"true");
  assert.equal(await button(drawer,"Collapse sections").count(),0);
  await finance.tap();
  await button(drawer,"Cash forecast").last().tap();
  await drawer.waitFor({state:"hidden"});
  await phone.waitForURL("**#northbank/cash");
  await button(phone,"Open navigation").tap();
  await button(drawer,"Switch area, Northbank Festival").tap();
  await button(drawer,"Catalogue").tap();
  await button(drawer,"Switch area, Catalogue").waitFor();
  await phone.keyboard.press("Escape");
  await drawer.waitFor({state:"hidden"});
  await phone.goBack();
  await phone.waitForURL("**#northbank/cash");
  await button(phone,"Hide figures").tap();
  await button(phone,"Open navigation").tap();
  assert.doesNotMatch(await drawer.innerText(), /Kit L17|Change 02|PO-104/);
  assert.doesNotMatch(await drawer.innerHTML(), /Kit L17|Change 02|PO-104/);
  await phone.close();

  const page = await sample({viewport:{width:1440,height:900},colorScheme:"dark"});
  await page.goto(studio + "#northbank/cash");
  const rail = page.locator(".m-workspace-left");
  const active = rail.locator('.nav-btn[aria-current="page"]');
  await active.waitFor();
  assert.equal((await active.innerText()).trim(),"Cash forecast");
  assert.equal(await button(rail,"Collapse sections").count(),0);
  const colour = () => active.evaluate(el => getComputedStyle(el).backgroundColor);
  const before = await colour();
  await active.hover();
  assert.equal(await colour(), before, "Hover keeps the current page filled");
  await button(page, "Collapse sidebar").click();
  const task = page.locator(".m-workspace-page");
  const bounds = await task.boundingBox();
  await button(rail, "Finance").press("Enter");
  const flyout = page.locator(".m-rail-flyout");
  await flyout.waitFor();
  assert.equal((await task.boundingBox()).width,bounds.width);
  assert.equal((await flyout.locator('[aria-current="page"]').innerText()).trim(), "Cash forecast");
  await page.keyboard.press("Escape");
  await page.waitForFunction(()=>document.activeElement?.getAttribute("aria-label")==="Finance");
  // A keyboard-triggered hint must leave adjacent destinations clickable.
  await button(rail,"Supply chain").click();
  await button(flyout,"Manage pins for Equipment. Pinned: Kit L17").press("Enter");
  await page.getByRole("menuitem",{name:"Unpin Kit L17"}).press("Enter");
  await button(flyout,"Manage pins for Equipment").press("Enter");
  await page.getByRole("menuitem",{name:"Pin Kit L17"}).press("Enter");
  await button(flyout,"Manage pins for Equipment. Pinned: Kit L17").waitFor();
  await page.keyboard.press("Escape");
  await flyout.waitFor({state:"hidden"});
  await button(rail,"Pinned").click();
  await button(flyout,"Unpin Kit L17").click();
  assert.doesNotMatch(await flyout.innerText(),/Kit L17/);
  await page.keyboard.press("Escape");
  await button(rail,"Search").click();
  await page.getByRole("combobox",{name:"Search"}).fill("Kit L17");
  await page.getByRole("option").filter({hasText:"Kit L17"}).first().waitFor();
  await page.close();
  assert.deepEqual(errors, []);
  console.log(browser.browserType().name(), "shared Help, phone disclosure, return, rail and pin checks passed.");
} finally {
  await browser.close();
}
