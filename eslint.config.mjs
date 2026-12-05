import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import jsdoc from "eslint-plugin-jsdoc";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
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
  // Turns off rules that conflict with Prettier; keep it last.
  prettier,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
