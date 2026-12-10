import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  devIndicators: {
    position: "bottom-right",
  },
  experimental: {
    turbopackPluginRuntimeStrategy: "forceWorkerThreads",
    optimizePackageImports: ["@phosphor-icons/react"],
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    const portfolioHostCondition = [
      {
        type: "host" as const,
        value: "portafolio.supporttechnical.cl",
      },
    ];

    return {
      beforeFiles: [
        {
          source: "/",
          has: portfolioHostCondition,
          destination: "/portafolio-wip",
        },
        {
          source:
            "/:path((?!_next(?:/|$)|api(?:/|$)|portafolio-wip(?:/|$)|brand(?:/|$)|mock-media(?:/|$)|favicon\\.ico$|icon\\.png$|robots\\.txt$|sitemap\\.xml$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|css|js|mjs|cjs|map|woff|woff2|ttf|otf|eot|txt|xml|json|webmanifest)$).*)",
          has: portfolioHostCondition,
          destination: "/portafolio-wip",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
