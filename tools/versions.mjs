// Read the existing Git history. A recorded build does not imply installation.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const rows = [
  "# Meridian version history", "",
  "Source versions in this checkout, newest first for each application. About identifies the build you have open. A commit alone does not show installation or publication.", "",
  "| Application | Version | Meridian | Commit |",
  "| --- | --- | --- | --- |",
];
for (const [name, file] of [
  ["Studio", "apps/studio/package.json"],
]) {
  let previous;
  for (const commit of git("log", "--diff-filter=AM", "--format=%H", "--", file).split("\n").filter(Boolean)) {
    const pkg = JSON.parse(git("show", commit + ":" + file));
    const pair = pkg.version + " | " + pkg.dependencies["@meridian/design-system"];
    if (pair !== previous) rows.push("| " + name + " | " + pair + " | " + commit.slice(0, 8) + " |");
    previous = pair;
  }
}
mkdirSync("dist", { recursive: true });
writeFileSync("dist/Versions.md", rows.join("\n") + "\n");
console.log(rows.join("\n"));
