import { build } from "esbuild";
import { openBrowser } from "./browser.mjs";
import assert from "node:assert/strict";

// Exercise all presentations with the same sparse series, without a Studio fixture.
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: "tsx",
    contents: `
      import { createRoot } from "react-dom/client";
      import { Trend } from "./packages/design-system/src/components";
      const root = createRoot(document.querySelector("main"));
      const series = { labels: ["A", "B", "C", "D", "E"], values: [-3, 0, null, NaN, 7], base: 2,
        period: "2026", unit: "months", format: n => n + " units" };
      window.show = (variant, concealed = false, fill) => root.render(
        <Trend key={variant} variant={variant} series={series} fill={fill} concealed={concealed} tableLabel="Samples" />
      );
    `,
  },
  jsx: "automatic",
  bundle: true,
  write: false,
  minify: true,
});
const browser = await openBrowser();
try {
  const page = await browser.newPage({ offline: true });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(3000);
  await page.setContent(
    "<style>.plot,.m-trend{height:180px}</style><main></main>",
  );
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  for (const variant of [undefined, "default", "analytical", "interactive", "compact"]) {
    await page.evaluate((v) => window.show(v), variant);
    if (variant === "compact") {
      const img = page.getByRole("img", { name: "Samples" });
      await img.waitFor();
      assert.equal(
        await img.getAttribute("aria-description"),
        "-3 units, 0 units, Missing, Missing, 7 units · Reference 2 units",
      );
    } else {
      const cursor = page.getByRole("slider");
      await cursor.press("Home");
      await cursor.press("ArrowRight");
      assert.match(await cursor.getAttribute("aria-valuetext"), /B .*0 units/);
      await cursor.press("ArrowRight");
      assert.match(await cursor.getAttribute("aria-valuetext"), /C .*Missing/);
      await page.locator(".m-engine svg").waitFor({ state: "attached" });
      assert.equal(await page.locator("svg linearGradient").count(), 0);
      // Shading requires an explicit choice and leaves readings unaltered.
      await page.evaluate(v => window.show(v, false, true), variant);
      await page.locator("svg linearGradient").waitFor({ state: "attached" });
      await page.getByRole("button", { name: "View data" }).click();
      const rows = page.getByRole("table", { name: "Samples" });
      await rows.waitFor();
      assert.deepEqual(
        await rows.locator("tbody td:nth-child(2)").allTextContents(),
        ["-3 units", "0 units", "Missing", "Missing", "7 units"],
      );
      await page.getByRole("button", { name: "View chart" }).click();
    }
    await page.evaluate((v) => window.show(v, true), variant);
    await page.getByText("Trend hidden while masking is on.").waitFor();
    assert.doesNotMatch(await page.locator("main").innerHTML(), /units/);
    // No geometry, point controls or data routes remain on the concealed view.
    assert.equal(await page.locator("main :is(svg, table, button, input)").count(), 0);
  }
  assert.deepEqual(errors, []);
  console.log(
    "Trend variants passed keyboard, gaps, formatting and masking checks",
  );
} finally {
  await browser.close();
}
