// ESLint 9 flat config. eslint-config-next 15.x ships only the legacy shareable
// configs, so bridge them with FlatCompat (what create-next-app@15 generates).
import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      ".open-next/**",
      ".vercel/**",
      ".wrangler/**",
      "node_modules/**",
      "out/**",
      "next-env.d.ts",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // Pre-existing `any` usage is broad (auth, admin, calendar). Surface it as a
      // warning — real signal without failing lint on legacy debt. Tighten over time.
      "@typescript-eslint/no-explicit-any": "warn",
      // Allow deliberately unused args/vars when prefixed with _.
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      // App Router project (no /pages dir). The remaining <a> links point at API
      // routes (OAuth login), which need a full browser navigation, not <Link>.
      "@next/next/no-html-link-for-pages": "off",
    },
  },
];

export default eslintConfig;
