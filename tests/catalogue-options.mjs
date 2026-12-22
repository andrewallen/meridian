import { openBrowser } from "./browser.mjs";
import assert from "node:assert/strict";

const browser = await openBrowser();
try {
  for (const width of [1440, 320]) {
    const page = await browser.newPage({
      offline: true,
      reducedMotion: "reduce",
      colorScheme: width === 320 ? "dark" : "light",
      viewport: { width, height: 850 },
    });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(new URL("../dist/index.html", import.meta.url).href);
    const control = (role, name) => page.getByRole(role, { name, exact: true });
    const press = (name) => control("button", name).click();
    const navigate = async (name) => {
      if (width === 320) await press("Open navigation");
      await press(name);
    };
    const sample = async (choice) => {
      await control("combobox", "Example dataset").click();
      await control("option", choice).click();
    };
    await press("Draft actions");
    await press("Remove draft");
    await press("Undo removal");
    await control("checkbox", "Lock delivery settings").click();
    assert(await control("switch", "Send updates").isDisabled());
    await press("Additional fields");
    const notes = control("textbox", "Access notes");
    assert.equal(await notes.evaluate((el) => el.tagName), "TEXTAREA");
    await notes.fill("Gate code at the harbour office\nLow tide after 14:00");
    assert.match(await notes.inputValue(), /office\nLow/);
    assert.equal(
      await notes.evaluate(
        (el) => document.getElementById(el.getAttribute("aria-describedby")).textContent,
      ),
      "Shown to the next survey team.",
    );
    const look = (field) =>
      field.evaluate((el) => {
        const { fontFamily, color, borderRadius } = getComputedStyle(el);
        return { fontFamily, color, borderRadius };
      });
    assert.deepEqual(
      await look(notes),
      await look(control("textbox", "Local name (optional)")),
    );
    assert(
      await notes.evaluate((el) => {
        const row = el.closest(".m-form-field").getBoundingClientRect();
        const box = el.getBoundingClientRect();
        return box.height >= 60 && box.right <= row.right + 1;
      }),
    );
    await navigate("Information");
    await press("Explore metric states");
    await press("Partial");
    await page.getByText("2 h longer", { exact: false }).first().waitFor();
    await press("Missing");
    const metric = page.locator("#component-Metric");
    assert.doesNotMatch(await metric.innerText(), /2 h faster/);
    assert.match(await metric.innerText(), /Overdue/);
    await press("Table examples");
    await sample("120 site checks");
    await press("Next page");
    await page.getByText("Site check · 026", { exact: true }).waitFor();
    await sample("Empty register");
    await page.getByText("No records available.").waitFor();
    await sample("Review records");
    await control("switch", "Basic table").click();
    assert.equal(await control("combobox", "Page size").count(), 0);
    await control("switch", "Separate inspect column").click();
    await control("button", "Inspect").first().click();
    await page.getByRole("dialog", { name: /Harbour project/ }).waitFor();
    await page.keyboard.press("Escape");
    await control("switch", "Only future events").click();
    await page.getByText("No dated events available.").waitFor();
    await navigate("Feedback");
    await press("Resolve a blocked submission");
    await press("Use station MP");
    await page.getByText("Submission ready").waitFor();
    await control("checkbox", "Allow retry").click();
    assert.equal(await control("button", "Retry").count(), 0);
    const states = page.locator("#component-Content-state");
    async function scenario(name) {
      await states.getByRole("combobox", { name: "Content state" }).click();
      await control("option", name).click();
    }
    for (const [state, message, recovery] of [
      ["Loading", "Loading readings…"],
      ["Empty", "No readings yet."],
      ["No matches", "No matching readings", "Clear filters"],
      ["Partial", "Provisional result", "Include late returns"],
      ["Stale", "Outdated log", "Refresh readings"],
      ["Restricted", "Access restricted"],
      ["Masked", "Readings hidden", "Show sample"],
    ]) {
      await scenario(state);
      await states.getByText(message, { exact: true }).waitFor();
      if (state === "Restricted") {
        assert.equal(await states.getByRole("button", { name: /Retry|Show sample/ }).count(), 0);
      }
      if (state === "Masked") {
        await page.keyboard.press("Shift+m");
        await states.getByText("Show figures in the workspace first.").waitFor();
        assert.equal(await control("button", recovery).count(), 0);
        await page.keyboard.press("Shift+m");
      }
      if (recovery) {
        await press(recovery);
        await states.getByText("12 readings loaded").waitFor();
      }
    }
    const notices = page.getByRole("region", { name: "Notifications" });
    const toasts = notices.locator("[data-slot=toast]");
    await press("Save preferences");
    await toasts.getByText("Email reminders on").waitFor();
    assert.equal(await toasts.getAttribute("role"), "dialog");
    assert.deepEqual(
      await toasts.evaluate((el) => {
        const style = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        return [
          Boolean(el.closest(".frame")),
          style.backgroundColor !== "rgba(0, 0, 0, 0)",
          style.borderRadius,
          box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight,
        ];
      }),
      [true, true, "10px", true],
    );
    await control("switch", "Email reminders").click();
    await toasts.waitFor({ state: "detached" });
    await press("Save preferences");
    await toasts.getByText("Email reminders off").waitFor();
    await press("Send test reminder");
    await toasts.getByText("Email reminders off").waitFor({ state: "detached" });
    await toasts.getByText("Test reminder not sent").waitFor();
    assert.equal(await toasts.count(), 1);
    assert.equal(await toasts.getAttribute("role"), "alertdialog");
    if (width === 1440) {
      await toasts.waitFor({ state: "detached", timeout: 8000 });
    } else {
      // F6 moves focus to the region, which exposes the close control.
      await page.keyboard.press("F6");
      await notices.getByRole("button", { name: "Close toast" }).press("Enter");
      await toasts.waitFor({ state: "detached" });
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width, "catalogue options passed");
  }
} finally {
  await browser.close();
}
