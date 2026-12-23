import assert from "node:assert/strict";
import { openBrowser } from "./browser.mjs";

const browser = await openBrowser();
try {
  for (const [hash, width] of [
    ["charts", 1440],
    ["example", 320],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height: 860 },
      colorScheme: width === 320 ? "dark" : "light",
      offline: true,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      new URL("../dist/compat/apps/studio/dist/index.html#" + hash, import.meta.url).href,
    );
    const survey = hash === "example";
    const click = (host, name) =>
      host.getByRole("button", { name, exact: true }).click();
    async function open(component, view, id = "processing") {
      const host = page.locator(survey ? "#" + id : "#component-" + component);
      if (survey && id === "processing") await click(host, view);
      if (survey && id === "analysis") await click(host, "Monthly materials");
      await click(host, "Explore " + view.toLowerCase() + " scenarios");
      const group = host.getByRole("radiogroup", { name: view + " scenario" });
      return {
        host,
        choose: async (name) => {
          await group.getByRole("radio", { name, exact: true }).click();
          await host.evaluate(
            () =>
              new Promise((done) =>
                requestAnimationFrame(() => requestAnimationFrame(done)),
              ),
          );
          assert(
            await host.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
            view + " " + name + " overflow at " + width,
          );
        },
      };
    }
    {
      const { host, choose } = await open("Bar-chart", "Materials", "analysis");
      await choose("Seasonal targets");
      await click(host, "View data");
      assert.match(
        await host.locator("table:visible").innerText(),
        /Seasonal plan/,
      );
      await choose("Difference from plan");
      await click(host, "View data");
      assert.match(await host.locator("table:visible").innerText(), /-16/);
    }
    {
      const { host, choose } = await open("Target-bar", "Performance");
      for (const name of [
        "On plan",
        "Above plan",
        "Awaiting count",
        "No forecast",
        "Signed variance",
      ]) {
        await choose(name);
        const plot = host.locator(".m-target-track:visible");
        const actual = plot.locator("svg path[fill='var(--series-1)']");
        const forecast = plot.locator("svg path[fill='var(--paper)']");
        assert.equal(await actual.count(), Number(name !== "Awaiting count"), name);
        assert.equal(await forecast.count(), Number(name !== "No forecast"), name);
        const target = plot.locator("svg path[stroke='var(--ink)'][fill=none]");
        assert.equal(await target.count(), 1, "The target survives missing values");
        if (name === "Signed variance") {
          const bar = await actual.boundingBox();
          const line = await target.boundingBox();
          assert.ok(bar.width > 0 && Math.abs(bar.x + bar.width - line.x) < 2,
            "Negative actual extends to the left of zero");
        }
      }
      assert.match(await host.innerText(), /55 below plan/);
    }
    {
      const { host, choose } = await open("Waterfall-chart", "Reconciliation");
      await choose("Late delivery");
      await choose("Missing adjustment");
      const labels = await host.locator(".m-flow:visible .m-engine svg text").allTextContents();
      assert.equal(labels.filter(label => label === "Unknown").length, 2,
        "Unknown balances stay unknown until the recount");
      assert.ok(labels.includes("213"), "Recount restores the balance");
      await click(host, "View data");
      const table = host.locator("table:visible");
      assert.match(await table.innerText(), /Pending[^\n]*Unknown/);
      assert.match(await table.innerText(), /Recount[^\n]*213/);
    }
    {
      const { host, choose } = await open("Sankey-diagram", "Flow");
      await choose("Batch annotations");
      assert.match(await host.innerText(), /batch count/);
    }
    {
      const { host, choose } = await open("Scatter-plot", "Turnaround");
      await choose("Group by workload");
      await click(host, "View data");
      assert.match(await host.locator("table:visible").innerText(), /Under 27/);
      await choose("Missing sample size");
      assert.match(
        await host.locator("table:visible").innerText(),
        /Dec[^\n]*Missing/,
      );
      await click(host, "View chart");
      await choose("Time target only");
      await choose("No observations");
      await host.getByText("No observations.", { exact: true }).waitFor();
    }
    {
      const { host, choose } = await open("Matrix", "Coverage", "stations");
      const matrixScope = survey
        ? host.locator("section").filter({ has: page.locator('[data-chart="matrix"]') })
        : host;
      await choose("Incomplete reports");
      const labels = await matrixScope.locator(".m-matrix-plot svg text").allTextContents();
      for (const label of ["Unknown", "—", "None", "0"])
        assert.ok(labels.includes(label), "Heatmap must display " + label);
      await click(matrixScope, "View data");
      const matrix = host.locator(".m-flow-matrix");
      assert.match(await matrix.innerText(), /Unknown/);
      assert.match(await matrix.innerText(), /None/);
      await choose("Without totals");
      assert.doesNotMatch(await matrix.innerText(), /Returns/);
      await choose("Return rates");
      assert.match(await matrix.innerText(), /100%/);
      await click(matrixScope, "View chart");
      await host.locator(".m-matrix-plot .m-engine svg").waitFor();
    }
    if (!survey) {
      const allocation = page.locator("#component-Allocation-bar");
      const track = await allocation.locator(".alloc-bar").boundingBox();
      for (const [series, share] of [[1, .3], [3, .7]]) {
        const piece = await allocation.locator(`svg path[fill='var(--series-${series})']`).boundingBox();
        assert.ok(Math.abs(piece.width - share * track.width) < 1);
      }
      for (const choice of ["Zero total", "Negative"]) {
        await click(allocation, choice);
        assert.equal(await allocation.locator(".m-engine").count(), 0);
      }
      const interval = page.locator("#component-Range-bar");
      for (const [choice, start, end] of [["Window", .2, .75], ["Point event", .45, .45], ["Clipped", .85, 1]]) {
        await interval.getByRole("combobox").click();
        await page.getByRole("option", {name:choice, exact:true}).click();
        const track = await interval.locator(".m-interval-track").boundingBox();
        const segment = await interval.locator("svg path[fill='var(--series-1)']").boundingBox();
        const middle = (segment.x - track.x + segment.width / 2) / track.width;
        assert.ok(Math.abs(middle - (start + end) / 2) < .005, choice);
        if (start !== end) assert.ok(Math.abs(segment.width / track.width - (end - start)) < .005, choice);
      }
      // The inline variant must occupy its own row. An absolutely positioned
      // mark used to cover the entire specimen and block unrelated clicks.
      await click(interval, "Defaults and usage");
      const inline = interval.locator("[data-example] .m-interval-inline");
      const bounds = await inline.boundingBox();
      assert(bounds.height > 0 && bounds.height <= 20, "inline range is contained");
      await click(interval, "Read source");
      await interval.getByRole("textbox", { name: "src/main.tsx" }).waitFor();
      await click(interval, "Defaults and usage");
      const diagram = page.locator("#component-Relationship-diagram");
      await diagram.getByRole("checkbox").click();
      await diagram.getByRole("button", {name:/West/}).press("Enter");
      assert.equal(await diagram.getByRole("button", {name:/West/}).getAttribute("aria-pressed"), "true");
      assert.equal(await diagram.locator(".onto-node").count(), 6);
      assert.match(await diagram.innerText(), /Showing 6 of 8/);
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(hash, "chart scenarios passed");
  }
} finally {
  await browser.close();
}
