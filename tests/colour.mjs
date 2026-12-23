import assert from "node:assert/strict";
import { openBrowser } from "./browser.mjs";

const browser = await openBrowser();
try {
  for (const colorScheme of ["light", "dark"]) {
    const accents = new Set();
    let baseline;
    for (const palette of [
      "Indigo",
      "Teal",
      "Blue",
      "Violet",
      "Navy",
      "Forest",
    ]) {
      const page = await browser.newPage({
        colorScheme,
        offline: true,
        reducedMotion: "reduce",
        viewport: { width: 1440, height: 900 },
      });
      page.setDefaultTimeout(4500);
      await page.addInitScript((palette) => {
        localStorage.setItem("meridian-studio", JSON.stringify({ palette }));
      }, palette);
      const url = new URL("../dist/compat/apps/studio/dist/index.html", import.meta.url)
        .href;
      await page.goto(url);
      await page
        .locator('.frame[data-palette="' + palette + '"]')
        .first()
        .waitFor();
      const style = (selector, property = "color") =>
        page
          .locator(selector)
          .first()
          .evaluate((el, key) => getComputedStyle(el)[key], property);
      const accent = await style("main button.primary", "backgroundColor");
      assert.equal(await style(".m-nav-identity .mark"), "rgb(245, 248, 255)");
      assert.equal(await style(".m-nav-dock", "backgroundColor"),
        colorScheme === "dark" ? "rgb(9, 19, 34)" : "rgb(13, 27, 50)");
      accents.add(accent);
      const paletteValue = await page.locator(".frame").first().evaluate(el =>
        getComputedStyle(el).getPropertyValue("--accent").trim());
      assert.equal(accent, "rgb(" + paletteValue.slice(1).match(/../g).map(part => parseInt(part, 16)).join(", ") + ")");
      assert.notEqual(await style(".m-action-footer button.text"), accent);
      await page.locator("button[data-bookmark]").first().click();
      assert.equal(
        await style("button[data-bookmark][aria-pressed=true] svg"),
        accent,
      );
      await page.goto(url + "#example");
      await page.locator("#returns .status").first().waitFor();
      const record = "#returns button[data-record-preview]";
      const muted =
        colorScheme === "dark" ? "rgb(173, 187, 204)" : "rgb(83, 98, 116)";
      for (const target of [record, "#register button[data-record-preview]", ".m-event-open"]) {
        const cue = target + ' > svg[aria-hidden="true"]';
        assert.equal(await page.locator(target).first().locator("svg").count(), 1);
        assert.equal(await style(target, "textDecorationLine"), "none");
        assert.notEqual(await style(target), accent);
        assert.equal(await style(cue), muted);
        assert.equal(await style(cue, "width"), "14px");
        assert.equal(await style(cue, "height"), "14px");
        assert.equal(await style(target, "columnGap"), "5px");
      }
      for (const section of ["#returns", "#register"]) {
        const edges = await page.locator(section + " td button[data-record-preview] > svg")
          .evaluateAll(icons => icons.map(icon => icon.getBoundingClientRect().right));
        assert.ok(edges.length > 1);
        assert.ok(Math.max(...edges) - Math.min(...edges) < 1, section);
      }
      assert.equal(await style("#returns .status[data-quiet]"), muted);
      const colours = [
        await style("#returns .status.info"),
        await style("#returns .status.review"),
        await style('#samples .m-engine path[stroke="var(--series-1)"]', "stroke"),
        await style('#analysis .m-engine path[fill="var(--series-1)"]', "fill"),
        await style('#analysis .m-engine path[fill="var(--series-2)"]', "fill"),
      ];
      await page
        .getByRole("button", { name: "Material shares", exact: true })
        .click();
      await page.locator(".alloc-seg").first().waitFor();
      colours.push(
        await style('.m-allocation .m-engine path[fill="var(--series-1)"]', "fill"),
        await style('.m-allocation .m-engine path[fill="var(--series-3)"]', "fill"),
      );
      assert.equal(colours[2], colours[3]);
      assert.equal(colours[2], colours[5]);
      assert.equal(new Set(colours.slice(3)).size, 3);
      baseline ??= colours;
      assert.deepEqual(colours, baseline, palette);
      await page.close();
    }
    assert.equal(accents.size, 6);
    console.log(colorScheme, "all six accents passed");
  }
} finally {
  await browser.close();
}
