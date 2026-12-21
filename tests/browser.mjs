// One way for every browser test to obtain Chromium.
//
// tests/run.mjs starts one browser server and passes its private WebSocket
// endpoint in MERIDIAN_BROWSER_ENDPOINT. A script connects to it and receives
// a browser of its own: contexts and pages it creates are visible only to its
// connection and are closed when it calls browser.close() or exits. Run alone,
// a script launches its own Chromium exactly as chromium.launch() would.
//
// MERIDIAN_CHROMIUM optionally names a Chromium executable to use instead of
// the build pinned by Playwright. Leave it unset to keep the pinned default.
import { chromium } from "playwright";

export const endpointVariable = "MERIDIAN_BROWSER_ENDPOINT";
export const executableVariable = "MERIDIAN_CHROMIUM";

// Launch options shared by a standalone script and the runner's server.
export function launchOptions() {
  const executablePath = process.env[executableVariable];
  return executablePath ? { executablePath } : {};
}

export function openBrowser() {
  const endpoint = process.env[endpointVariable];
  if (endpoint) return chromium.connect(endpoint, { timeout: 30_000 });
  return chromium.launch(launchOptions());
}
