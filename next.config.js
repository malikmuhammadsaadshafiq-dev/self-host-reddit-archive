/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: true,
  },
  images: {
    domains: ['reddit.com', 'i.reddit.it'],
  },
}

module.exports = nextConfig