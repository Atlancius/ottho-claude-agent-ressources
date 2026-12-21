import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["dist", "node_modules"]),
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["src/client/**/*.{ts,tsx}"],
    languageOptions: { globals: globals.browser },
    extends: [reactHooks.configs.flat.recommended],
  },
  {
    files: ["src/server/**/*.ts", "tests/**/*.{ts,tsx}", "scripts/**/*.ts", "*.config.{js,ts}"],
    languageOptions: { globals: { ...globals.node, Bun: "readonly" } },
  },
  {
    // Règles de sécurité du module : on les fait respecter par la machine, pas par la mémoire.
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: "Jamais de HTML brut venu de l'agent : affiche du texte.",
        },
        {
          selector: "AssignmentExpression[left.property.name=/^(innerHTML|outerHTML)$/]",
          message: "Jamais d'innerHTML : un texte d'agent peut contenir du code.",
        },
        {
          selector: "CallExpression[callee.property.name='insertAdjacentHTML']",
          message: "Jamais d'insertAdjacentHTML sur un texte d'agent.",
        },
      ],
      "no-eval": "error",
      "no-implied-eval": "error",
    },
  },
  {
    // Le code du navigateur ne lit aucune variable d'environnement : la clé reste côté serveur.
    files: ["src/client/**/*.{ts,tsx}", "src/shared/**/*.ts"],
    rules: {
      "no-restricted-properties": [
        "error",
        { object: "import", property: "meta", message: "Pas de import.meta.env côté navigateur." },
        { object: "process", property: "env", message: "Pas de process.env côté navigateur." },
      ],
    },
  },
]);
