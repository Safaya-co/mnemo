import type { NextConfig } from 'next';
import { resolve } from 'path';
import { config } from 'dotenv';

// Charger les env vars depuis le .env racine du monorepo
config({ path: resolve(__dirname, '../../.env') });

const nextConfig: NextConfig = {
  transpilePackages: ['@mnemo/shared'],
  output: 'standalone',
  typedRoutes: true,
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist'],
  turbopack: {},
  webpack: (config) => {
    config.resolve.extensionAlias = {
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
    };
    return config;
  },
};

export default nextConfig;
