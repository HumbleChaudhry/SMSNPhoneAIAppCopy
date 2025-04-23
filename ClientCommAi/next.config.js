/** @type {import('next').NextConfig} */
const nextConfig = {
  // Removed 'output: export' to support dynamic API routes
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
  typescript: {
    ignoreBuildErrors: true,
  },
  swcMinify: false,
};

module.exports = nextConfig;
