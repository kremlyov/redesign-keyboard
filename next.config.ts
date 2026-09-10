import type { NextConfig } from 'next';

const isGitHubPages = process.env.GITHUB_PAGES === 'true';

const nextConfig: NextConfig = isGitHubPages
  ? {
      output: 'export',
      basePath: '/redesign-keyboard',
      trailingSlash: true,
    }
  : {};

export default nextConfig;
