import type { NextConfig } from 'next';

// Keep Next.js from appending generated guidance to the project's AGENTS.md.
const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
