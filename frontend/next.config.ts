import type { NextConfig } from 'next';
import { SITE_URL } from './src/lib/api/config';

const nextConfig: NextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  async rewrites() {
    if (process.env.NODE_ENV !== 'development') return [];
    const backend = process.env.INTERNAL_API_BASE_URL || 'http://localhost:4000/api/v1';
    return [{ source: '/api/v1/:path*', destination: backend + '/:path*' }];
  },
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: new URL(SITE_URL).hostname,
      },
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
      },
    ],
  },
};

export default nextConfig;
