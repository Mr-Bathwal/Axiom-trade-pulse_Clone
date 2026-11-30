// FILE: next.config.ts - NEXT.JS CONFIG: enables the React Compiler and whitelists the remote image
// hosts for next/image.
// NextConfig type gives autocomplete and checks option names.
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Placeholder comment from create-next-app.
  /* config options here */
  // reactCompiler: true turns on the React COMPILER (auto-memoisation of components and hooks at
  // build time). It is why some code avoids impure calls like Math.random()/Date.now() during
  // render and why the lint rules are strict.
  reactCompiler: true,
  // next/image only optimises images from HOSTS YOU ALLOW (a security measure against someone
  // abusing your image optimiser as an open proxy).
  images: {
    // remotePatterns: the allow-list. Each entry = protocol + hostname + path pattern.
    remotePatterns: [
      // CoinGecko's image CDN (coin-images.coingecko.com)...
      {
        protocol: 'https',
        hostname: 'coin-images.coingecko.com',
        pathname: '/**',
      },
      // ...and its assets host (assets.coingecko.com). Any other logo host would be rejected
      // (broken image / 400), which is why <Image> has an onError fallback.
      {
        protocol: 'https',
        hostname: 'assets.coingecko.com',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
