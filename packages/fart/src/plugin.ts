// Next.js config plugin: withFart
import type { NextConfig } from 'next';

export function withFart(nextConfig: NextConfig): NextConfig {
  return {
    ...nextConfig,
    env: {
      ...nextConfig.env,
      RECORD_VISUAL: process.env.RECORD_VISUAL || 'false',
    },
  };
}

// Legacy export for backward compatibility
export const withRecordVisual = withFart;

export { default as RecordingScript } from './RecordingScript';
