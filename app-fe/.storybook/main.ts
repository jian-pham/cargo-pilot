import type { StorybookConfig } from '@storybook/nextjs-vite';
import { fileURLToPath } from 'node:url';

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

/** What both Storybooks share. Each has a folder of its own here: `components` and `screens`. */
export const shared = {
  framework: { name: '@storybook/nextjs-vite', options: { nextConfigPath: path('../next.config.ts') } },
  staticDirs: [path('../public')],
  core: { disableTelemetry: true },
  viteFinal: (config) => ({
    ...config,
    // What the application gets as next/dynamic. Storybook's own is of the pages router and keeps the ref for itself, so a list could not
    // speak to its grid. Added after the plugins of Storybook, because the last alias counts.
    plugins: [...(config.plugins ?? []), {
      name: 'next-dynamic-of-the-app-router', enforce: 'post' as const,
      config: () => ({ resolve: { alias: [{ find: /^next\/dynamic$/, replacement: path('../node_modules/next/dist/shared/lib/app-dynamic.js') }] } }),
    }],
    resolve: {
      ...config.resolve,
      // The same smaller grid as in next.config.ts (ADR 0012).
      alias: [
        ...(Array.isArray(config.resolve?.alias) ? config.resolve.alias : Object.entries(config.resolve?.alias ?? {}).map(([find, replacement]) => ({ find, replacement: String(replacement) }))),
        { find: /^gridnova$/, replacement: path('../src/common/grid/gridnova/gridnova-lite.ts') },
      ],
    },
  }),
} satisfies Partial<StorybookConfig>;
