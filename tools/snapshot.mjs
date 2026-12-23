import { readFileSync, writeFileSync, cpSync } from "node:fs";
import { createHash } from "node:crypto";

const { version } = JSON.parse(
  readFileSync("packages/design-system/package.json"),
);
const bundle = "Meridian-Source-" + version + ".tar.gz";
const hash = (path) =>
  createHash("sha256").update(readFileSync(path)).digest("hex");
const bytes = readFileSync("dist/index.html").length;
if (bytes > 2.5 * 1024 * 1024) throw Error("Studio exceeds 2.5 MiB including notices");
console.log("Standalone Studio:", bytes, "bytes");
cpSync("dist/index.html", "dist/Meridian-Studio.html");
cpSync("PORTABLE.md", "dist/PORTABLE.md");
writeFileSync(
  "dist/SHA256SUMS",
  ["Meridian-Studio.html", "PORTABLE.md", bundle]
    .map((f) => hash("dist/" + f) + "  " + f + "\n")
    .join(""),
);
