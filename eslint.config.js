import js from "@eslint/js";
import { defineConfig } from 'eslint/config'
import tseslint from "typescript-eslint";

export default defineConfig(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      parserOptions: { project: "./tsconfig.eslint.json" },
      globals: {
        process: "readonly",
        console: "readonly",
        Buffer: "readonly",
      },
    },
    rules: {
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/consistent-type-imports": ["warn", { prefer: "type-imports" }],
      // Spacing and readability
      "keyword-spacing": ["warn", { before: true, after: true }],
      "space-before-blocks": ["warn", "always"],
      "space-infix-ops": "warn",
      "object-curly-spacing": ["warn", "always"],
      "array-bracket-spacing": ["warn", "never"],
      "computed-property-spacing": ["warn", "never"],
      "space-before-function-paren": [
        "warn",
        { anonymous: "always", named: "never", asyncArrow: "always" },
      ],
      "padding-line-between-statements": [
        "warn",
        { blankLine: "always", prev: "*", next: "return" },
        { blankLine: "always", prev: "*", next: "if" },
        { blankLine: "always", prev: "if", next: "*" },
      ],
    },
  }
);
