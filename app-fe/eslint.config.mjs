import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import tailwind from 'eslint-plugin-better-tailwindcss';

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    // A forgotten promise loses its error. Write `void` where that is intended.
    rules: { '@typescript-eslint/no-floating-promises': 'error' },
  },
  {
    // Sorts and wraps class names, and refuses unknown or conflicting ones. `eslint --fix` does the formatting.
    files: ['**/*.tsx', 'src/common/ui/**/*.ts'],
    plugins: { 'better-tailwindcss': tailwind },
    rules: {
      ...tailwind.configs['recommended-error'].rules,
      'better-tailwindcss/enforce-consistent-line-wrapping': ['error', { printWidth: 140, group: 'newLine', preferSingleLine: true }],
    },
    settings: { 'better-tailwindcss': { entryPoint: 'app/globals.css' } },
  },
  {
    // ADR 0012: screens use the wrapper, which sets the theme, the language and the late loading.
    files: ['**/*.{ts,tsx}'],
    ignores: ['src/common/grid/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [{ regex: '^gridnova', message: 'Use @/common/grid/DataGrid.' }] }] },
  },
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  globalIgnores(['.next/**', 'next-env.d.ts']),
]);
