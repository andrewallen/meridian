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
async function legible(menu, keyboard = false) {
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
      const style = getComputedStyle(item);
      const against = luminosity(bg);
      const contrast = colour => {
        const value = luminosity(rgb(colour));
        return (Math.max(value,against)+.05)/(Math.min(value,against)+.05);
      };
      const focus = document.activeElement === item && style.outlineStyle !== "none" &&
        parseFloat(style.outlineWidth) >= 2 && parseFloat(style.outlineOffset) <= -2;
      return {text:item.textContent, ratio:contrast(style.color), focus:focus && contrast(style.outlineColor)};
    });
  });
  assert.ok(colours.length>=2 && colours.every(c=>c.ratio>=4.5),JSON.stringify(colours));
  if (keyboard) assert.ok(colours.some(c=>c.focus>=3),"Focused menu item after touch or click: "+JSON.stringify(colours));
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
      await settle(p);
      await legible(menu,true);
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
const pinKey = "meridian:v4:local:meridian-studio:northbank:pins";
const saved = page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),pinKey);
const group = p=>p.getByRole("group",{name:"Pinned",exact:true});
const names = p=>group(p).locator("[data-pin]").evaluateAll(items=>items.map(el=>el.innerText.split("\n")[0]));
const many = ["cash","tonight","kit","schedule","agreement","statement","order","hold","today","change","invoice","dependencies"];
const initial = ["Cash forecast","Tonight’s screenings","Kit L17"];
const moved = ["Kit L17","Cash forecast","Tonight’s screenings"];
async function drag(page,handle,dx,dy,cancel = false) {
  const box = await handle.boundingBox();
  const x = box.x+box.width/2, y = box.y+box.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+dx,y+dy,{steps:10});
  if(cancel) await page.keyboard.press("Escape");
  await page.mouse.up();
  await settle(page);
}
async function pins() {
  const page = await sample(1280,600,false);
  await page.goto(studio+"#northbank/cash");
  const board = group(page);
  await board.waitFor();
  assert.deepEqual(await names(page),initial);
  assert.equal(await button(board,"Edit pins").innerText(),"");
  assert.equal(await button(board,"Edit pins").locator("svg").count(),1);
  assert.equal(await board.locator(".nav-section").count(),0);
  assert.equal(await page.locator(".m-section-heading .nav-section").count(),0);
  const tree = page.locator(".m-nav-directory .m-nav-scroll");
  // A page alias only takes the highlight while the report itself is hidden.
  const cash = board.locator("[data-pin]").filter({hasText:"Cash forecast"});
  const finance = button(tree,"Finance");
  assert.equal(await cash.getAttribute("aria-current"),null);
  assert.equal((await tree.locator('[aria-current="page"]').innerText()).trim(),"Cash forecast");
  await finance.click();
  await board.locator('[data-pin][aria-current="page"]').waitFor();
  assert.equal(await cash.getAttribute("aria-current"),"page");
  assert.equal(await tree.locator('[data-current-group=true]').count(),0);
  await finance.click();
  assert.equal(await cash.getAttribute("aria-current"),null);
  await settle(page);
  const previous = await board.boundingBox();
  await tree.evaluate(el=>el.scrollTop=el.scrollHeight);
  await settle(page);
  assert.ok(await tree.evaluate(el=>el.scrollTop>0));
  assert.deepEqual(await board.boundingBox(),previous);
  const grip = button(board,"Reorder Kit L17");
  const offset = (await button(board,"Reorder Cash forecast").boundingBox()).y-(await grip.boundingBox()).y;
  await drag(page,grip,0,offset,true);
  assert.deepEqual(await names(page),initial);
  await drag(page,grip,0,offset);
  assert.deepEqual(await names(page),moved);
  assert.equal(await page.getByRole("heading",{level:1}).innerText(),"Cash forecast");
  await button(board,"Undo pin order").click();
  assert.deepEqual(await names(page),initial);
  await grip.press("Space");
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  assert.deepEqual(await saved(page),["kit","cash","tonight"]);
  await page.reload();
  await grip.waitFor();
  assert.deepEqual(await names(page),moved);
  await button(page,"Dark mode").click();
  await button(board,"Edit pins").click();
  await button(board,"Move Kit L17 down").click();
  await page.keyboard.press("Shift+m");
  assert.doesNotMatch(await board.innerHTML(),/Kit L17|Tonight’s screenings/);
  assert.equal(await button(board,"Undo pin order").count(),0);
  await button(page,"Show figures").click();
  assert.deepEqual(await names(page),moved);
  await board.getByRole("button",{name:/^Tonight’s screenings/}).click();
  await page.getByRole("heading",{name:"Tonight’s screenings",level:1}).waitFor();
  assert.deepEqual((await board.locator("[aria-current=location]").allInnerTexts()).map(text=>text.trim()),["Tonight’s screenings\nProgramme › Schedule"]);
  assert.equal((await tree.locator('[aria-current="page"]').innerText()).trim(),"Schedule");
  await button(page,"Collapse sidebar").click();
  const star = button(page,"Pinned");
  const pos = await star.boundingBox();
  await page.locator(".m-nav-dock .m-nav-scroll").evaluate(el=>el.scrollTop=el.scrollHeight);
  assert.deepEqual(await star.boundingBox(),pos);
  await star.click();
  assert.deepEqual(await names(page),moved);
  await button(board,"Edit pins").click();
  await button(board,"Move Kit L17 down").click();
  await page.keyboard.press("Escape");
  assert.deepEqual(await names(page),moved);
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({state:"hidden"});
  await page.close();
}
async function touchPins() {
  const p=await sample(390,664,true);
  await p.goto(studio+"#northbank/cash");
  const open = () => button(p,"Open navigation").tap();
  const board = group(p);
  await open();
  await board.waitFor();
  for (const dims of [[390,664],[320,568],[375,667],[390,844],[393,659],[428,746],[430,932],[844,390]]) {
    const [width,height] = dims;
    await p.setViewportSize({width,height});
    await settle(p);
    const drawer=p.locator(".m-navigation-drawer dialog");
    const tree=drawer.locator(".m-nav-scroll");
    const box=await board.boundingBox();
    assert.ok(box.y>=0 && box.y+box.height<height,"mobile pin bounds "+dims);
    assert.ok((await tree.boundingBox()).height>=120,"tree space "+dims);
    await tree.evaluate(el=>el.scrollTop=el.scrollHeight);
    assert.deepEqual(await board.boundingBox(),box);
    const buttons = board.locator("[data-pin]:visible");
    assert.equal(await buttons.count(),width===844?1:3,"visible pins "+dims);
    assert.ok(await buttons.evaluateAll(els=>els.every(el=>el.offsetHeight>=44)));
    assert.equal(await drawer.evaluate(el=>el.scrollWidth-el.clientWidth),0);
    if (width===320) {
      await tree.evaluate(el=>el.scrollTop=0);
      const heading=button(drawer,"Briefing");
      await heading.tap();
      await settle(p);
      assert.ok(await heading.evaluate(el=>{
        const bounds=el.closest(".m-nav-scroll").getBoundingClientRect();
        const row=el.getBoundingClientRect();
        return row.top>=bounds.top-1 && row.bottom<=bounds.bottom+1;
      }),"Exploring a different branch must not pull the reader back to the current page");
    }
  }
  await button(board,"All pins").tap();
  await button(board,"Edit pins").tap();
  await button(board,"Move Kit L17 up").tap();
  await button(board,"Cancel").tap();
  await button(board,"All pins").waitFor();
  assert.equal(await saved(p),null);
  await p.setViewportSize({width:390,height:664});
  await settle(p);
  await button(board,"Edit pins").tap();
  await settle(p);
  if (!safariEngine) {
    const session=await p.context().newCDPSession(p);
    const grip = await button(board,"Reorder Kit L17").boundingBox();
    const target = await button(board,"Reorder Cash forecast").boundingBox();
    assert.ok(grip.width>=44 && grip.height>=44);
    const x = grip.x+grip.width/2;
    const from = grip.y+grip.height/2;
    const to = target.y+target.height/2;
    const contact=(type,y)=>session.send("Input.dispatchTouchEvent",{type,touchPoints:y?[{x,y}]:[]});
    await contact("touchStart",from);
    for(let i=1;i<=12;i++)await contact("touchMove",from+(to-from)*i/12);
    await board.locator('[data-insert="before"]').waitFor();
    await contact("touchEnd");
    await session.detach();
    // Chromium Aura can suppress a tap immediately after a fast swipe.
    // Model lifting the finger and reaching across to Done as a distinct
    // gesture outside its 400 ms interval. There is no delay in Meridian.
    await p.waitForTimeout(450);
  } else {
    await button(board,"Move Kit L17 up").tap();
    await button(board,"Move Kit L17 up").tap();
  }
  // Check the live draft before committing it. Touch dispatch may finish
  // before the click handler has exchanged the editor for the saved list.
  await board.getByRole("button",{name:"Move Kit L17 up",exact:true,disabled:true}).waitFor();
  assert.equal(await saved(p),null);
  await settle(p);
  assert.equal(await p.evaluate(()=>document.activeElement.getAttribute("aria-label")),"Reorder Kit L17");
  const done = button(board,"Done");
  const box=await done.boundingBox();
  assert.ok(box.width>=44 && box.height>=44);
  await done.tap();
  await board.locator("[data-pin]").first().waitFor();
  assert.deepEqual(await names(p),moved);
  assert.deepEqual(await saved(p),["kit","cash","tonight"]);
  await p.reload();
  await open();
  await board.locator("[data-pin]").first().waitFor();
  assert.deepEqual(await names(p),moved);
  await p.evaluate(([key,list])=>localStorage.setItem(key,JSON.stringify([...list,"kit","retired"])),[pinKey,many]);
  await p.reload();
  await open();
  await button(board,"All pins").tap();
  await button(board,"Back").waitFor();
  assert.equal(await board.locator("[data-pin]").count(),12);
  await board.locator("[data-pin]:focus").waitFor();
  await button(board,"Edit pins").tap();
  // The editor transfers focus on the first frame. Wait for that handoff
  // before moving the keyboard to the opposite end of a scrolling list.
  await board.locator(".m-pin-row:first-child .m-pin-grip:focus").waitFor();
  const last=button(board,"Reorder Dependencies");
  await last.press("Space");
  await board.locator(".m-pin-row:last-child[data-lifted] .m-pin-grip:focus").waitFor();
  await p.keyboard.press("Home");
  await board.locator('.m-pin-row:first-child[data-insert="before"]').waitFor();
  await p.keyboard.press("Space");
  await board.getByRole("button",{name:"Move Dependencies up",exact:true,disabled:true}).waitFor();
  await board.locator(".m-pin-row:first-child .m-pin-grip:focus").waitFor();
  await button(board,"Done").tap();
  await board.locator("[data-pin]").first().waitFor();
  assert.deepEqual(await saved(p),["dependencies",...many.slice(0,-1)]);
  await p.evaluate(()=>document.documentElement.style.fontSize="200%");
  await p.setViewportSize({width:320,height:568});
  await settle(p);
  await button(board,"All pins").tap();
  await button(board,"Back").waitFor();
  await board.locator("[data-pin]:focus").waitFor();
  assert.equal(await board.evaluate(el=>el.scrollWidth-el.clientWidth),0);
  const neighbour=await board.locator("[data-pin]").nth(-2).elementHandle();
  await button(board,"Unpin INV-208").tap();
  await button(board,"Unpin INV-208").waitFor({state:"hidden"});
  assert.ok(!(await saved(p)).includes("invoice"));
  await settle(p);
  assert.ok(await neighbour.evaluate(el=>el===document.activeElement),"Retain focus in All pins after unpinning");
  await p.close();
}
async function longList() {
  const p = await sample(1280,600,false);
  await p.goto(studio+"#northbank/cash");
  const board = group(p);
  async function load(order) {
    await p.evaluate(([key,ids])=>localStorage.setItem(key,JSON.stringify(ids)),[pinKey,order]);
    await p.reload();
    await board.waitFor();
  }
  await load(many);
  for(const edit of [false,true]) {
    if(edit) await button(board,"Edit pins").click();
    else await button(board,"All pins").click();
    const list = board.locator(".m-pin-list");
    const grip = await button(board,"Reorder Cash forecast").boundingBox();
    const box = await list.boundingBox();
    const max = await list.evaluate(el=>el.scrollHeight-el.clientHeight);
    assert.ok(max>0);
    await p.mouse.move(grip.x+10,grip.y+10);
    await p.mouse.down();
    await p.mouse.move(grip.x+10,box.y+box.height+30,{steps:6});
    await p.waitForFunction(([el,limit])=>el.scrollTop>=limit-1,[await list.elementHandle(),max]);
    await settle(p);
    await settle(p);
    assert.ok(await list.evaluate((el,limit)=>el.scrollTop<=limit+1 &&
      Math.abs(el.lastElementChild.getBoundingClientRect().bottom-el.getBoundingClientRect().bottom)<=2,max));
    assert.equal(await board.locator("[data-insert=after]").count(),1);
    await p.mouse.up();
    await settle(p);
    if(edit) {
      assert.deepEqual(await saved(p),many);
      await button(board,"Cancel").click();
    } else {
      assert.deepEqual(await saved(p),[...many.slice(1),"cash"]);
      await button(board,"Undo pin order").click();
    }
  }
  await button(board,"All pins").click();
  await board.getByRole("button",{name:/^Kit L17/}).click();
  await p.locator('.m-nav-directory .m-nav-scroll [aria-current="page"]').waitFor();
  await button(p,"Collapse sidebar").click();
  await button(p,"Pinned").click();
  const pane=p.locator(".m-rail-flyout .m-nav-scroll");
  const first = await button(board,"Reorder Cash forecast").boundingBox();
  const panel = await pane.boundingBox();
  await p.mouse.move(first.x+10,first.y+10);
  await p.mouse.down();
  await p.mouse.move(first.x+10,panel.y+panel.height+10,{steps:6});
  await p.waitForFunction(el=>el.querySelector(".m-pin-row:last-child").getBoundingClientRect().bottom <=
    el.getBoundingClientRect().bottom+1, await pane.elementHandle());
  await p.mouse.up();
  await settle(p);
  assert.deepEqual(await saved(p),[...many.slice(1),"cash"]);
  await p.keyboard.press("Escape");
  await button(p,"Expand sidebar").click();
  await load(["cash","schedule","today"]);
  await button(board,"Edit pins").click();
  await button(board,"Move Today up").click();
  await p.keyboard.press("Shift+m");
  await button(p,"Show figures").waitFor();
  assert.equal(await button(board,"Done").count(),0);
  await button(p,"Show figures").click();
  await button(board,"Reorder Today").press("Space");
  await p.keyboard.press("ArrowUp");
  await p.keyboard.press("Space");
  await button(board,"Undo pin order").waitFor();
  await button(p,"Settings").click();
  await button(p,"Simulate loss of festival access").click();
  assert.equal(await button(board,"Undo pin order").count(),0);
  await p.close();
}
async function masking() {
  for (const touch of [false,true]) {
    const page=await sample(touch?390:1280,664,touch);
    await page.goto(studio+"#northbank/schedule");
    if(touch) await button(page,"Open navigation").tap();
    const star=button(page,"Manage pins for Schedule. Pinned: Tonight’s screenings");
    if(touch) await star.tap(); else await star.click();
    await page.getByRole("menu").waitFor();
    await page.keyboard.press("Shift+m");
    await page.getByRole("menu").waitFor({state:"hidden"});
    assert.doesNotMatch(await page.locator("body").innerHTML(),/Kit L17|Tonight’s screenings|After the Rain/);
    await page.close();
  }
}
async function inspector() {
  const p = await sample(1440,820,false);
  await p.goto(studio+"#northbank/invoice");
  await button(p,"Expand right sidebar").click();
  const handle = p.getByRole("separator",{name:"Inspector width"});
  const dock=p.getByRole("complementary");
  await handle.waitFor();
  await dock.getByText(/PO-106.*PO-111/).waitFor();
  await dock.getByText("Catalogue · Key-value list",{exact:true}).waitFor();
  assert.equal(await dock.getByText("Touch navigation").isVisible(),false);
  async function width(px) {
    assert.equal(await handle.getAttribute("aria-valuenow"),String(px));
    assert.ok(Math.abs((await dock.boundingBox()).width-px)<1);
    assert.ok((await p.getByRole("main").boundingBox()).width>=599);
  }
  await width(360);
  await drag(p,handle,-80,0);
  await width(440);
  assert.equal(await p.evaluate(()=>String(getSelection())),"");
  await drag(p,handle,50,0,true);
  await width(440);
  await handle.press("ArrowLeft");
  await width(450);
  await handle.press("End");
  await width(600);
  await p.setViewportSize({width:1020,height:820});
  await settle(p);
  await width(360);
  await handle.press("ArrowLeft");
  await p.setViewportSize({width:1440,height:820});
  await settle(p);
  await width(600);
  assert.equal((await p.locator(".m-nav-dock").boundingBox()).width,240);
  await handle.press("Home");
  await width(340);
  await handle.dblclick();
  await width(360);
  await drag(p,handle,-77,0);
  await button(dock,"Resize inspector").click();
  const slider=p.getByRole("slider",{name:"Inspector width"});
  assert.equal(await slider.getAttribute("aria-valuenow"),"440");
  await slider.press("ArrowRight");
  await width(450);
  await button(p,"Reset").click();
  await width(360);
  await p.keyboard.press("Escape");
  await handle.press("ArrowLeft");
  await p.setViewportSize({width:1020,height:800});
  await settle(p);
  await width(360);
  await p.setViewportSize({width:1019,height:800});
  await p.locator("dialog .m-help-body").waitFor();
  assert.equal(await handle.count(),0);
  await p.setViewportSize({width:1440,height:820});
  await handle.waitFor();
  await width(370);
  await button(dock,"Close").click();
  await p.close();
}
async function landscapePath(){
  const page = await sample(844,390,true);
  await page.goto(studio+"#northbank/agreement");
  const header = page.locator(".m-workspace-header");
  const location = header.locator(".m-location");
  await location.waitFor();
  for(const [width,height,type] of [[844,390,100],[844,390,200],[1440,820,100]]){
    await page.setViewportSize({width,height});
    await page.evaluate(size=>document.documentElement.style.fontSize=size+"%",type);
    await settle(page);
    // A centred flex label can lose both ends without overflowing the page.
    const clipped = await header.evaluate(el=>Array.from(el.querySelectorAll(
      ".m-breadcrumb-link, .m-breadcrumb-current > span, .m-location > strong"
    )).filter(node=>{
      if(!node.clientWidth) return false;
      const text=document.createRange();
      text.selectNodeContents(node);
      const ink=text.getBoundingClientRect(), box=node.getBoundingClientRect();
      return ink.left < box.left-1 || ink.height > box.height+1;
    }).map(node=>node.textContent));
    assert.deepEqual(clipped,[],"Keep label starts and full line height at "+width+" and "+type+"% type");
    const path=header.getByRole("navigation",{name:"Workspace path"});
    if(width===844){
      assert.equal(await path.count(),0);
      assert.match(await location.getAttribute("aria-label"),/Documents.*Agreements.*Lantern hire/);
      await location.tap();
      const popup=page.getByRole("dialog",{name:"Current location"});
      const parent=button(popup,"Agreements");
      await parent.scrollIntoViewIfNeeded();
      assert.ok((await parent.boundingBox()).height>=44);
      await page.keyboard.press("Escape");
      await page.waitForFunction(()=>document.activeElement?.matches(".m-location"));
    }else{
      const parent=await button(path,"Agreements").boundingBox();
      assert.ok(parent.height>=44 && parent.width>=44);
    }
  }
  // With no active section on a wide touch screen, only the chevron
  // remains visible. The action still needs the full touch target.
  await page.goto(studio+"#northbank/tonight");
  await page.getByRole("heading",{name:"Tonight’s screenings",level:1}).waitFor();
  const target=await location.boundingBox();
  assert.ok(target.width>=44 && target.height>=44);
  await page.close();
}
async function rotateHelp(){
  const page = await sample(320,568,true);
  await page.goto(studio+"#northbank/invoice");
  await button(page,"Help").tap();
  const body=page.locator("dialog .m-help-body");
  await body.waitFor();
  await body.getByText("Touch navigation").waitFor();
  await body.evaluate(el=>el.scrollTop=el.scrollHeight);
  await settle(page);
  await page.evaluate(()=>document.documentElement.style.fontSize="200%");
  await settle(page);
  await settle(page);
  assert.ok(await body.evaluate(el=>Math.abs(el.scrollHeight-el.clientHeight-el.scrollTop)<=2),
    "Keep the Help end visible when only text size changes");
  for (const [width,height] of [[844,390],[320,568],[844,390]]) {
    await page.setViewportSize({width,height});
    await settle(page);
    assert.ok(await body.evaluate(el=>Math.abs(el.scrollHeight-el.clientHeight-el.scrollTop)<=2),
      "Help end should survive rotation "+width);
  }
  await button(page.getByRole("dialog"),"Close").tap();
  await page.close();
}
try {
  await landscapePath();
  await menus();
  await pins();
  await touchPins();
  await longList();
  await masking();
  await inspector();
  await rotateHelp();
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),"4.3 workspace checks passed");
} finally {
  await browser.close();
}
