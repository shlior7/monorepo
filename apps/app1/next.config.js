const { withFart } = require('../../packages/fart/dist');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['via.placeholder.com'],
  },
}

module.exports = withFart(nextConfig);
