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
    await visit("cash");
    await read("£4,200");
    await read("Select Week 2");
    await click("Week 3");
    await read("Select Week 3");
    await click("Week 2");
    await read("Select Week 2");
    await fits();
    await click("Inspect INV-208");
    await click("Agree new terms");
    await page.goBack();
    await read("£1,800");
    await click("Compare assumptions");
    await click("Late receipt");
    await click("Review weekly flows");
    await read("£8,200");
    await visit("statement");
    await click("− Venues");
    await click("+ Venues");
    await read("£25,200");
    await fits();
    await click("Lantern account");
    await click("Open PO-104");
    await read("£23,200");
    await visit("report");
    await main.getByText("Inspect INV-208",{exact:true}).click();
    await main.getByRole("heading",{level:1,name:"INV-208"}).waitFor();
    await page.goBack();
    await read("4.1 Payment timing");
    await fits();
    await visit("dependencies");
    await read("42 entities · 68 relationships");
    await fits();
    await click("Expand Northlight Hire");
    await main.getByText("Evidence and access scenarios",{exact:true}).first().click();
    await main.getByRole("checkbox",{name:"Restrict intermediary"}).click();
    await read("41 entities · 63 relationships");
    assert.doesNotMatch(await main.innerText(),/Northlight|42 entities|68 relationships/);
    await click("Reset view");
    await click("Focus L17");
    await click("Outage impact");
    await read("296");
    await main.getByRole("checkbox",{name:"Assume verified E09 delivery"}).click();
    await read("184");
    await click("Reset view");
    await read("296");
    await page.keyboard.press("Shift+m");
    await main.getByText("296",{exact:true}).first().waitFor({state:"hidden"});
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally {await browser.close()}
console.log("Reconciled Northbank ledger, invoice allocations, four cash scenarios and supply exposure on desktop and phone.");
