// Run the test chain in a fixed order against one shared Chromium.
//
// Steps run one at a time and the chain stops at the first failure. Browser
// steps connect to a single browser server through tests/browser.mjs; each
// still opens and closes its own contexts, and anything a step leaves open is
// closed when its connection ends. The server listens on 127.0.0.1 behind an
// unguessable path and is closed when the chain passes, fails, times out or is
// interrupted. Steps are listed here explicitly: nothing is discovered.
//
//   node tests/run.mjs                 run every step
//   node tests/run.mjs studio privacy  run only the named steps, in list order
//
// MERIDIAN_CHROMIUM selects a Chromium executable (see tests/browser.mjs).
// MERIDIAN_STEP_TIMEOUT sets the limit for one step in seconds (default 600).
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import { endpointVariable, launchOptions } from "./browser.mjs";

const node = (script) => [process.execPath, [script]];
const npm = (...args) =>
  process.env.npm_execpath
    ? [process.execPath, [process.env.npm_execpath, ...args]]
    : [process.platform === "win32" ? "npm.cmd" : "npm", args];

// name, command, whether it needs the shared browser
const steps = [
  ["boundaries", node("tests/boundaries.mjs"), false],
  ["snapshot", npm("run", "snapshot"), false],
  ["reproducible", node("tests/reproducible.mjs"), false],
  ["consumer-check", node("tests/consumer-check.mjs"), false],
  ["compat", node("tests/compat.mjs"), false],
  ["shell41", node("tests/shell41.mjs"), true],
  ["relationships43", node("tests/relationships43.mjs"), true],
  ["workspace43", node("tests/workspace43.mjs"), true],
  ["festival41", node("tests/festival41.mjs"), true],
  ["ledger41", node("tests/ledger41.mjs"), true],
  ["northbank", node("tests/northbank.mjs"), true],
  ["starter", node("tests/starter.mjs"), true],
  ["journey", node("tests/journey.mjs"), true],
  ["navigation-v4", node("tests/navigation-v4.mjs"), true],
  ["evidence-v4", node("tests/evidence-v4.mjs"), true],
  ["catalogue-usage", node("tests/catalogue-usage.mjs"), true],
  ["studio", node("tests/studio.mjs"), true],
  ["csp", node("tests/csp.mjs"), true],
  ["gallery", node("tests/gallery.mjs"), true],
  ["workspace-options", node("tests/workspace-options.mjs"), true],
  ["catalogue-options", node("tests/catalogue-options.mjs"), true],
  ["survey-options", node("tests/survey-options.mjs"), true],
  ["variants", node("tests/variants.mjs"), true],
  ["moonlight", node("tests/moonlight.mjs"), true],
  ["exploration", node("tests/exploration.mjs"), true],
  ["linked", node("tests/linked.mjs"), true],
  ["finance", node("tests/finance.mjs"), true],
  ["unfold", node("tests/unfold.mjs"), true],
  ["chart-series", node("tests/chart-series.mjs"), true],
  ["colour", node("tests/colour.mjs"), true],
  ["consumer-core", node("tests/consumer-core.mjs"), true],
  ["about", node("tests/about.mjs"), true],
  ["information", node("tests/information.mjs"), true],
  ["privacy", node("tests/privacy.mjs"), true],
  ["performance", node("tests/performance.mjs"), true],
].map(([name, [command, args], browser]) => ({ name, command, args, browser }));

const requested = process.argv.slice(2);
const unknown = requested.filter((name) => !steps.some((s) => s.name === name));
if (unknown.length) {
  console.error("Unknown step: " + unknown.join(", "));
  console.error("Steps: " + steps.map((s) => s.name).join(", "));
  process.exit(2);
}
const plan = requested.length
  ? steps.filter((s) => requested.includes(s.name))
  : steps;

const limit = Number(process.env.MERIDIAN_STEP_TIMEOUT || 600) * 1000;
const seconds = (since) => ((performance.now() - since) / 1000).toFixed(1) + "s";

let server;
let child;
let stopping = false;
const results = [];

async function closeServer() {
  const current = server;
  server = undefined;
  if (current) await current.close().catch(() => current.kill());
}

function stopChild(signal = "SIGTERM") {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  child.kill(signal);
  const target = child;
  setTimeout(() => target.exitCode === null && target.kill("SIGKILL"), 5000).unref();
}

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"])
  process.on(signal, async () => {
    if (stopping) return;
    stopping = true;
    console.error("\nInterrupted by " + signal + "; stopping");
    stopChild(signal === "SIGINT" ? "SIGINT" : "SIGTERM");
    await closeServer();
    process.exit(128 + ({ SIGHUP: 1, SIGINT: 2, SIGTERM: 15 })[signal]);
  });
process.on("exit", () => {
  stopChild("SIGKILL");
  server?.kill(); // synchronous last resort if an exception escaped
});

function run(step, env) {
  return new Promise((done) => {
    child = spawn(step.command, step.args, { stdio: "inherit", env });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      console.error(step.name + " exceeded " + limit / 1000 + "s; stopping it");
      stopChild();
    }, limit);
    child.on("error", (error) => {
      clearTimeout(timer);
      done({ ok: false, reason: error.message });
    });
    child.on("exit", (code, signal) => {
      clearTimeout(timer);
      if (timedOut) done({ ok: false, reason: "timed out" });
      else if (code === 0) done({ ok: true });
      else done({ ok: false, reason: signal ? "signal " + signal : "exit code " + code });
    });
  });
}

const started = performance.now();
let failed;
try {
  for (const [index, step] of plan.entries()) {
    const env = { ...process.env };
    delete env[endpointVariable];
    if (step.browser) {
      try {
        server ??= await chromium.launchServer({ ...launchOptions(), host: "127.0.0.1" });
      } catch (error) {
        console.error(error);
        failed = { name: "launching Chromium" };
        break;
      }
      env[endpointVariable] = server.wsEndpoint();
    }
    console.log(`\n▶ [${index + 1}/${plan.length}] ${step.name}`);
    const since = performance.now();
    const result = await run(step, env);
    child = undefined;
    results.push({ name: step.name, time: seconds(since), ...result });
    if (stopping) {
      failed = { name: step.name + " (interrupted)" };
      break;
    }
    console.log(`${result.ok ? "✓" : "✗"} ${step.name} ${result.ok ? "passed" : "failed: " + result.reason} in ${seconds(since)}`);
    if (!result.ok) {
      failed = step;
      break;
    }
  }
} finally {
  await closeServer();
}

console.log("\nSummary");
for (const r of results) console.log(`  ${r.ok ? "✓" : "✗"} ${r.name.padEnd(20)} ${r.time}`);
const skipped = plan.slice(results.length).map((s) => s.name);
if (skipped.length) console.log("  not run: " + skipped.join(", "));
console.log(`${failed ? "Failed at " + failed.name : "All " + plan.length + " steps passed"} in ${seconds(started)}`);
process.exitCode = failed ? 1 : 0;
