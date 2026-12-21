export default {
  output: 'export',
  devIndicators: false,
  images: { unoptimized: true },
  experimental: { cpus: 2 },
  webpack(config) {
    config.resolve.alias.canvas = false
    return config
  },
}
