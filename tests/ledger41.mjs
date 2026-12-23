import assert from "node:assert/strict";
import { openBrowser } from "./browser.mjs";
import { initialFestival } from "../apps/studio/src/northbank.ts";
import { ledger, invoices, orders, cash, suppliers, termsBill, scenarios } from "../apps/studio/src/northbank-finance-model.ts";
import { evidence, defaults, exposure, reachable } from "../apps/studio/src/northbank-supply-model.ts";

const sum=(rows,key)=>rows.reduce((n,row)=>n+row[key],0);
const pounds = (row, keys) => keys.map(k=>row[k]/100);
const move=ledger("Move only");
assert.deepEqual(pounds(move.surplus,["budget","recorded","existing","forecast","impact"]),[36000,38000,26000,24800,-11200]);
assert.deepEqual(pounds(move.expenses[0],["budget","recorded","ordered","estimate","forecast"]),[18000,13000,10200,2000,25200]);
assert.deepEqual(pounds(move.venues,["recorded","ordered","estimate","forecast"]),[61000,30200,12000,103200]);
assert.deepEqual(pounds(move.costs,["recorded","ordered","estimate","forecast"]),[203000,92200,36000,331200]);
assert.equal(move.sales[2].impact,0);
assert.equal(new Set(suppliers).size,36);
assert.equal(new Set(orders.map(r=>r.id)).size,58);
assert.equal(new Set(invoices.map(r=>r.id)).size,87);
assert.equal(sum(orders,"posted"),20300000);
assert.equal(sum(orders,"outstanding"),9100000);
assert.equal(sum(invoices,"paid"),18900000);
assert.equal(sum(invoices,"balance"),1400000);
assert.equal(termsBill.lines.length,2);
assert.deepEqual(termsBill.lines.map(l=>[l.order,l.amount/100]),[["PO-106",4200],["PO-111",1800]]);
assert.equal(termsBill.balance,600000);
for(const row of invoices) {
  assert.equal(sum(row.lines,"amount"),row.amount);
  assert.equal(row.paid+row.balance,row.amount);
  for(const line of row.lines)assert.equal(orders.find(o=>o.id===line.order)?.account,row.account);
}
const expected=[[32000,12000,44000,74000],[32000,10800,42800,72800],[32000,16800,42800,72800],[32000,6800,32800,72800]];
for(const [i,scenario] of scenarios.entries()) {
  const rows=cash(scenario);
  assert.deepEqual(rows.map(r=>r.closing/100),expected[i]);
  assert.equal(rows[3].closing,4800000+ledger(scenario).surplus.forecast);
}
const links=evidence(initialFestival,defaults);
assert.equal(links.length,68);
assert.equal(new Set(links.flatMap(l=>[l.from,l.to])).size,42);
const windows=[{show:"rain",start:1020,end:1275,tickets:184},{show:"drift",start:1275,end:1425,tickets:112}];
assert.equal(exposure(links,false,[...windows,...windows]).total,296);
assert.equal(exposure(links,true,windows).total,184);
assert.equal(exposure(evidence({...initialFestival,substitute:true},defaults),false,windows).total,184);
assert.equal(exposure(evidence(initialFestival,{...defaults,time:"14 May · 11:31"}),false,windows).total,112);
assert.equal(exposure(evidence(initialFestival,{...defaults,suspend:true}),false,windows).total,296);
const limited=evidence(initialFestival,{...defaults,limited:true});
assert.equal(JSON.stringify(limited).includes("north"),false);
assert.equal(limited.some(l=>l.status==="Inferred"),false);
const traced=reachable(evidence(initialFestival,{...defaults,loop:true}),"L17",100,"Both directions");
assert.equal(new Set(traced.map(l=>l.id)).size,traced.length);
assert.ok(traced.some(l=>l.id==="R-loop"));

const browser=await openBrowser();
const studio = new URL("../dist/index.html", import.meta.url).href;
try {
  for (const [width,height,colorScheme] of [[1366,768,"light"],[390,664,"dark"]]) {
    const page=await browser.newPage({viewport:{width,height},offline:true,reducedMotion:"reduce",colorScheme,hasTouch:width<500});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const main=page.getByRole("main");
    const click=name=>main.getByRole("button",{name,exact:true}).click();
    const read=text=>main.getByText(text,{exact:true}).first().waitFor();
    const fits=async()=>{
      const [inner,outer]=await main.evaluate(e=>[e.scrollWidth-e.clientWidth,document.documentElement.scrollWidth]);
      assert.ok(inner<=1 && outer<=width,"Overflow at "+page.url());
    };
    const visit=async pageId=>{
      await page.goto(studio+"#northbank/"+pageId);
      await main.getByRole("heading",{level:1}).waitFor();
    };
    const inView=async target=>{
      await target.waitFor();
      const box=await target.boundingBox();
      const top=(await main.boundingBox()).y;
      assert.ok(box.y>=top-1 && box.y+box.height<=height,
        `${await target.innerText()} outside ${width} × ${height} at ${box.y}`);
    };
    await visit("cash");
    await read("£4,200");
    const scenario=main.getByRole("combobox",{name:"Financial scenario"});
    assert.match(await scenario.innerText(),/Venue move only/);
    assert.match(await main.innerText(), /If the supplier accepts 4 June, £16,800 remains\. That’s £1,800 above the £15,000 reserve\./);
    for(const label of ["£10,800","£32,000","+£14,000","−£35,200","£16,800","Inspect INV-208","Compare assumptions"]) {
      await inView(main.getByText(label,{exact:true}).first());
    }
    assert.equal(await main.getByRole("button",{name:"Reset table"}).count(),0);
    const timing=main.getByRole("checkbox",{name:"Missing receipt date"});
    await timing.check();
    await read("Timing unknown");
    assert.doesNotMatch(await main.innerText(),/£10,800|£16,800|£4,200/);
    await timing.uncheck();
    await read("Select Week 2");
    await click("Week 3");
    await read("Select Week 3");
    await read("Closing 4 Jun");
    await read("Week 3 close");
    await click("Inspect INV-208");
    await inView(main.getByRole("button",{name:"Agree new terms",exact:true}));
    assert.match(await main.innerText(),/PO-106 \(£4,200\) and PO-111 \(£1,800\) share one £6,000 payment/);
    await read("Week 2 · 28 May");
    await read("Week 3 · 4 June");
    await page.goBack();
    await read("Week 3 close");
    assert.match(await scenario.innerText(),/Venue move only/);
    await click("Week 2");
    await read("Select Week 2");
    await fits();
    await click("Inspect INV-208");
    await click("Agree new terms");
    await page.goBack();
    await read("£1,800");
    assert.match(await scenario.innerText(),/Venue move \+ revised invoice terms/);
    await click("Compare assumptions");
    await click("Move + new terms + late sponsorship");
    await click("Review weekly flows");
    await read("£8,200");
    await read("£6,800");
    if(width===390){
      await page.setViewportSize({width:320,height:568});
      await page.evaluate(()=>{document.documentElement.style.fontSize="200%"});
      assert.ok(await main.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      assert.ok(await scenario.evaluate(el=>el.scrollHeight<=el.clientHeight+1));
      await page.evaluate(()=>{document.documentElement.style.fontSize=""});
      await page.setViewportSize({width,height});
    }
    await visit("statement");
    await click("− Venues");
    await click("+ Venues");
    await read("£25,200");
    await read("£103,200");
    await read("−£11,200");
    await read("+£3,000");
    if(width<=390){
      const lantern=main.getByRole("listitem").filter({hasText:"Lantern"});
      assert.doesNotMatch(await lantern.innerText(),/Existing|Recorded|Budget/);
      await click("↳ Lantern");
      assert.match(await lantern.innerText(),/Budget[\s\S]*£18,000[\s\S]*Existing[\s\S]*£24,000[\s\S]*Recorded[\s\S]*£13,000/);
      await page.keyboard.press("Escape");
      await click("Show full table");
    }
    const table=main.getByRole("table",{name:"Edition statement in pounds"});
    await table.waitFor();
    assert.deepEqual(await table.getByRole("columnheader").allInnerTexts(),["Account","Forecast","Variance","Budget","Existing","Recorded"]);
    assert.match(await table.getByRole("row").filter({hasText:"Surplus"}).innerText(),/£24,800[\s\S]*−£11,200[\s\S]*£36,000[\s\S]*£26,000/);
    assert.match(await table.getByRole("row").filter({hasText:"Grants"}).innerText(),/£0/);
    await fits();
    await click("Lantern account");
    await click("Open PO-104");
    await read("£23,200");
    await visit("report");
    const action=name=>page.getByRole("button",{name,exact:true});
    if(width<=390) {
      await click("Document contents");
      await action("8 Sources").click();
      const last=main.locator('[data-part][aria-label="8 Sources"]');
      await page.waitForFunction(el=>document.activeElement===el,await last.elementHandle());
      await click("Document contents");
      const selected=action("8 Sources");
      await page.waitForFunction(el=>document.activeElement===el,await selected.elementHandle());
      assert.ok(await selected.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
      await action("6 Scenarios").click();
      await page.waitForFunction(()=>document.activeElement?.matches('[data-part][aria-label="6 Scenarios"]'));
    }
    const source=main.getByText("Inspect INV-208",{exact:true});
    await source.scrollIntoViewIfNeeded();
    const before=await main.evaluate(el=>el.scrollTop);
    const outline=main.getByRole("complementary",{name:"Document navigation"});
    const wasOpen=await outline.isVisible();
    await source.click();
    await page.getByText("Week 2 · 28 May",{exact:true}).filter({visible:true}).waitFor();
    if(width>=1366){
      assert.ok(wasOpen);
      await outline.waitFor({state:"hidden"});
      await action("Document contents").waitFor();
    }
    await action("Back to 4.1 Payment timing").click();
    await page.waitForFunction(el=>document.activeElement===el,await source.elementHandle());
    if(wasOpen)await outline.waitFor();
    assert.ok(Math.abs(before-await main.evaluate(el=>el.scrollTop))<3,"Return to the same report paragraph");
    const appendix=main.getByText("Production invoice INV-208",{exact:true});
    await appendix.click();
    await action("Back to 8 Sources").click();
    await page.waitForFunction(el=>document.activeElement===el,await appendix.elementHandle());
    await source.click();
    await action("View INV-208").click();
    await main.getByRole("heading",{level:1,name:"INV-208"}).waitFor();
    await page.goBack();
    await read("4.1 Payment timing");
    await fits();
    await visit("dependencies");
    await read("42 entities · 68 relationships");
    await inView(main.getByText("296",{exact:true}).first());
    await inView(main.getByText("E09 · 20:30 · Delivery unverified",{exact:true}).first());
    await fits();
    await click("Expand Northlight Hire");
    await main.getByText("Evidence and access scenarios",{exact:true}).first().click();
    await main.getByRole("checkbox",{name:"Restrict intermediary"}).click();
    await read("41 entities · 63 relationships");
    assert.doesNotMatch(await main.innerText(),/Northlight|42 entities|68 relationships/);
    await click("Reset view");
    await click("Focus L17");
    await inView(main.getByText("296",{exact:true}).first());
    await click("Outage impact");
    await inView(main.getByText("296",{exact:true}).first());
    assert.equal(await main.getByRole("heading",{name:"Relationship register"}).count(),0);
    if(width<=390){
      const upstream=main.getByRole("group",{name:"Suppliers",exact:true});
      const downstream=main.getByRole("group",{name:"Affected screenings",exact:true});
      assert.match(await upstream.innerText(),/Kite Projection[\s\S]*Confirmed[\s\S]*Beam Works[\s\S]*Proposed/);
      assert.match(await downstream.innerText(),/After the Rain[\s\S]*184 tickets[\s\S]*Drift[\s\S]*112 tickets/);
    }
    await main.getByRole("checkbox",{name:"Assume verified E09 delivery"}).click();
    await read("184");
    await click("Reset view");
    await read("296");
    await page.keyboard.press("Shift+m");
    await main.getByText("296",{exact:true}).first().waitFor({state:"hidden"});
    await action("Show figures").click();
    await visit("invoices");
    // The preview becomes a full record on phones too. Its status, order
    // allocation and actual settlement must still describe the same invoice.
    await click("INV-200");
    await action("View details").click();
    const settlement=page.getByRole("dialog",{name:"INV-200"});
    await settlement.getByText("PAY-400",{exact:true}).waitFor();
    const details=(await settlement.innerText()).replace(/\s+/g," ");
    assert.match(details,/Lantern · Partial.*PO-104 £6,500.*Payment PAY-400.*Paid £4,500.*Outstanding £2,000/);
    assert.ok(await settlement.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await page.keyboard.press("Escape");
    await settlement.waitFor({state:"hidden"});
    await page.waitForFunction(el=>document.activeElement===el,await action("INV-200").elementHandle());
    await click("INV-208");
    await action("View INV-208").waitFor();
    await page.keyboard.press("Escape");
    await action("View INV-208").waitFor({state:"hidden"});
    await click("INV-208");
    await action("View INV-208").click();
    await read("Week 3 · 4 June");
    await page.goBack();
    await page.waitForFunction(el=>document.activeElement===el,await action("INV-208").elementHandle());
    await visit("report");
    await source.click();
    await action("Simulate loss of festival access").click();
    const withheld=async()=>{
      await read("Festival access withdrawn");
      assert.doesNotMatch(await page.locator("body").innerText(),/INV-208|Kite Projection|Kit L17|£6,000/);
      assert.equal(await page.locator("main table, [data-md-path], .m-inspector-body:visible, dialog[open]").count(),0);
      assert.doesNotMatch(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage,history.state])),/INV-208|Kite Projection/);
    };
    await withheld();
    await page.goBack();
    await withheld();
    await page.goForward();
    await withheld();
    await visit("invoice");
    await withheld();
    await action("Hide figures").click();
    await action("Show figures").click();
    await withheld();
    await page.keyboard.press("Control+k");
    const search=page.getByRole("combobox",{name:"Search"});
    await search.fill("INV-208");
    assert.equal(await page.getByRole("option").filter({hasText:"INV-208"}).count(),0);
    await page.keyboard.press("Escape");
    await click("Reset demonstration");
    await action("Reset festival").click();
    await main.getByText(/184 tickets for 160 places/).waitFor();
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally {await browser.close()}
console.log("Reconciled Northbank ledger, invoice allocations, four cash scenarios and supply exposure on desktop and phone.");
