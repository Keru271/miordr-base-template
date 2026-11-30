import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: false,
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: '**' },
    ],
  },
  async rewrites() {
    return [
      { source: '/blogs', destination: '/blog' },
      { source: '/blogs/:slug', destination: '/blog/:slug' },
    ];
  },
};

export default nextConfig;
