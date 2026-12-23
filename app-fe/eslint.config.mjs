import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    // A forgotten promise loses its error. Write `void` where that is intended.
    rules: { '@typescript-eslint/no-floating-promises': 'error' },
  },
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  globalIgnores(['.next/**', 'next-env.d.ts']),
]);
