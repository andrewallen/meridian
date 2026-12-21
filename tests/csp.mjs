import { openBrowser } from "./browser.mjs";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

// The built Studio file allows its own inlined scripts by hash and nothing else.
const html = readFileSync("dist/index.html", "utf8");
const policy = html.match(
  /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/,
)[1];
const directives = Object.fromEntries(
  policy.split("; ").map((part) => {
    const [name, ...sources] = part.split(" ");
    return [name, sources];
  }),
);
const scripts = Array.from(
  html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi),
  (match) =>
    "'sha256-" + createHash("sha256").update(match[1]).digest("base64") + "'",
);
assert.ok(scripts.length > 0);
assert.deepEqual(directives["script-src"], scripts);
assert.doesNotMatch(policy, /'unsafe-eval'|'nonce-|script-src[^;]*'unsafe-inline'/);
assert.deepEqual(directives["default-src"], ["'none'"]);
assert.deepEqual(directives["connect-src"], ["'none'"]);

const browser = await openBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.context().setOffline(true);
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  // Init scripts run outside the page's policy and record every violation.
  await page.addInitScript(() => {
    window.__violations = [];
    document.addEventListener("securitypolicyviolation", (e) =>
      window.__violations.push([e.effectiveDirective, e.blockedURI]),
    );
  });
  const violations = () => page.evaluate(() => window.__violations);
  await page.goto(new URL("../dist/index.html", import.meta.url).href);
  await page.locator(".m-workspace-header").waitFor();
  const show = page.getByRole("button", { name: "Show figures", exact: true });
  if (await show.count()) await show.click();
  await page.getByRole("button", { name: "Charts", exact: true }).last().click();
  const chart = page.locator("#component-Line-and-area-chart").first();
  const slider = chart.getByRole("slider").first();
  await slider.waitFor();
  await slider.press("Home");
  const start = await slider.getAttribute("aria-valuetext");
  await slider.press("End");
  assert.notEqual(await slider.getAttribute("aria-valuetext"), start);
  await chart.getByRole("button", { name: "View data" }).click();
  await chart.getByRole("table").first().waitFor();
  assert.deepEqual(await violations(), []);
  assert.deepEqual(errors, []);

  // An injected inline script is refused and never runs.
  await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "window.__injected = true";
    document.head.append(script);
  });
  await page.waitForFunction(() => window.__violations.length > 0);
  assert.equal(await page.evaluate(() => window.__injected), undefined);
  assert.deepEqual(await violations(), [["script-src-elem", "inline"]]);
  // Inline event handlers and string evaluation are refused too. Run them in a
  // later task, since DevTools evaluation itself is exempt from the policy.
  await page.evaluate(() =>
    setTimeout(() => {
      const button = document.createElement("button");
      button.setAttribute("onclick", "window.__injected = true");
      document.body.append(button);
      button.click();
      button.remove();
      try {
        window.__eval = eval("'evaluated'");
      } catch (error) {
        window.__eval = error.name;
      }
    }),
  );
  await page.waitForFunction(() => window.__eval);
  assert.equal(await page.evaluate(() => window.__eval), "EvalError");
  assert.equal(await page.evaluate(() => window.__injected), undefined);
  assert.deepEqual(
    (await violations()).slice(1).map(([directive]) => directive).sort(),
    ["script-src", "script-src-attr"],
  );
  console.log("Studio CSP allows only its hashed script:", scripts.join(" "));
} finally {
  await browser.close();
}
