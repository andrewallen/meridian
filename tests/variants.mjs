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
      new URL("../dist/index.html#" + hash, import.meta.url).href,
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
      ])
        await choose(name);
      assert.match(await host.innerText(), /55 below plan/);
    }
    {
      const { host, choose } = await open("Waterfall-chart", "Reconciliation");
      await choose("Late delivery");
      await choose("Missing adjustment");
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
    assert.deepEqual(errors, []);
    await page.close();
    console.log(hash, "chart scenarios passed");
  }
} finally {
  await browser.close();
}
