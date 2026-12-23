import assert from "node:assert/strict";
import {statSync} from "node:fs";
import {openBrowser} from "./browser.mjs";

const sections={
  today:"today decisions activity", programme:"schedule films changes screening tonight",
  boxOffice:"sales bookings batch refunds attendance",venues:"venues availability access",
  finance:"overview statement reconciliation cash commitments invoices scenarios report order change invoice lantern-account",
  supply:"suppliers dependencies equipment orders deliveries types kit hold",
  documents:"agreements agreement running reports",
};
const targets=Object.values(sections).join(" ").split(" ");
const studio=new URL("../dist/index.html",import.meta.url);
assert.ok(statSync(studio).size<=2.5*1024*1024);
const browser=await openBrowser();
try {
  for (const [width,height,colorScheme] of [[1366,768,"light"],[320,568,"dark"]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<760,offline:true,reducedMotion:"reduce",colorScheme});
    page.setDefaultTimeout(4800);
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.on("request",req=>{if(!req.url().startsWith("file:"))errors.push(req.url())});
    const main=page.getByRole("main");
    await page.goto(studio.href+"#northbank/today");
    for (const target of targets) {
      if(target!=="today"){
        await page.evaluate(id=>{location.hash="northbank/"+id},target);
        await page.waitForFunction(()=>!!history.state?.visit);
      }
      await main.getByRole("heading",{level:1}).waitFor();
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
      const measure=await main.evaluate(el=>({
        page:document.documentElement.scrollWidth,
        overflow:el.scrollWidth-el.clientWidth,
        title:el.querySelector("h1")?.innerText,
        text:el.innerText.trim().length,
      }));
      if(process.env.MERIDIAN_PREVIEWS&&["today","statement","schedule","dependencies","cash","agreement","change"].includes(target)){
        await page.screenshot({path:process.env.MERIDIAN_PREVIEWS+"/"+target+width+".png"});
      }
      assert.ok(measure.title&&measure.text>40&&measure.page<=width+1&&measure.overflow<=1,
        target+" "+width+" "+JSON.stringify(measure));
      assert.deepEqual(errors,[],target);
    }
    await page.keyboard.press("Shift+M");
    await main.getByText("Figures hidden").waitFor();
    assert.doesNotMatch(await page.locator("body").innerText(), /After the Rain|Kit L17|PO-104|INV-208|Change 02/);
    assert.doesNotMatch(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage,history.state])),/After the Rain|PO-104|INV-208|Change 02/);
    await page.goBack();
    await main.getByText("Figures hidden").waitFor();
    assert.equal(await page.locator("main.m-workspace-main table").count(),0);
    for(const old of ["example","station-returns","finance"]){
      await page.goto(studio.href+"#"+old);
      await main.getByRole("heading",{name:"This example has moved"}).waitFor();
    }
    await page.close();
    console.log(targets.length+" festival destinations, masking, previous links and offline constraints at",width);
  }
} finally {await browser.close()}
