import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  // At the bottom left it would cover the button of the side menu.
  devIndicators: { position: 'bottom-right' },
  // The smaller grid without Excel, PDF, pivot and charts (ADR 0012).
  turbopack: { resolveAlias: { gridnova: './src/common/grid/gridnova-lite.ts' } },
};

export default createNextIntlPlugin('./src/i18n.ts')(config);
