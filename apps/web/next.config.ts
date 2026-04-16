import type { NextConfig } from 'next';
import { resolve } from 'path';
import { config } from 'dotenv';

// Charger les env vars depuis le .env racine du monorepo
config({ path: resolve(__dirname, '../../.env') });

const sharedPath = resolve(__dirname, '../../packages/shared/src');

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
    // Résoudre les subpath exports de @mnemo/shared vers les sources TS
    config.resolve.alias = {
      ...config.resolve.alias,
      '@mnemo/shared/api': resolve(sharedPath, 'api/index.ts'),
      '@mnemo/shared/types': resolve(sharedPath, 'types/index.ts'),
      '@mnemo/shared/fsrs': resolve(sharedPath, 'fsrs/index.ts'),
      '@mnemo/shared/utils': resolve(sharedPath, 'utils/index.ts'),
      '@mnemo/shared/constants': resolve(sharedPath, 'constants/index.ts'),
    };
    return config;
  },
};

export default nextConfig;
