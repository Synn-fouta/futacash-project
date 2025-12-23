/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  images: {
    unoptimized: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  
  // OPTIMISATIONS DE PERFORMANCE
  experimental: {
    // Optimisations CSS
    optimizeCss: false, // Désactivé car peut causer des problèmes dans Bolt.new
    
    // Réduction du préchargement agressif
    scrollRestoration: true,
  },
  
  // En-têtes pour optimiser le cache
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
        ],
      },
    ];
  },
  
  // Désactiver le préchargement des fonts externes si problèmes
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Optimiser les chunks
      config.optimization.splitChunks = {
        chunks: 'all',
        maxSize: 244000, // 244kb
      };
    }
    return config;
  },
};

module.exports = nextConfig;