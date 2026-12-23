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

try {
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
  await button(drawer,"All sections").tap();
  await button(drawer,"Finance").tap();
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
  await button(rail,"Supply chain").press("Enter");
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
