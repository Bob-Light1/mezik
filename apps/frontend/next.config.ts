import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

// next-intl reads its runtime configuration from src/i18n/request.ts.
const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

// The image endpoint (GET /media/image) 302-redirects to a presigned R2 URL, so
// next/image must be allowed to fetch the API host as a stable, cacheable src.
const apiUrl = new URL(process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Shared workspace packages ship TypeScript-compiled CommonJS; transpiling
  // them here lets Next bundle their source without a separate build step.
  transpilePackages: ['@mezik/types', '@mezik/validation'],
  images: {
    // Covers are served from Cloudflare R2 through a public/CDN hostname.
    remotePatterns: [
      { protocol: 'https', hostname: '**.r2.dev' },
      { protocol: 'https', hostname: '**.r2.cloudflarestorage.com' },
      {
        protocol: apiUrl.protocol.replace(':', '') as 'http' | 'https',
        hostname: apiUrl.hostname,
        port: apiUrl.port || undefined,
      },
    ],
  },
  experimental: {
    // Partial Prerendering — required for the ISR/PPR routes in the spec.
    ppr: false,
  },
};

export default withNextIntl(nextConfig);
