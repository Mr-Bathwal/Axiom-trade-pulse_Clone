// FILE: eslint.config.mjs - ESLint 'flat config': Next.js's core-web-vitals and TypeScript rule
// sets, plus ignored build folders.
// defineConfig / globalIgnores: helpers from ESLint's flat-config API.
import { defineConfig, globalIgnores } from "eslint/config";
// eslint-config-next presets: core-web-vitals (performance + accessibility rules) and typescript.
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// The exported config is an ARRAY of config objects, applied in order.
const eslintConfig = defineConfig([
  // Spread in the Next.js presets.
  ...nextVitals,
  ...nextTs,
  // Override of the preset's default ignore list: skip generated/build output.
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
