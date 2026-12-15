import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@sanidhyam/shared'],
  images: {
    unoptimized: false,
  },
};

export default nextConfig;
