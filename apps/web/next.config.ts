import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@mnemo/shared'],
  output: 'standalone',
  typedRoutes: true,
  turbopack: {},
  webpack: (config) => {
    config.resolve.extensionAlias = {
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
    };
    return config;
  },
};

export default nextConfig;
