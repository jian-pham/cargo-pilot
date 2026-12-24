import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import tailwind from 'eslint-plugin-better-tailwindcss';

const GRID = { regex: '^gridnova', message: 'Use @/common/grid/CargoDataGrid.' };
const TABLE = { regex: '^@/common/ui/table$', message: 'Every table is a grid (ADR 0012): CargoListGrid to read, CargoDataGrid to edit.' };
const BASE_UI = { group: ['@base-ui/*'], message: 'Only src/common/ui builds on Base UI.' };
const ICONS = {
  group: ['react-icons', 'react-icons/*', '@heroicons/*', '@tabler/*', '@radix-ui/react-icons', '@phosphor-icons/*'],
  message: 'Icons come from lucide-react.',
};
const UI_ONLY = { regex: '^(sonner|react-day-picker)', message: 'Use @/common/ui/sonner or @/common/ui/calendar.' };
const noImports = (...patterns) => ({ 'no-restricted-imports': ['error', { patterns }] });

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    // A forgotten promise loses its error. Write `void` where that is intended.
    rules: { '@typescript-eslint/no-floating-promises': 'error', ...noImports(GRID, TABLE, BASE_UI, ICONS, UI_ONLY) },
  },
  {
    // Sorts and wraps class names, and refuses unknown or conflicting ones. `eslint --fix` does the formatting.
    files: ['**/*.tsx'],
    plugins: { 'better-tailwindcss': tailwind },
    rules: {
      ...tailwind.configs['recommended-error'].rules,
      'better-tailwindcss/enforce-consistent-line-wrapping': ['error', { printWidth: 140, group: 'newLine', preferSingleLine: true }],
    },
    settings: { 'better-tailwindcss': { entryPoint: 'app/globals.css' } },
  },
  {
    // One look and one behaviour (ADR 0011): every control comes from shadcn/ui, every form from src/common/form, every icon
    // from lucide-react.
    files: ['**/*.tsx'],
    ignores: ['src/common/ui/**', 'src/common/form/**'],
    rules: {
      'no-restricted-syntax': ['error', {
        selector: 'JSXOpeningElement[name.name=/^(button|input|select|option|textarea|label|table|dialog|details|summary|form|fieldset)$/]',
        message: 'Use the component in src/common/ui, or useAppForm for a form. If none fits, add one with the shadcn command.',
      }, {
        selector: 'JSXOpeningElement[name.name="svg"]',
        message: 'Use an icon from lucide-react. A logo or a drawing goes in src/common/art.',
      }],
    },
  },
  {
    // shadcn/ui as its command writes it: left unformatted, so an update shows only real changes.
    files: ['src/common/ui/**'],
    rules: { ...Object.fromEntries(Object.keys(tailwind.configs['stylistic'].rules).map((rule) => [rule, 'off'])), ...noImports(GRID, ICONS) },
  },
  // ADR 0012: the wrapper sets the theme, the language and the late loading of the grid.
  { files: ['src/common/grid/**'], rules: noImports(BASE_UI, ICONS, UI_ONLY) },
  // Logos and drawings. No icon set has them.
  { files: ['src/common/art/**'], rules: { 'no-restricted-syntax': 'off' } },
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  globalIgnores(['.next/**', 'next-env.d.ts', 'storybook-static/**']),
]);
