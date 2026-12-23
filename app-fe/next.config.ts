import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

/**
 * Two applications from this one folder (ADR 0024). SITE=system builds the one for system administrators: its pages are the files
 * that end in `.system.tsx`. The customers' build does not see those, and the other way round.
 */
const system = process.env.SITE === 'system';

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  distDir: system ? '.next-system' : '.next',
  pageExtensions: system ? ['system.tsx', 'system.ts'] : ['tsx', 'ts'],
  // The smaller grid without Excel, PDF, pivot and charts (ADR 0012).
  turbopack: { resolveAlias: { gridnova: './src/common/grid/gridnova-lite.ts' } },
};

export default createNextIntlPlugin(system ? './src/system/i18n.ts' : './src/i18n.ts')(config);
