// Lint for the React hooks rules and a small TypeScript baseline.
//
// - The two classic hooks rules are errors everywhere React code lives: they
//   catch conditional hooks and stale closures.
// - The React Compiler rules bundled in eslint-plugin-react-hooks' recommended
//   preset stay off. Meridian does not use the compiler, and adopting its
//   rules is a separate decision.
// - typescript-eslint's non-type-checked recommended set is the baseline for
//   library, Studio, tools and tests. It needs no project service, so linting
//   stays fast and independent of the TypeScript build. Unused variables
//   ignore siblings of a rest property, the usual way to omit a prop.
// - src/ui is vendored Base Nova source kept close to stock, so it is checked
//   for the hooks rules only.
import { defineConfig } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

const hooks = {
  plugins: { "react-hooks": reactHooks },
  rules: {
    "react-hooks/rules-of-hooks": "error",
    "react-hooks/exhaustive-deps": "error",
  },
};
const vendor = "packages/design-system/src/ui/**";

export default defineConfig(
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "packages/design-system/src/foundation.css",
    ],
  },
  {
    files: ["**/*.{js,mjs,ts,tsx}"],
    ignores: [vendor],
    extends: [tseslint.configs.recommended],
    rules: {
      // Destructuring to omit a prop ({ omitted, ...rest }) is intended.
      "@typescript-eslint/no-unused-vars": ["error", { ignoreRestSiblings: true }],
    },
  },
  {
    files: ["packages/design-system/src/**/*.{ts,tsx}", "apps/studio/src/**/*.{ts,tsx}"],
    ...hooks,
  },
  {
    files: [vendor + "/*.{ts,tsx}"],
    languageOptions: { parser: tseslint.parser },
    ...hooks,
  },
);
