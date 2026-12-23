// Exercise the shipped document, including the nested popup itself. Finding a
// menu item by name alone cannot detect light text inherited from navigation.
import assert from "node:assert/strict";
import { webkit } from "playwright";
import { openBrowser } from "./browser.mjs";

const safariEngine = process.argv.includes("--webkit");
const browser = safariEngine ? await webkit.launch() : await openBrowser();
const studio = new URL("../dist/index.html", import.meta.url).href;
const button = (scope, name) => scope.getByRole("button", { name, exact:true });
const errors = [];
async function sample(width, height, touch, colorScheme = "light") {
  const page = await browser.newPage({viewport:{width,height}, hasTouch:touch, isMobile:touch,
    colorScheme, reducedMotion:"reduce", offline:!safariEngine});
  page.setDefaultTimeout(6000);
  if (safariEngine) await page.route(/^https?:/, r=>r.abort());
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(!r.url().startsWith("file:"))errors.push(r.url());});
  return page;
}
async function settle(page) {
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}
async function legible(menu) {
  const colours = await menu.evaluate(root=>{
    const rgb = s => s.match(/[\d.]+/g).map(Number);
    const luminosity = channels => channels.slice(0,3).reduce((sum,n,i)=>{
      const v = n/255;
      return sum + [.2126,.7152,.0722][i] * (v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
    },0);
    return Array.from(root.querySelectorAll('[role=menuitem], [data-slot=dropdown-menu-label]'), item=>{
      let bg = [0,0,0], alpha = 0;
      for(let el = item; el && alpha < 1; el = el.parentElement) {
        const c = rgb(getComputedStyle(el).backgroundColor);
        const a = (c[3] ?? 1)*(1-alpha);
        bg = bg.map((n,i)=>n+c[i]*a);
        alpha += a;
      }
      const fg = rgb(getComputedStyle(item).color);
      const lo = luminosity(bg), hi = luminosity(fg);
      return {text:item.textContent, fg, bg, ratio:(Math.max(lo,hi)+.05)/(Math.min(lo,hi)+.05)};
    });
  });
  assert.ok(colours.length>=2 && colours.every(c=>c.ratio>=4.5),JSON.stringify(colours));
}
async function menus() {
  for (const theme of ["light","dark"]) for (const layout of ["drawer","sidebar","rail"]) {
    const touch = layout === "drawer";
    const p = await sample(touch?390:1366,touch?664:768,touch,theme);
    const activate = async el => touch ? el.tap() : el.click();
    for (const [id,section,title,pin] of [["schedule","Programme","Schedule","Tonight’s screenings"],
      ["equipment","Supply chain","Equipment","Kit L17"]]) {
      await p.goto(studio+"#northbank/"+id);
      if (touch) await activate(button(p,"Open navigation"));
      if (layout==="rail") {
        if (id==="schedule") await button(p,"Collapse sidebar").click();
        await button(p.locator(".m-nav-dock"),section).click();
      }
      const star = button(p,"Manage pins for "+title+". Pinned: "+pin);
      await activate(star);
      const menu = p.getByRole("menu");
      await menu.waitFor();
      await settle(p);
      await legible(menu);
      await p.keyboard.press("ArrowDown");
      await legible(menu);
      await p.keyboard.press("Escape");
      await menu.waitFor({state:"hidden"});
      assert.ok(await star.isVisible(), theme+" "+layout+" "+id+" must dismiss the menu before its parent");
      if(layout !== "sidebar") {
        await p.keyboard.press("Escape");
        await p.getByRole("dialog").waitFor({state:"hidden"});
      }
    }
    await p.close();
  }
}
try {
  await menus();
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),"4.3 workspace checks passed");
} finally {
  await browser.close();
}
