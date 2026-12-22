import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// The policy allows only the scripts this build inlines, by SHA-256 hash.
// Browsers hash the element's text, so hash exactly what sits between the tags.
// Web Crypto keeps the config free of Node type declarations.
const sha256 = async (text: string) =>
  "'sha256-" +
  btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))))) +
  "'";
const policy = async (scripts: string[]) =>
  [
    "default-src 'none'",
    "script-src " + (await Promise.all(scripts.map(sha256))).join(" "),
    "style-src 'unsafe-inline'",
    "img-src data:",
    "font-src 'none'",
    "connect-src 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");

export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name: "studio-offline",
      apply: "build",
      // Run after vite:singlefile (also enforce post) has inlined the bundle.
      enforce: "post",
      generateBundle: {
        order: "post",
        async handler(_options, bundle) {
          const html = Object.values(bundle).filter(
            (file) => file.type === "asset" && file.fileName.endsWith(".html"),
          );
          if (html.length !== 1) this.error("Expected one HTML page");
          const page = html[0] as { source: string | Uint8Array };
          const source = String(page.source);
          if (/<script\b[^>]*\bsrc=/i.test(source) || source.includes("\r"))
            this.error("Expected only inlined scripts with LF line endings");
          const scripts = Array.from(
            source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi),
            (match) => match[1],
          );
          if (!scripts.length || source.split("<head>").length !== 2)
            this.error("Expected one head and an inlined script");
          page.source = source.replace(
            "<head>",
            `<head><meta http-equiv="Content-Security-Policy" content="${await policy(scripts)}">`,
          );
        },
      },
    },
  ],
  build: {
    target: "es2022",
    rollupOptions: {
      onwarn(warning, report) {
        // Studio already runs locally in the browser. Keep every other warning.
        if (warning.code === "MODULE_LEVEL_DIRECTIVE" && warning.message.includes("use client")) return;
        report(warning);
      },
    },
  },
});
