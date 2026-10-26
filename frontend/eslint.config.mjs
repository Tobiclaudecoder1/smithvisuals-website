import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

// eslint-config-next 16 ships native flat config arrays — import them directly.
// (The old FlatCompat.extends("next/...") path crashes with a circular-structure
// error because the legacy compat layer can't validate the modern plugin objects.)
// Next.js build output is generated code — never lint it. Covers the default
// `.next`, the per-agent `.next-<name>` dirs the README documents for parallel
// dev servers, and an arbitrary NEXT_DIST_DIR pointing somewhere else entirely.
const distDir = process.env.NEXT_DIST_DIR?.trim().replace(/\/+$/, "");
const eslintConfig = [
  {
    ignores: [".next*/**", ...(distDir ? [`${distDir}/**`] : [])],
  },
  ...coreWebVitals,
  ...typescript,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
];

export default eslintConfig;
