import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, rmSync } from "node:fs";

// Rebuild only the source archive in a fresh staging folder, with another time
// zone and umask, and expect the archive npm run snapshot produced, byte for byte.
const { version } = JSON.parse(
  readFileSync("packages/design-system/package.json"),
);
const archive = "dist/Meridian-Source-" + version + ".tar.gz";
const digest = () =>
  createHash("sha256").update(readFileSync(archive)).digest("hex");
const first = digest();
rmSync("dist/meridian-" + version, { recursive: true, force: true });
await new Promise((done) => setTimeout(done, 1100));
execFileSync("sh", ["-c", "umask 077 && node tools/source.mjs"], {
  env: { ...process.env, TZ: "Pacific/Chatham" },
  stdio: "inherit",
});
assert.equal(digest(), first, "Two archive builds of the same source differ");
const sums = readFileSync("dist/SHA256SUMS", "utf8");
assert.ok(sums.includes(first + "  Meridian-Source-" + version + ".tar.gz"));
// The download instructions must verify the same file they extract.
const asset = "Meridian-Source-" + version + ".tar.gz";
for (const doc of ["README.md", "PORTABLE.md", "dist/PORTABLE.md"]) {
  const source = readFileSync(doc, "utf8");
  const match = source.match(/grep -F '([^']+)' SHA256SUMS/);
  assert.equal(match?.[1], "  " + asset, doc + " checksum command");
  assert.ok(source.includes("tar -xzf " + asset + " -C meridian"), doc + " extraction");
  assert.deepEqual(sums.split("\n").filter(line => line.includes(match[1])), [first + "  " + asset]);
}
console.log("Source archive is reproducible:", first);
