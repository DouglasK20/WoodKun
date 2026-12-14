import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  // Pastas geradas (builds do Next, relatórios de teste, uploads)
  {
    ignores: [".next/**", ".next-e2e/**", "node_modules/**", "playwright-report/**", "test-results/**", "storage/**", "next-env.d.ts"],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),

  // Regras de código do projeto (ver "Regras de código" no CLAUDE.md)
  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      // Arquivos de no máximo 200 linhas de código (linhas em branco e comentários não contam)
      "max-lines": ["error", { max: 200, skipBlankLines: true, skipComments: true }],
      // Um componente React por arquivo
      "react/no-multi-comp": ["error", { ignoreStateless: false }],
      // Sem cast de tipo (`x as Tipo`, `<Tipo>x`) nem `x!`: use checagens reais (if, zod, type guards).
      // `as const` continua permitido
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/no-explicit-any": "error",
      // console.warn/error são permitidos (erros no servidor); console.log não
      "no-console": ["error", { allow: ["warn", "error"] }],
      // Imports: bibliotecas, depois @/ e @e2e/, depois relativos; em ordem alfabética e sem duplicados.
      // Corrigido automaticamente com `npm run lint -- --fix`
      "import/order": [
        "error",
        {
          groups: [["builtin", "external"], "internal", ["parent", "sibling", "index"]],
          pathGroups: [{ pattern: "@{/,e2e/}**", group: "internal" }],
          pathGroupsExcludedImportTypes: ["builtin"],
          "newlines-between": "always",
          alphabetize: { order: "asc", caseInsensitive: true },
        },
      ],
      "import/no-duplicates": "error",
    },
  },

  // Componentes copiados do shadcn: código de biblioteca, mantido como veio
  {
    files: ["src/components/shadcn/**"],
    rules: {
      "max-lines": "off",
      "react/no-multi-comp": "off",
      "@typescript-eslint/consistent-type-assertions": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },

  // Scripts de terminal: escrevem o resultado com console.log
  {
    files: ["src/db/seed.ts", "src/db/createUser.ts"],
    rules: { "no-console": "off" },
  },
];

export default eslintConfig;
