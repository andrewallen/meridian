// Run once from a new consumer root, with the verified archive in meridian/.
import { readFileSync, writeFileSync, existsSync, mkdirSync, realpathSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("../", import.meta.url));
if (!existsSync("meridian") || realpathSync("meridian") !== realpathSync(dir))
  throw Error("Extract the snapshot into meridian/ and run node meridian/tools/start.mjs from its parent.");
const read = path => readFileSync(dir + path, "utf8");
const manifest = read("manifest.json");
const { version, versions, starterTools } = JSON.parse(manifest);
const json = value => JSON.stringify(value, null, 2) + "\n";
const files = {
  "package.json": json({
    name: "meridian-consumer", private: true, type: "module",
    meridian: { version, manifestSha256: createHash("sha256").update(manifest).digest("hex") },
    scripts: {
      dev: "vite",
      "meridian:check": "node meridian/tools/consumer-check.mjs",
      check: "npm run meridian:check && tsc",
      build: "npm run check && vite build && node meridian/tools/notices.mjs",
    },
    dependencies: {
      "@meridian/design-system": "file:./meridian",
      react: versions.react, "react-dom": versions["react-dom"], "lucide-react": versions["lucide-react"],
    },
    devDependencies: { typescript: versions.typescript, ...starterTools },
  }),
  // npm links file:./meridian inside the project. Keep npm ls consistent with that installation.
  ".npmrc": "install-links=false\n",
  ".gitignore": "node_modules/\ndist/\n",
  "tsconfig.json": json({
    compilerOptions: { target: "ES2022", module: "ESNext", moduleResolution: "Bundler",
      strict: true, skipLibCheck: true, resolveJsonModule: true, jsx: "react-jsx", noEmit: true },
    include: ["src"],
  }),
  "vite.config.mjs": `import { viteSingleFile } from "vite-plugin-singlefile";
// Compile the package's TSX with the same JSX runtime as the application,
// including when npm installs a physical copy under node_modules.
export default {
  esbuild: { jsx: "automatic" },
  optimizeDeps: { esbuildOptions: { jsx: "automatic" } },
  plugins: [viteSingleFile()],
  build: {
    rollupOptions: {
      onwarn(warning, report) {
        // The starter is client-only. Keep every other bundler diagnostic.
        if (warning.code === "MODULE_LEVEL_DIRECTIVE" && warning.message.includes("use client")) return;
        report(warning);
      },
    },
  },
};
`,
  "index.html": `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Notebook</title></head><body><div id="app"></div><script type="module" src="/src/main.tsx"></script></body></html>
`,
  "AGENTS.md": read("CONSUMER.md").replace(/\]\((?=[A-Z]+\.md)/g, "](meridian/"),
  "src/main.tsx": read("starter/main.tsx"),
  "src/page.tsx": read("starter/page.tsx"),
  "src/data.ts": read("starter/data.ts"),
};
for (const path of [...Object.keys(files), "src", "package-lock.json"])
  if (existsSync(path)) throw Error("Starter requires a new project. Already present: " + path);
mkdirSync("src");
for (const [path, content] of Object.entries(files)) writeFileSync(path, content, { flag: "wx" });
console.log("Created a Meridian project. Run npm install, then npm run build. Keep package-lock.json.");
