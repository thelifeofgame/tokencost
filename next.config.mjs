/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  env: { NEXT_PUBLIC_RATE_AS_OF: process.env.NEXT_PUBLIC_RATE_AS_OF ?? new Date().toISOString() },
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
