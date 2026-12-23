import assert from "node:assert/strict";
import { openBrowser } from "./browser.mjs";
import {
  buildBookings, agreements, decide, films, rooms, schedule, unsavedRequest, venues,
} from "../apps/studio/src/northbank-data.ts";
import { initialFestival } from "../apps/studio/src/northbank.ts";

const bookings = buildBookings();
const shows = schedule(false);
const active = bookings.filter(b => !b.refunded);
const sum = (rows, key) => rows.reduce((n, b) => n + b[key], 0);
for (const [rows, count] of [[shows,96], [bookings,7400], [agreements,24], [films,54]]) {
  assert.equal(rows.length, count);
  assert.equal(new Set(rows.map(r => r.id)).size, count);
}
assert.equal(rooms.length, 12);
assert.equal(venues.length, 6);
assert.equal(new Set(shows.map(s => s.day)).size, 10);
assert.equal(sum(active, "quantity"), 12000);
assert.equal(sum(bookings, "amount"), 150000);
assert.equal(sum(active, "amount"), 144000);
assert.equal(sum(active.filter(b => b.batch === "B-14"), "amount"), 12000);
for (const show of shows) {
  assert.equal(sum(active.filter(b => b.screening.id === show.id), "quantity"), show.tickets);
}
assert.equal(decide(initialFestival, "submit"), initialFestival);
const valid = { ...unsavedRequest, proposal: { ...unsavedRequest.proposal, reviewer: "Sam" } };
const submitted = decide({ ...initialFestival, request:valid }, "submit");
assert.equal(submitted.request.status, "Submitted");
const ready = { ...submitted, confirmed:true, terms:true };
for (const blocked of [submitted, { ...ready, expired:true }, { ...ready, terms:false },
  { ...ready, confirmed:false }, { ...ready, request:{ ...ready.request, authorised:false } }]) {
  assert.equal(decide(blocked, "approve"), blocked);
}
const rejected = decide({ ...ready, request:{ ...ready.request, decision:"Wrong room" } }, "reject");
assert.equal(rejected.request.status, "Rejected");
assert.equal(decide(rejected, "approve"), rejected);
const approved = decide(ready, "approve");
assert.equal(approved.approved, true);
assert.equal(decide(approved, "approve"), approved);
assert.deepEqual(schedule(true).filter(s => s.venue.name === "Lantern" && s.day === 0).map(s => s.time),
  ["15:15","19:30","21:45"]);

const browser = await openBrowser();
const studio = new URL("../dist/index.html", import.meta.url).href;
try {
  for (const [width,height,colorScheme] of [[1366,768,"light"], [390,664,"dark"]]) {
    const page = await browser.newPage({ viewport:{width,height}, colorScheme, hasTouch:width<500,
      offline:true, reducedMotion:"reduce" });
    const errors = [];
    page.on("pageerror", e=>errors.push(e.message));
    page.setDefaultTimeout(5000);
    const main = page.getByRole("main");
    const button = (name,root=main) => root.getByRole("button",{name,exact:true});
    const click = (name,root) => button(name,root).click();
    const check = name => main.getByRole("checkbox",{name,exact:true}).click();
    const heading = name => main.getByRole("heading",{name,exact:true,level:1}).waitFor();
    const fits = async () => {
      const dims = await main.evaluate(e => [e.clientWidth,e.scrollWidth, document.documentElement.scrollWidth]);
      assert.ok(dims[1] <= dims[0]+1 && dims[2] <= width, JSON.stringify(dims));
    };
    await page.goto(studio+"#northbank/today");
    const response = async name => {
      await main.getByRole("combobox", { name:"Schedule response" }).click();
      await page.getByRole("option", { name, exact:true }).click();
    };
    await click("Tonight’s screenings");
    await heading("Tonight’s screenings");
    await main.getByText("Fri 14 May 2027 · From 18:00",{exact:true}).waitFor();
    await button("All 4 tonight").waitFor();
    assert.match(await main.innerText(),/18:00[\s\S]*19:30[\s\S]*20:00[\s\S]*21:45/);
    assert.doesNotMatch(await main.innerText(),/Paper City|Far Shore|All 8 screenings/);
    const filter=main.getByRole("searchbox",{name:"Filter Screenings"});
    await filter.fill("Paper City");
    await main.getByText("0 of 4 records").waitFor();
    await click("Clear filters");
    await filter.fill("Rain");
    await main.getByText("1 of 4 records").waitFor();
    await click("After the Rain");
    await click("View screening",page);
    await heading("After the Rain");
    await page.goBack();
    await heading("Tonight’s screenings");
    assert.equal(await filter.inputValue(),"Rain");
    await button("All 4 tonight").waitFor();
    await page.waitForFunction(el=>document.activeElement===el,await button("After the Rain").elementHandle());
    await click("Try other data states");
    await response("One screening");
    await button("1 tonight").waitFor();
    await main.getByText("1 record",{exact:true}).waitFor();
    await response("Partial");
    await button("3 known tonight").waitFor();
    assert.doesNotMatch(await main.innerText(), /Night Bus|All 4 tonight/);
    await response("Missing start time");
    await button("3 known tonight").waitFor();
    assert.doesNotMatch(await main.innerText(), /Drift|21:45|All 4 tonight/);
    await response("Ready");
    await button("All 4 tonight").waitFor();
    await fits();
    await page.goBack();
    await heading("Today");
    await click("Open schedule");
    await button("All 8 screenings").waitFor();
    await click("Try other data states");
    await response("Missing start time");
    await button("All 8 screenings").waitFor();
    await main.getByText("Time unknown",{exact:true}).waitFor();
    assert.doesNotMatch(await main.innerText(), /21:45/);
    await response("Partial");
    await main.getByText("Partial schedule").waitFor();
    assert.doesNotMatch(await main.innerText(), /Night Bus/);
    await response("Access denied");
    assert.doesNotMatch(await main.innerText(), /After the Rain|Paper City|24 short/);
    await response("Error");
    await click("Retry");
    await click("After the Rain");
    await click("View screening",page);
    await heading("After the Rain");
    await page.goBack();
    await heading("Schedule");
    await page.goBack();
    await heading("Today");
    await click("Review venue change");
    await heading("After the Rain");
    await click("Find another room");
    await click("Read Lantern hire");
    await heading("Lantern hire");
    await click("Compare revisions");
    const comparison = main.getByRole("region",{name:"Changes to projection terms"});
    await comparison.waitFor();
    const wording = () => comparison.locator(".m-revision-pair > div").evaluateAll(parts =>
      parts.map(part => {
        const text = part.cloneNode(true);
        text.querySelectorAll(".sr-only").forEach(node => node.remove());
        return text.textContent;
      }));
    assert.doesNotMatch(await comparison.innerText(), /@@|No newline at end of file|Unified/);
    assert.match(await comparison.locator("del").first().innerText(),/includes/);
    assert.match(await comparison.locator("ins").first().innerText(),/excludes/);
    const columns = await comparison.locator(".m-revision-pair > div").evaluateAll(parts =>
      parts.map(part=>part.getBoundingClientRect().top));
    assert.equal(columns[0]===columns[1],width>500);
    await fits();
    await click("Next change");
    const setup = await wording();
    assert.match(setup[0],/Revision 2 · 7 May.*Setup starts at 17:30/);
    assert.match(setup[1],/Revision 3 · 14 May.*Setup starts at 17:00/);
    assert.match(setup[1], /Complete alignment/);
    await click("Changes only");
    assert.doesNotMatch(await comparison.innerText(), /Complete alignment/);
    await click("Previous change");
    await click("Inspect H-17");
    await page.waitForFunction(() => location.hash.endsWith("/equipment"));
    if (width < 500) await page.setViewportSize({width:844,height:390});
    await page.goBack();
    await heading("Lantern hire");
    if (width < 500) await page.setViewportSize({width,height});
    assert.equal(await button("Changes only").getAttribute("aria-pressed"),"true");
    assert.match(await comparison.innerText(), /4.2 Equipment/);
    assert.match((await wording())[1], /excludes projection equipment/);
    await page.waitForFunction(el=>document.activeElement===el,await button("Inspect H-17").elementHandle());
    await fits();
    await page.goBack();
    await heading("Availability");
    await click("Review Change 02");
    await heading("Change 02");
    await click("Submit for review");
    await main.getByText("Enter a reviewer before submitting.").waitFor();
    assert.ok(await main.getByRole("textbox",{name:"Reviewer"}).evaluate(el=>el===document.activeElement));
    await click("Save draft");
    const reviewer = main.getByRole("textbox",{name:"Reviewer"});
    await reviewer.fill("Avery");
    await click("View PO-104");
    await click("Keep editing",page);
    assert.equal(await reviewer.inputValue(),"Avery");
    await click("Test draft recovery");
    await check("Simulate save failure");
    await click("Save draft");
    await click("Retry");
    await click("Submit for review");
    await main.getByRole("textbox",{name:"Decision reason"}).fill("Missing terms");
    await click("Return for changes");
    await click("Resubmit");
    assert.equal(await button("Approve move").isDisabled(),true);
    await check("H-17 confirmed for 17:00–21:15");
    await check("Signed terms for INV-208 · Week 3");
    await click("Test approval conditions");
    await check("Reviewer has approval authority");
    assert.equal(await button("Approve move").isDisabled(),true);
    await check("Reviewer has approval authority");
    await check("Simulate hold expiry");
    assert.equal(await button("Approve move").isDisabled(),true);
    await check("Simulate hold expiry");
    await check("H-17 confirmed for 17:00–21:15");
    await fits();
    await click("Approve move");
    await click("Confirm move",page);
    await click("View screening");
    await heading("After the Rain");
    await main.getByText(/36 spare places/).waitFor();
    await click("View bookings");
    await heading("Bookings");
    await fits();
    if(width===1366) {
      const rows=await main.locator("tbody tr").evaluateAll(items=>items.map(row=>({
        bottom:row.getBoundingClientRect().bottom,
        actionable:!!row.querySelector("button[data-record-preview]"),
      })));
      assert.equal(rows.length,10);
      assert.ok(rows.every(row=>row.actionable&&row.bottom<=height));
    }
    await click("B-0001");
    await click("View screening", page);
    await click("Change 02");
    await click("Reset demonstration");
    await click("Reset festival",page);
    await heading("Today");
    await main.getByText(/184 tickets for 160 places/).waitFor();
    await click("Tonight’s screenings");
    await button("All 4 tonight").waitFor();
    await page.keyboard.press("Shift+m");
    await button("All 4 tonight").waitFor({state:"hidden"});
    assert.doesNotMatch(await page.locator("body").innerText(),/After the Rain|4 records|All 4 tonight|24 short/);
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log("Northbank fixture totals, evidence, approval, simulated recovery, re-entry and reset verified.");
