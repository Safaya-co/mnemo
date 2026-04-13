import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@mnemo/shared'],
  // Nécessaire pour le build Docker (standalone = image légère autonome)
  output: 'standalone',
  experimental: {
    typedRoutes: true,
  },
};

export default nextConfig;
