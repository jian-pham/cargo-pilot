import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { version } from './package.json';

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  // Written into the build, for the log and the reports of errors. A deployment says which commit it is.
  env: { APP_VERSION: process.env.APP_VERSION || version },
  // In every corner it covers something: the button of the side menu, a tab, or the buttons of a side panel.
  devIndicators: false,
  // The smaller grid without Excel, PDF, pivot and charts (ADR 0012).
  turbopack: { resolveAlias: { gridnova: './src/common/grid/gridnova/gridnova-lite.ts' } },
};

export default createNextIntlPlugin('./src/i18n.ts')(config);
