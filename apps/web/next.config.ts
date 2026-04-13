import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@mnemo/shared'],
  experimental: {
    typedRoutes: true,
  },
};

export default nextConfig;
