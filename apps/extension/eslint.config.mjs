import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier/flat";
import jsdoc from "eslint-plugin-jsdoc";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

// Mirrors the web app's rules (apps/web/eslint.config.mjs) without the
// Next.js presets.
export default defineConfig([
  ...tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [jsdoc.configs["flat/recommended-tsdoc-error"]],
    rules: {
      // Every exported function, arrow functions included, needs a doc comment.
      "jsdoc/require-jsdoc": [
        "error",
        {
          publicOnly: true,
          require: {
            FunctionDeclaration: true,
            FunctionExpression: true,
            ArrowFunctionExpression: true,
          },
        },
      ],
      // Destructured props are described by their type, not by @param tags.
      "jsdoc/require-param": ["error", { checkDestructuredRoots: false }],
    },
  },
  {
    // Components return JSX; a @returns tag for that is noise.
    files: ["**/*.tsx"],
    rules: { "jsdoc/require-returns": "off" },
  },
  {
    // Type-aware rules, as in the web app.
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/await-thenable": "error",
      "@typescript-eslint/require-await": "error",
      "@typescript-eslint/no-floating-promises": "error",
    },
  },
  // Turns off rules that conflict with Prettier; keep it last.
  prettier,
  globalIgnores([".output/**", ".wxt/**", "eslint.config.mjs"]),
]);
