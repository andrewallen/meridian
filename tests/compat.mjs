// Compile the unmodified 4.0 Studio application against the candidate package.
// Its former journeys remain executable compatibility tests, never shipped pages.
import {execFileSync} from "node:child_process";
import {mkdirSync} from "node:fs";
import {resolve} from "node:path";

const commit = "57b8aac55f2dcb433c81b5f164db6148cf428f60";
const target = "dist/compat";
mkdirSync(target, {recursive:true});
const input = execFileSync("git", ["archive", commit, "apps/studio","tsconfig.json"], {maxBuffer: 5_000_000});
execFileSync("tar", ["-xf", "-", "-C", target], {input});
const cwd = resolve(target,"apps/studio");
for (const [tool,...args] of [["typescript/bin/tsc"],["vite/bin/vite.js","build"]]) {
  execFileSync(process.execPath, [resolve("node_modules",tool), ...args], {cwd,stdio:"inherit"});
}
